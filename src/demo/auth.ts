// Substituto de 'firebase/auth' no modo demonstração.
// Começa já logado na barbearia de exemplo. Qualquer e-mail e senha entram nela.
import { authStorage, latencia } from './store'

export interface User {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
}

export const DEMO_USER: User = { uid: 'demo', email: 'demo@reguapro.app', displayName: 'Diego', emailVerified: true }

const salvo = authStorage.ler()
// Sessões salvas antes da confirmação de e-mail existir contam como confirmadas.
let atual: User | null = salvo === undefined ? DEMO_USER : salvo && { ...salvo, emailVerified: salvo.emailVerified ?? true }
const ouvintes = new Set<(u: User | null) => void>()

function mudar(u: User | null) {
  atual = u
  authStorage.gravar(u)
  ouvintes.forEach((cb) => cb(u))
}

const auth = { languageCode: 'pt-BR' as string | null, get currentUser() { return atual } }
export const getAuth = (_app?: unknown) => auth

export function onAuthStateChanged(_auth: unknown, cb: (u: User | null) => void) {
  ouvintes.add(cb)
  setTimeout(() => ouvintes.has(cb) && cb(atual), 50)
  return () => {
    ouvintes.delete(cb)
  }
}

export async function signInWithEmailAndPassword(_auth: unknown, _email: string, _senha: string) {
  await latencia(300)
  mudar(DEMO_USER)
  return { user: DEMO_USER }
}

export async function createUserWithEmailAndPassword(_auth: unknown, email: string, _senha: string) {
  await latencia(300)
  const user: User = { uid: 'novo-' + Math.random().toString(36).slice(2, 10), email, displayName: null, emailVerified: false }
  mudar(user)
  return { user }
}

export async function updateProfile(user: User, p: { displayName?: string | null }) {
  user.displayName = p.displayName ?? user.displayName
  if (atual?.uid === user.uid) authStorage.gravar(user)
}

export async function signOut(_auth: unknown) {
  mudar(null)
}

export async function sendPasswordResetEmail(_auth: unknown, _email: string, _volta?: unknown) {
  await latencia(300)
}

// Na demonstração não sai e-mail. "Já confirmei" (reload) faz de conta que a pessoa clicou no link.
export async function sendEmailVerification(_user: User, _volta?: unknown) {
  await latencia(300)
}

export async function reload(user: User) {
  await latencia(150)
  user.emailVerified = true
  if (atual?.uid === user.uid) authStorage.gravar(user)
}

export async function getIdToken(user: User, _forcar?: boolean) {
  return `demo-token-${user.uid}`
}

// Links dos e-mails (página /acao). Na demonstração não há e-mail, então só fazem de conta.
export async function applyActionCode(_auth: unknown, _code: string) {
  await latencia(300)
  if (atual) atual.emailVerified = true
}

export async function verifyPasswordResetCode(_auth: unknown, _code: string) {
  await latencia(300)
  return DEMO_USER.email
}

export async function confirmPasswordReset(_auth: unknown, _code: string, _senha: string) {
  await latencia(300)
}
