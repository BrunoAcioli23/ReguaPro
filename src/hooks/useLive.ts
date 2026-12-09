import { useEffect, useState } from 'react'
import { onSnapshot, type Query } from 'firebase/firestore'
import { withId } from '@/data/refs'

/**
 * Assina uma consulta do Firestore e devolve os documentos atualizados em tempo real.
 * `key` deve mudar sempre que a consulta mudar (o objeto Query é recriado a cada render).
 */
export function useLive<T>(makeQuery: () => Query | null, key: string) {
  const [state, setState] = useState<{ data: T[]; loading: boolean; error: Error | null; key: string }>({
    data: [],
    loading: true,
    error: null,
    key,
  })

  useEffect(() => {
    const q = makeQuery()
    if (!q) {
      setState({ data: [], loading: false, error: null, key })
      return
    }
    setState((s) => ({ ...s, loading: true, key }))
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => withId<T>(d)), loading: false, error: null, key }),
      (error) => {
        console.error(error)
        setState({ data: [], loading: false, error, key })
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // Enquanto a nova consulta não responde, não mostra dados da consulta anterior como se fossem dela.
  return state.key === key ? state : { ...state, loading: true }
}
