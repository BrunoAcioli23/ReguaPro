import { Timestamp, doc, getDoc, increment, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { normalize } from '@/lib/format'
import type { Atendimento, ItemProduto, ItemServico } from '@/lib/types'
import { sub, subDoc } from './refs'

export interface NovoAtendimento {
  clienteId: string | null // null = cliente novo, criado junto
  clienteNome: string
  clienteTelefone?: string
  servicos: ItemServico[]
  produtos: ItemProduto[]
  total: number
  data: Date
  observacao: string
  agendamentoId?: string
  slots?: string[]
  /** veio da fila: marca a pessoa como atendida */
  filaId?: string
}

/** Registra o atendimento, atualiza o histórico do cliente e, se veio da agenda, conclui o agendamento. */
export async function registrarAtendimento(uid: string, a: NovoAtendimento) {
  const batch = writeBatch(db)
  let clienteId = a.clienteId
  if (!clienteId) {
    const cRef = doc(sub(uid, 'clientes'))
    clienteId = cRef.id
    batch.set(cRef, {
      nome: a.clienteNome.trim(),
      nomeBusca: normalize(a.clienteNome),
      telefone: a.clienteTelefone ?? '',
      visitas: 1,
      totalGasto: a.total,
      ultimaVisita: Timestamp.fromDate(a.data),
      criadoEm: serverTimestamp(),
    })
  } else {
    batch.update(subDoc(uid, 'clientes', clienteId), {
      visitas: increment(1),
      totalGasto: increment(a.total),
      ultimaVisita: Timestamp.fromDate(a.data),
    })
  }
  const aRef = doc(sub(uid, 'atendimentos'))
  batch.set(aRef, {
    clienteId,
    clienteNome: a.clienteNome.trim(),
    servicos: a.servicos,
    produtos: a.produtos,
    total: a.total,
    data: Timestamp.fromDate(a.data),
    observacao: a.observacao.trim(),
    ...(a.agendamentoId ? { agendamentoId: a.agendamentoId } : {}),
  })
  if (a.agendamentoId) {
    batch.update(subDoc(uid, 'agendamentos', a.agendamentoId), { status: 'concluido' })
    for (const sid of a.slots ?? []) {
      const o = await getDoc(subDoc(uid, 'ocupados', sid))
      if (o.exists() && o.data().agendamentoId === a.agendamentoId) batch.update(o.ref, { status: 'concluido' })
    }
  }
  if (a.filaId) batch.update(subDoc(uid, 'filaPublica', a.filaId), { status: 'atendido' })
  await batch.commit()
}

export async function editarAtendimento(uid: string, antigo: Atendimento, novo: NovoAtendimento) {
  const batch = writeBatch(db)
  batch.update(subDoc(uid, 'atendimentos', antigo.id), {
    servicos: novo.servicos,
    produtos: novo.produtos,
    total: novo.total,
    data: Timestamp.fromDate(novo.data),
    observacao: novo.observacao.trim(),
  })
  const diff = novo.total - antigo.total
  if (diff !== 0 && (await clienteExiste(uid, antigo.clienteId))) {
    batch.update(subDoc(uid, 'clientes', antigo.clienteId), { totalGasto: increment(diff) })
  }
  await batch.commit()
}

export async function excluirAtendimento(uid: string, a: Atendimento) {
  const batch = writeBatch(db)
  batch.delete(subDoc(uid, 'atendimentos', a.id))
  if (await clienteExiste(uid, a.clienteId)) {
    batch.update(subDoc(uid, 'clientes', a.clienteId), { visitas: increment(-1), totalGasto: increment(-a.total) })
  }
  await batch.commit()
}

// O cliente pode ter sido excluído depois; aí não há histórico para ajustar.
async function clienteExiste(uid: string, id: string | undefined) {
  if (!id) return false
  return (await getDoc(subDoc(uid, 'clientes', id))).exists()
}
