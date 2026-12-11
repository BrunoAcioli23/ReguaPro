import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { combine, slotId } from '@/lib/time'
import type { Agendamento, Estabelecimento, Ocupado, Servico, StatusAgendamento } from '@/lib/types'
import { ROOT, shopRef, sub, subDoc, withId } from './refs'

// ---------- Lado da barbearia ----------

/** Confirmar mantém o horário ocupado; recusar ou cancelar libera o horário para outra pessoa. */
export async function mudarStatus(uid: string, a: Agendamento, status: StatusAgendamento) {
  const batch = writeBatch(db)
  batch.update(subDoc(uid, 'agendamentos', a.id), { status })
  const libera = status === 'recusado' || status === 'cancelado'
  for (const sid of a.slots?.length ? a.slots : [a.slotId]) {
    const oRef = subDoc(uid, 'ocupados', sid)
    const o = await getDoc(oRef)
    if (!o.exists() || o.data().agendamentoId !== a.id) continue
    if (libera) batch.delete(oRef)
    else batch.update(oRef, { status })
  }
  await batch.commit()
}

// ---------- Lado do cliente (sem login) ----------

export async function listarComAgenda() {
  const snap = await getDocs(query(collection(db, ROOT), where('agendamentoOnline', '==', true), limit(300)))
  return snap.docs.map((d) => withId<Estabelecimento>(d)).sort((a, b) => a.nomeBusca.localeCompare(b.nomeBusca))
}

export async function carregarEstabelecimento(id: string) {
  const s = await getDoc(shopRef(id))
  return s.exists() ? ({ id: s.id, ...s.data() } as Estabelecimento) : null
}

export async function carregarServicos(id: string) {
  const snap = await getDocs(sub(id, 'servicos'))
  return snap.docs.map((d) => withId<Servico>(d)).sort((a, b) => a.preco - b.preco)
}

export async function horariosOcupados(id: string, dia: string) {
  const snap = await getDocs(query(sub(id, 'ocupados'), where('data', '==', dia)))
  return new Set(snap.docs.map((d) => (d.data() as Ocupado).hora))
}

export interface PedidoAgendamento {
  estabelecimentoId: string
  dia: Date
  diaKey: string
  /** horários consecutivos que o serviço ocupa; o primeiro é o início */
  horas: string[]
  servico: Servico
  clienteNome: string
  clienteTelefone: string
}

export class HorarioOcupadoError extends Error {}

/**
 * Cria o agendamento e marca o horário como ocupado na mesma escrita.
 * As regras do Firestore só aceitam os dois juntos, e o horário só pode ser criado uma vez,
 * então duas pessoas nunca ficam com o mesmo horário. Por isso o pedido já entra confirmado.
 */
export async function criarAgendamento(p: PedidoAgendamento) {
  const slots = p.horas.map((h) => slotId(p.diaKey, h))
  const sid = slots[0]!
  const aRef = doc(sub(p.estabelecimentoId, 'agendamentos'))
  const batch = writeBatch(db)
  batch.set(aRef, {
    slotId: sid,
    slots,
    clienteNome: p.clienteNome.trim(),
    clienteTelefone: p.clienteTelefone,
    servicoId: p.servico.id,
    servicoNome: p.servico.nome,
    preco: p.servico.preco,
    duracaoMin: p.servico.duracaoMin,
    inicio: Timestamp.fromDate(combine(p.dia, p.horas[0]!)),
    status: 'confirmado',
    criadoEm: serverTimestamp(),
  })
  p.horas.forEach((hora, i) =>
    batch.set(subDoc(p.estabelecimentoId, 'ocupados', slots[i]!), {
      data: p.diaKey,
      hora,
      agendamentoId: aRef.id,
      status: 'confirmado',
    } satisfies Ocupado),
  )
  try {
    await batch.commit()
  } catch (e) {
    if ((e as { code?: string }).code === 'permission-denied') throw new HorarioOcupadoError('Esse horário acabou de ser reservado.')
    throw e
  }
  return { agendamentoId: aRef.id, slotId: sid }
}

/** O cliente só enxerga o status pelo documento público do horário. Se sumiu, foi recusado ou cancelado. */
export async function statusDoMeuAgendamento(estabelecimentoId: string, sid: string, agendamentoId: string) {
  const o = await getDoc(subDoc(estabelecimentoId, 'ocupados', sid))
  if (!o.exists() || (o.data() as Ocupado).agendamentoId !== agendamentoId) return 'cancelado' as const
  return (o.data() as Ocupado).status
}
