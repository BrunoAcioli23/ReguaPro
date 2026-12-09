import { orderBy, query } from 'firebase/firestore'
import { sub } from '@/data/refs'
import type { Cliente, Produto, Servico } from '@/lib/types'
import { useLive } from './useLive'

export const useServicos = (uid: string) => useLive<Servico>(() => query(sub(uid, 'servicos'), orderBy('nome')), `serv:${uid}`)
export const useProdutos = (uid: string) => useLive<Produto>(() => query(sub(uid, 'produtos'), orderBy('nome')), `prod:${uid}`)
export const useClientes = (uid: string) => useLive<Cliente>(() => query(sub(uid, 'clientes'), orderBy('nomeBusca')), `cli:${uid}`)
