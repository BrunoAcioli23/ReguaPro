import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { onSnapshot } from 'firebase/firestore'
import { auth } from '@/lib/firebase'
import { ADMIN_EMAIL } from '@/lib/config'
import type { Assinatura, Estabelecimento } from '@/lib/types'
import { assinaturaRef, shopRef } from '@/data/refs'

interface AuthState {
  user: User | null
  shop: Estabelecimento | null
  /** null: barbearia de antes das assinaturas (fica liberada) ou conta sem barbearia */
  assinatura: Assinatura | null
  /** true até sabermos se há sessão e, havendo, até o documento da barbearia chegar */
  loading: boolean
}

const Ctx = createContext<AuthState>({ user: null, shop: null, assinatura: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, shop: null, assinatura: null, loading: true })

  useEffect(() => {
    let unsubs: (() => void)[] = []
    const parar = () => {
      unsubs.forEach((u) => u())
      unsubs = []
    }
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      parar()
      if (!user) {
        setState({ user: null, shop: null, assinatura: null, loading: false })
        return
      }
      setState((s) => ({ ...s, user, loading: true }))
      unsubs.push(
        onSnapshot(
          shopRef(user.uid),
          (snap) => setState((s) => ({ ...s, user, shop: snap.exists() ? ({ id: snap.id, ...snap.data() } as Estabelecimento) : null, loading: false })),
          () => setState((s) => ({ ...s, user, shop: null, loading: false })),
        ),
        onSnapshot(
          assinaturaRef(user.uid),
          (snap) => setState((s) => ({ ...s, assinatura: snap.exists() ? ({ id: snap.id, ...snap.data() } as Assinatura) : null })),
          () => setState((s) => ({ ...s, assinatura: null })),
        ),
      )
    })
    return () => {
      parar()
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

export const ehAdmin = (user: User | null) => !!user && user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified

const DIA = 86_400_000

/** Situação da assinatura para o painel. Mesma conta das regras do Firestore (função liberado). */
export function situacao(a: Assinatura | null, agora = Date.now()) {
  if (!a) return { liberado: true, diasRestantes: null as number | null, legado: true }
  const vence = a.venceEm?.toMillis?.() ?? 0
  const liberado = a.status !== 'bloqueada' && vence > agora
  return { liberado, diasRestantes: Math.max(0, Math.ceil((vence - agora) / DIA)), legado: false }
}

export function useAssinatura() {
  const { assinatura } = useContext(Ctx)
  return { assinatura, ...situacao(assinatura) }
}
