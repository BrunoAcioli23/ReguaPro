import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { onSnapshot } from 'firebase/firestore'
import { auth } from '@/lib/firebase'
import type { Estabelecimento } from '@/lib/types'
import { shopRef } from '@/data/refs'

interface AuthState {
  user: User | null
  shop: Estabelecimento | null
  /** true até sabermos se há sessão e, havendo, até o documento da barbearia chegar */
  loading: boolean
}

const Ctx = createContext<AuthState>({ user: null, shop: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, shop: null, loading: true })

  useEffect(() => {
    let unsubShop: (() => void) | undefined
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubShop?.()
      if (!user) {
        setState({ user: null, shop: null, loading: false })
        return
      }
      setState((s) => ({ ...s, user, loading: true }))
      unsubShop = onSnapshot(
        shopRef(user.uid),
        (snap) =>
          setState({
            user,
            shop: snap.exists() ? ({ id: snap.id, ...snap.data() } as Estabelecimento) : null,
            loading: false,
          }),
        () => setState({ user, shop: null, loading: false }),
      )
    })
    return () => {
      unsubShop?.()
      unsubAuth()
    }
  }, [])

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

/** Para telas dentro do painel, onde a barbearia sempre existe. */
export function useShop() {
  const { shop } = useContext(Ctx)
  if (!shop) throw new Error('useShop fora do painel')
  return shop
}
