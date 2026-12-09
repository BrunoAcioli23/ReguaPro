import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { StatusFila } from '@/lib/types'
import { sub, subDoc } from './refs'

const novoToken = () => {
  const a = new Uint8Array(18)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Cliente entra na fila sem login. Cria, na mesma escrita, o documento privado (nome e telefone)
 * e o público (só status e hora). O token fica no celular dele e é o que permite sair da fila depois.
 */
export async function entrarNaFila(estabelecimentoId: string, nome: string, telefone: string) {
  const id = doc(sub(estabelecimentoId, 'fila')).id
  const token = novoToken()
  const batch = writeBatch(db)
  batch.set(subDoc(estabelecimentoId, 'fila', id), { nome: nome.trim(), telefone, token, entrouEm: serverTimestamp() })
  batch.set(subDoc(estabelecimentoId, 'filaPublica', id), { status: 'aguardando', entrouEm: serverTimestamp() })
  await batch.commit()
  return { id, token }
}

/** O cliente desiste. As regras conferem o token contra o documento privado. */
export const sairDaFila = (estabelecimentoId: string, id: string, token: string) =>
  updateDoc(subDoc(estabelecimentoId, 'filaPublica', id), { status: 'saiu', token })

// ---------- Lado da barbearia ----------

export const mudarStatusFila = (uid: string, id: string, status: StatusFila) => updateDoc(subDoc(uid, 'filaPublica', id), { status })

/** Para quem chegou sem celular: a barbearia coloca na fila. */
export async function adicionarNaFila(uid: string, nome: string) {
  const id = doc(sub(uid, 'fila')).id
  const batch = writeBatch(db)
  batch.set(subDoc(uid, 'fila', id), { nome: nome.trim(), telefone: '', token: novoToken(), entrouEm: serverTimestamp() })
  batch.set(subDoc(uid, 'filaPublica', id), { status: 'aguardando', entrouEm: serverTimestamp() })
  await batch.commit()
}
