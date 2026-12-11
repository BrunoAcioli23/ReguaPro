// Ações da tela de administrador. As regras só deixam a conta ADMIN_EMAIL (com e-mail confirmado) gravar aqui.
import { serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Assinatura, PlanoId, StatusAssinatura } from '@/lib/types'
import { assinaturaRef, shopRef } from './refs'

const DIA = 86_400_000

export function somarMeses(base: Date, meses: number) {
  const d = new Date(base)
  const dia = d.getDate()
  d.setMonth(d.getMonth() + meses)
  if (d.getDate() < dia) d.setDate(0) // 31/01 + 1 mês = 28 ou 29/02
  return d
}

/** Pagamento recebido fora do Asaas (ou confirmado à mão): mais um mês a partir do vencimento, ou de hoje se já venceu. */
export async function registrarPagamento(a: Assinatura) {
  const base = Math.max(Date.now(), a.venceEm?.toMillis() ?? 0)
  await updateDoc(assinaturaRef(a.id), { status: 'ativa', venceEm: Timestamp.fromDate(somarMeses(new Date(base), 1)), atualizadoEm: serverTimestamp() })
}

export async function estenderDias(a: Assinatura, dias: number) {
  const base = Math.max(Date.now(), a.venceEm?.toMillis() ?? 0)
  await updateDoc(assinaturaRef(a.id), { venceEm: Timestamp.fromMillis(base + dias * DIA), atualizadoEm: serverTimestamp() })
}

export const mudarStatus = (uid: string, status: StatusAssinatura) => updateDoc(assinaturaRef(uid), { status, atualizadoEm: serverTimestamp() })

/** O plano fica na assinatura e é copiado no perfil público (o app e a página de agendamento leem de lá). */
export async function mudarPlano(uid: string, plano: PlanoId) {
  const batch = writeBatch(db)
  batch.update(assinaturaRef(uid), { plano, atualizadoEm: serverTimestamp() })
  batch.update(shopRef(uid), plano === 'inicial' ? { plano, agendamentoOnline: false } : { plano })
  await batch.commit()
}

/** Cortesia: plano Empresarial sem cobrança. O vencimento fica em 2100 para as regras continuarem simples. */
export async function darCortesia(uid: string) {
  const batch = writeBatch(db)
  batch.set(
    assinaturaRef(uid),
    { plano: 'empresarial', status: 'cortesia', venceEm: Timestamp.fromDate(new Date('2100-01-01T00:00:00Z')), atualizadoEm: serverTimestamp() },
    { merge: true },
  )
  batch.update(shopRef(uid), { plano: 'empresarial' })
  await batch.commit()
}

/** Barbearia de antes das assinaturas: passa a ter uma, ativa por um mês. */
export const criarAssinatura = (uid: string, plano: PlanoId) =>
  setDoc(assinaturaRef(uid), {
    plano,
    status: 'ativa',
    venceEm: Timestamp.fromDate(somarMeses(new Date(), 1)),
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  })
