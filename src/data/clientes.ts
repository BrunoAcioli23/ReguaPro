import { addDoc, deleteDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { normalize } from '@/lib/format'
import { sub, subDoc } from './refs'

export const criarCliente = (uid: string, nome: string, telefone: string) =>
  addDoc(sub(uid, 'clientes'), {
    nome: nome.trim(),
    nomeBusca: normalize(nome),
    telefone,
    visitas: 0,
    totalGasto: 0,
    ultimaVisita: null,
    criadoEm: serverTimestamp(),
  })

export const atualizarCliente = (uid: string, id: string, nome: string, telefone: string) =>
  updateDoc(subDoc(uid, 'clientes', id), { nome: nome.trim(), nomeBusca: normalize(nome), telefone })

export const excluirCliente = (uid: string, id: string) => deleteDoc(subDoc(uid, 'clientes', id))
