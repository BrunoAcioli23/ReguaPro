import { addDoc, deleteDoc, updateDoc } from 'firebase/firestore'
import type { Produto, Servico } from '@/lib/types'
import { sub, subDoc } from './refs'

export const salvarServico = (uid: string, s: Omit<Servico, 'id'>, id?: string) =>
  id ? updateDoc(subDoc(uid, 'servicos', id), s) : addDoc(sub(uid, 'servicos'), s)
export const excluirServico = (uid: string, id: string) => deleteDoc(subDoc(uid, 'servicos', id))

export const salvarProduto = (uid: string, p: Omit<Produto, 'id'>, id?: string) =>
  id ? updateDoc(subDoc(uid, 'produtos', id), p) : addDoc(sub(uid, 'produtos'), p)
export const excluirProduto = (uid: string, id: string) => deleteDoc(subDoc(uid, 'produtos', id))
