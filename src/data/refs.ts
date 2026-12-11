import { collection, doc, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'

export const ROOT = 'estabelecimentos'

export const shopRef = (uid: string) => doc(db, ROOT, uid)
export const assinaturaRef = (uid: string) => doc(db, 'assinaturas', uid)
export const assinaturasCol = () => collection(db, 'assinaturas')
export const sub = (uid: string, name: SubColecao) => collection(db, ROOT, uid, name)
export const subDoc = (uid: string, name: SubColecao, id: string) => doc(db, ROOT, uid, name, id)

export type SubColecao = 'servicos' | 'produtos' | 'clientes' | 'atendimentos' | 'agendamentos' | 'ocupados' | 'fila' | 'filaPublica'

export const withId = <T,>(s: QueryDocumentSnapshot<DocumentData>) => ({ id: s.id, ...s.data() }) as T
