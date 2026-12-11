import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { toast } from 'sonner'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Button, Field, Input } from '@/components/ui'
import { ehAdmin, useAuth } from '@/hooks/auth'
import { auth } from '@/lib/firebase'
import { authErro } from '@/lib/authErrors'
import { CADASTRO_ABERTO, contatoLink } from '@/lib/config'

export default function Entrar() {
  const { user, shop, loading } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/painel'
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (!loading && user) return <Navigate to={shop ? from : ehAdmin(user) ? '/admin' : '/criar-conta'} replace />

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), senha)
      navigate(from, { replace: true })
    } catch (err) {
      setErro(authErro(err))
    } finally {
      setEnviando(false)
    }
  }

  async function esqueci() {
    if (!email.includes('@')) return setErro('Escreva seu e-mail acima e clique de novo em "Esqueci a senha".')
    try {
      await sendPasswordResetEmail(auth, email.trim(), { url: `${window.location.origin}/entrar` })
      toast.success('Enviamos um link para redefinir a senha', { description: email.trim() })
    } catch (err) {
      setErro(authErro(err))
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-[8vh]">
        <div className="w-full max-w-sm">
          <h1 className="display text-3xl">Entrar no painel</h1>
          <p className="mt-2 text-muted">Para donos e equipe de barbearia.</p>
          <form onSubmit={entrar} className="mt-8 flex flex-col gap-4">
            <Field label="E-mail">{(id) => <Input id={id} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
            <Field label="Senha">
              {(id) => <Input id={id} type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />}
            </Field>
            {erro && (
              <p role="alert" className="text-sm text-danger">
                {erro}
              </p>
            )}
            <Button type="submit" size="lg" loading={enviando} className="mt-2">
              Entrar
            </Button>
            <button type="button" onClick={esqueci} className="self-start text-sm text-muted hover:text-ink">
              Esqueci a senha
            </button>
          </form>
          <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
            Ainda não usa o RéguaPro?{' '}
            {CADASTRO_ABERTO ? (
              <Link to="/criar-conta" className="font-semibold text-primary-fg hover:underline">
                Criar conta
              </Link>
            ) : (
              <a href={contatoLink('Olá! Quero usar o RéguaPro na minha barbearia.')} target="_blank" rel="noreferrer" className="font-semibold text-primary-fg hover:underline">
                Fale com a gente
              </a>
            )}
          </p>
          <p className="mt-3 text-sm text-muted">
            Quer marcar um corte?{' '}
            <Link to="/agendar" className="text-ink hover:underline">
              Encontre sua barbearia
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
