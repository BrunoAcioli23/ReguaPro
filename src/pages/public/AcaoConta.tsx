import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { applyActionCode, confirmPasswordReset, getIdToken, reload, signInWithEmailAndPassword, verifyPasswordResetCode } from 'firebase/auth'
import { CircleAlert, CircleCheck, KeyRound } from 'lucide-react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Button, buttonClass, Field, FullPageSpinner, Input } from '@/components/ui'
import { useAuth } from '@/hooks/auth'
import { auth } from '@/lib/firebase'
import { authErro } from '@/lib/authErrors'
import { DIAS_TESTE } from '@/lib/config'

/**
 * Página aberta pelos links dos e-mails do Firebase (confirmar e-mail, redefinir senha).
 * No Firebase, o "URL de ação" dos modelos de e-mail aponta para cá: /acao?mode=...&oobCode=...
 */
export default function AcaoConta() {
  const [params] = useSearchParams()
  const mode = params.get('mode')
  const code = params.get('oobCode') ?? ''

  if (!code) return <Erro titulo="Link incompleto" texto="Abra o link direto do e-mail, sem cortar nenhuma parte." />
  if (mode === 'verifyEmail') return <ConfirmarEmail code={code} />
  if (mode === 'resetPassword') return <NovaSenha code={code} />
  if (mode === 'recoverEmail') return <RecuperarEmail code={code} />
  return <Erro titulo="Link inválido" texto="Este link não é do RéguaPro ou já não vale mais." />
}

function Tela({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-[10vh] sm:px-8">{children}</main>
    </div>
  )
}

function Erro({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <Tela>
      <CircleAlert className="size-10 text-danger" aria-hidden />
      <h1 className="display mt-5 text-3xl sm:text-4xl">{titulo}</h1>
      <p className="mt-3 text-muted">{texto}</p>
      <div className="mt-8 flex flex-col gap-3">
        {children}
        <Link to="/entrar" className={buttonClass('secondary', 'lg')}>
          Ir para o login
        </Link>
      </div>
    </Tela>
  )
}

/** Roda uma vez só, mesmo com o StrictMode montando duas vezes. */
function useUmaVez(fn: () => void) {
  const feito = useRef(false)
  useEffect(() => {
    if (feito.current) return
    feito.current = true
    fn()
  }, [fn])
}

function ConfirmarEmail({ code }: { code: string }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [estado, setEstado] = useState<'confirmando' | 'ok' | 'erro'>('confirmando')

  const confirmar = useRef(async () => {
    let ok = false
    try {
      await applyActionCode(auth, code)
      ok = true
    } catch {
      // Link já usado (por exemplo, aberto duas vezes): vale se a conta já está confirmada.
    }
    const u = auth.currentUser
    if (u) {
      await reload(u).catch(() => {})
      if (u.emailVerified) {
        ok = true
        await getIdToken(u, true).catch(() => {}) // token novo, com o e-mail confirmado, para as regras
      }
    }
    // Avisa a aba do cadastro, se estiver aberta neste navegador.
    if (ok) localStorage.setItem('reguapro:emailConfirmado', String(Date.now()))
    setEstado(ok ? 'ok' : 'erro')
  }).current

  // Espera o login carregar, para saber se é a mesma pessoa neste navegador.
  if (loading) return <FullPageSpinner />
  return <ConfirmarEmailTela estado={estado} logado={!!user} confirmar={confirmar} onContinuar={() => navigate(user ? '/criar-conta' : '/entrar', { replace: true })} />
}

function ConfirmarEmailTela({
  estado,
  logado,
  confirmar,
  onContinuar,
}: {
  estado: 'confirmando' | 'ok' | 'erro'
  logado: boolean
  confirmar: () => Promise<void>
  onContinuar: () => void
}) {
  useUmaVez(confirmar)

  // Mesma pessoa, mesmo navegador: segue sozinho para abrir o painel.
  useEffect(() => {
    if (estado !== 'ok' || !logado) return
    const t = setTimeout(onContinuar, 1500)
    return () => clearTimeout(t)
  }, [estado, logado, onContinuar])

  if (estado === 'confirmando') return <FullPageSpinner />
  if (estado === 'erro')
    return <Erro titulo="Este link não vale mais" texto="Ele já foi usado ou expirou. Entre na sua conta para receber um link novo." />

  return (
    <Tela>
      <CircleCheck className="size-10 text-info-fg" aria-hidden />
      <h1 className="display mt-5 text-3xl sm:text-4xl">E-mail confirmado</h1>
      <p className="mt-3 text-muted">
        {logado
          ? 'Abrindo o painel da sua barbearia…'
          : `Pronto. Volte para a tela do cadastro ou entre na sua conta para começar os ${DIAS_TESTE} dias grátis.`}
      </p>
      <Button size="lg" className="mt-8 w-full" onClick={onContinuar}>
        {logado ? 'Abrir o painel' : 'Entrar'}
      </Button>
    </Tela>
  )
}

function NovaSenha({ code }: { code: string }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState<string | null>(null)
  const [invalido, setInvalido] = useState(false)
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    verifyPasswordResetCode(auth, code).then(setEmail, () => setInvalido(true))
  }, [code])

  if (invalido) return <Erro titulo="Este link não vale mais" texto='Ele já foi usado ou expirou. Na tela de login, clique em "Esqueci a senha" para receber outro.' />
  if (!email) return <FullPageSpinner />

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (senha.length < 6) return setErro('Use uma senha com pelo menos 6 caracteres.')
    setEnviando(true)
    try {
      await confirmPasswordReset(auth, code, senha)
      await signInWithEmailAndPassword(auth, email!, senha)
      navigate('/painel', { replace: true })
    } catch (err) {
      setErro(authErro(err))
      setEnviando(false)
    }
  }

  return (
    <Tela>
      <KeyRound className="size-10 text-info-fg" aria-hidden />
      <h1 className="display mt-5 text-3xl sm:text-4xl">Nova senha</h1>
      <p className="mt-3 text-muted">
        Para a conta <span className="text-ink">{email}</span>.
      </p>
      <form onSubmit={salvar} className="mt-8 flex flex-col gap-4">
        <Field label="Nova senha" hint="Pelo menos 6 caracteres.">
          {(id) => <Input id={id} type="password" autoComplete="new-password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus />}
        </Field>
        {erro && (
          <p role="alert" className="text-sm text-danger">
            {erro}
          </p>
        )}
        <Button type="submit" size="lg" loading={enviando} className="mt-2">
          Salvar e entrar
        </Button>
      </form>
    </Tela>
  )
}

function RecuperarEmail({ code }: { code: string }) {
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'erro'>('carregando')
  useEffect(() => {
    applyActionCode(auth, code).then(
      () => setEstado('ok'),
      () => setEstado('erro'),
    )
  }, [code])
  if (estado === 'carregando') return <FullPageSpinner />
  if (estado === 'erro') return <Erro titulo="Este link não vale mais" texto="Ele já foi usado ou expirou." />
  return (
    <Tela>
      <CircleCheck className="size-10 text-info-fg" aria-hidden />
      <h1 className="display mt-5 text-3xl sm:text-4xl">E-mail restaurado</h1>
      <p className="mt-3 text-muted">Sua conta voltou para o e-mail anterior. Por segurança, troque a senha no login, em "Esqueci a senha".</p>
      <Link to="/entrar" className={buttonClass('primary', 'lg', 'mt-8')}>
        Ir para o login
      </Link>
    </Tela>
  )
}
