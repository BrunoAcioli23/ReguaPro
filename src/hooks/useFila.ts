import { useEffect, useMemo, useState } from 'react'
import { onSnapshot, query, Timestamp, where } from 'firebase/firestore'
import { sub } from '@/data/refs'
import { dateKey, startOfDay } from '@/lib/time'
import type { FilaPrivada, FilaPublica } from '@/lib/types'

type Col = 'filaPublica' | 'fila'

/** Documentos de hoje de uma das coleções da fila, em tempo real. */
function useHoje<T extends { entrouEm: Timestamp | null }>(estabelecimentoId: string | null, col: Col) {
  const hoje = dateKey(new Date())
  const [state, setState] = useState<{ data: T[]; loading: boolean; key: string }>({ data: [], loading: true, key: '' })
  const key = `${estabelecimentoId}:${col}:${hoje}`

  useEffect(() => {
    if (!estabelecimentoId) return
    const q = query(sub(estabelecimentoId, col), where('entrouEm', '>=', Timestamp.fromDate(startOfDay(new Date()))))
    return onSnapshot(
      q,
      (snap) =>
        setState({
          // 'estimate': quem acabou de entrar já aparece com a hora local, antes do servidor confirmar.
          data: snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as unknown as T),
          loading: false,
          key,
        }),
      (e) => {
        console.error(e)
        setState({ data: [], loading: false, key })
      },
    )
  }, [estabelecimentoId, col, key])

  return state.key === key ? state : { data: [] as T[], loading: true, key }
}

const ordem = (a: { entrouEm: Timestamp | null }, b: { entrouEm: Timestamp | null }) =>
  (a.entrouEm?.toMillis() ?? Date.now()) - (b.entrouEm?.toMillis() ?? Date.now())

/** O que qualquer pessoa vê: quem está aguardando e quem foi chamado, por ordem de chegada. */
export function useFilaPublica(estabelecimentoId: string | null) {
  const { data, loading } = useHoje<FilaPublica>(estabelecimentoId, 'filaPublica')
  return useMemo(() => {
    const todos = [...data].sort(ordem)
    return {
      loading,
      todos,
      aguardando: todos.filter((f) => f.status === 'aguardando'),
      chamados: todos.filter((f) => f.status === 'chamado'),
    }
  }, [data, loading])
}

export interface PessoaNaFila extends FilaPublica {
  nome: string
  telefone: string
}

/** Para a barbearia: junta o status público com nome e telefone do documento privado. */
export function useFilaCompleta(uid: string) {
  const pub = useFilaPublica(uid)
  const priv = useHoje<FilaPrivada>(uid, 'fila')
  return useMemo(() => {
    const porId = new Map(priv.data.map((p) => [p.id, p]))
    const junta = (f: FilaPublica): PessoaNaFila => ({ ...f, nome: porId.get(f.id)?.nome ?? '…', telefone: porId.get(f.id)?.telefone ?? '' })
    return {
      loading: pub.loading || priv.loading,
      aguardando: pub.aguardando.map(junta),
      chamados: pub.chamados.map(junta),
      atendidos: pub.todos.filter((f) => f.status === 'atendido').length,
      desistencias: pub.todos.filter((f) => f.status === 'saiu').length,
    }
  }, [pub, priv])
}
