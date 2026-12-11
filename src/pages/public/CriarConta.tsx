import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { createUserWithEmailAndPassword, getIdToken, reload, sendEmailVerification, signOut, updateProfile, type User } from 'firebase/auth'
import { Check, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Button, buttonClass, Field, FullPageSpinner, Input } from '@/components/ui'
import { criarEstabelecimento } from '@/data/estabelecimento'
import { ehAdmin, useAuth } from '@/hooks/auth'
import { auth } from '@/lib/firebase'
import { authErro } from '@/lib/authErrors'
import { ADMIN_EMAIL, CADASTRO_ABERTO, contatoLink, DIAS_TESTE } from '@/lib/config'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import type { PlanoId } from '@/lib/types'

// O que a pessoa preencheu fica guardado até ela confirmar o e-mail (pode confirmar em outra aba).
const PENDENTE = 'reguapro:cadastro'
const CRIANDO = 'reguapro:criando'
// Depois de confirmar, a página do Firebase mostra "Continuar", que volta para cá.
const VOLTA = { url: `${window.location.origin}/criar-conta` }
type Pendente = { nome: string; dono: string; plano: PlanoId }
const lerPendente = (): Pendente | null => {
  try {
    return JSON.parse(localStorage.getItem(PENDENTE) ?? 'null')
  } catch {
    return null
  }
}

export default function CriarConta() {
  const { user, shop, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const pendente = lerPendente()
  const inicial = PLANOS.some((p) => p.id === params.get('plano')) ? (params.get('plano') as PlanoId) : (pendente?.plano ?? 'platinum')

  const [plano, setPlano] = useState<PlanoId>(inicial)
  const [nome, setNome] = useState(pendente?.nome ?? '')
  const [dono, setDono] = useState(pendente?.dono ?? '')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (loading && !enviando) return <FullPageSpinner />
  if (user && ehAdmin(user)) return <Navigate to="/admin" replace />
  if (user && user.email?.toLowerCase() === ADMIN_EMAIL) return <ConfirmarEmail user={user} onConfirmado={() => navigate('/admin', { replace: true })} />
  if (user && shop && !enviando) return <Navigate to="/painel" replace />
  if (!CADASTRO_ABERTO) return <CadastroFechado logado={!!user} />
  // Conta criada mas sem barbearia (cadastro interrompido ou e-mail ainda não confirmado).
  const soBarbearia = !!user && !shop

  async function abrirBarbearia(u: User, dados: Pendente) {
    // Duas abas podem chegar aqui juntas (a do cadastro e a do link do e-mail): só uma cria.
    if (Date.now() - Number(localStorage.getItem(CRIANDO) ?? 0) < 30_000) return
    localStorage.setItem(CRIANDO, String(Date.now()))
    try {
      await criarEstabelecimento(u.uid, { nome: dados.nome, proprietario: dados.dono, plano: dados.plano })
      localStorage.removeItem(PENDENTE)
      navigate('/painel', { replace: true })
    } finally {
      localStorage.removeItem(CRIANDO)
    }
  }

  // E-mail já confirmado e dados do cadastro guardados: abre o painel sem pedir nada de novo.
  if (soBarbearia && user.emailVerified && pendente && pendente.nome.trim().length >= 2)
    return <AbrindoPainel abrir={() => getIdToken(user, true).then(() => abrirBarbearia(user, pendente))} />

  if (soBarbearia && !user.emailVerified)
    return (
      <ConfirmarEmail
        user={user}
        onConfirmado={async (u) => {
          const d = lerPendente()
          if (d && d.nome.trim().length >= 2) await abrirBarbearia(u, d)
          else navigate(0) // sem dados guardados (outro aparelho): mostra o formulário de novo
        }}
      />
    )

  async function criar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nome.trim().length < 2) return setErro('Escreva o nome da barbearia.')
    if (!soBarbearia && senha.length < 6) return setErro('Use uma senha com pelo menos 6 caracteres.')
    if (!aceite) return setErro('Para continuar, aceite os termos de uso e a política de privacidade.')
    setEnviando(true)
    const dados = { nome: nome.trim(), dono: dono.trim(), plano }
    try {
      if (soBarbearia) {
        await abrirBarbearia(user!, dados)
        return
      }
      localStorage.setItem(PENDENTE, JSON.stringify(dados))
      const u = (await createUserWithEmailAndPassword(auth, email.trim(), senha)).user
      if (dados.dono) await updateProfile(u, { displayName: dados.dono })
      await sendEmailVerification(u, VOLTA)
      // A tela de confirmar e-mail aparece sozinha: há usuário, sem barbearia e sem e-mail confirmado.
      setEnviando(false)
    } catch (err) {
      console.error(err)
      setErro(authErro(err))
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-12 px-5 pb-16 pt-[6vh] sm:px-8 lg:grid-cols-[1fr_22rem]">
        <div className="max-w-md">
          <h1 className="display text-3xl sm:text-4xl">{soBarbearia ? 'Falta só a barbearia' : 'Criar conta'}</h1>
          <p className="mt-2 text-muted">
            {soBarbearia ? 'Sua conta já existe. Diga o nome da barbearia para abrir o painel.' : `${DIAS_TESTE} dias grátis, sem cartão. Você só paga se continuar.`}
          </p>
          <form onSubmit={criar} className="mt-8 flex flex-col gap-4">
            <Field label="Nome da barbearia">
              {(id) => <Input id={id} required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Barbearia do Zé" autoFocus />}
            </Field>
            <Field label="Seu nome">{(id) => <Input id={id} autoComplete="name" value={dono} onChange={(e) => setDono(e.target.value)} />}</Field>
            {!soBarbearia && (
              <>
                <Field label="E-mail">
                  {(id) => <Input id={id} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
                </Field>
                <Field label="Senha" hint="Pelo menos 6 caracteres.">
                  {(id) => <Input id={id} type="password" autoComplete="new-password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} />}
                </Field>
              </>
            )}

            <fieldset className="lg:hidden">
              <legend className="mb-2 text-sm font-medium text-muted">Plano</legend>
              <PlanoPicker plano={plano} onChange={setPlano} />
            </fieldset>

            <label className="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
              <span>
                Li e aceito os{' '}
                <Link to="/termos" target="_blank" className="text-ink underline">
                  termos de uso
                </Link>{' '}
                e a{' '}
                <Link to="/privacidade" target="_blank" className="text-ink underline">
                  política de privacidade
                </Link>
                .
              </span>
            </label>
            {erro && (
              <p role="alert" className="text-sm text-danger">
                {erro}
              </p>
            )}
            <Button type="submit" size="lg" loading={enviando} className="mt-2">
              {soBarbearia ? 'Abrir painel' : 'Criar conta'}
            </Button>
          </form>
          {soBarbearia ? (
            <button onClick={() => signOut(auth)} className="mt-6 text-sm text-muted hover:text-ink">
              Usar outra conta
            </button>
          ) : (
            <p className="mt-8 text-sm text-muted">
              Já tem conta?{' '}
              <Link to="/entrar" className="font-semibold text-primary-fg hover:underline">
                Entrar
              </Link>
            </p>
          )}
        </div>

        <aside className="hidden lg:block">
          <p className="mb-3 text-sm font-medium text-muted">Plano</p>
          <PlanoPicker plano={plano} onChange={setPlano} />
          <p className="mt-3 text-xs text-faint">{DIAS_TESTE} dias grátis em qualquer plano. Dá para trocar de plano na hora de assinar.</p>
        </aside>
      </main>
    </div>
  )
}

function CadastroFechado({ logado }: { logado: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-[10vh] sm:px-8">
        <h1 className="display text-3xl sm:text-4xl">Cadastros fechados por enquanto</h1>
        <p className="mt-3 text-muted">Estamos começando com poucas barbearias. Quer usar o RéguaPro na sua? Chama a gente no WhatsApp.</p>
        <a
          href={contatoLink('Olá! Quero usar o RéguaPro na minha barbearia.')}
          target="_blank"
          rel="noreferrer"
          className={buttonClass('primary', 'lg', 'mt-8')}
        >
          Falar no WhatsApp
        </a>
        <p className="mt-8 text-sm text-muted">
          {logado ? (
            <button onClick={() => signOut(auth)} className="font-semibold text-primary-fg hover:underline">
              Sair desta conta
            </button>
          ) : (
            <>
              Já tem conta?{' '}
              <Link to="/entrar" className="font-semibold text-primary-fg hover:underline">
                Entrar
              </Link>
            </>
          )}
        </p>
      </main>
    </div>
  )
}

function PlanoPicker({ plano, onChange }: { plano: PlanoId; onChange: (p: PlanoId) => void }) {
  return (
    <div role="radiogroup" aria-label="Plano" className="flex flex-col gap-2">
      {PLANOS.map((p) => {
        const on = p.id === plano
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(p.id)}
            className={cn('flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors', on ? 'border-primary bg-primary-soft' : 'border-line hover:border-line-strong')}
          >
            <span className={cn('mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border', on ? 'border-primary bg-primary text-white' : 'border-line-strong')}>
              {on && <Check className="size-3" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{p.nome}</span>
                <span className="num text-sm">{money(p.preco)}/mês</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted">{p.resumo}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Depois de criar a conta: só abre o painel com o e-mail confirmado. */
function ConfirmarEmail({ user, onConfirmado }: { user: User; onConfirmado: (u: User) => void | Promise<void> }) {
  const [checando, setChecando] = useState(false)
  const [reenviando, setReenviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const seguiu = useRef(false)

  async function seguir() {
    if (seguiu.current) return
    seguiu.current = true
    try {
      await getIdToken(user, true) // token novo, com o e-mail confirmado, para as regras do Firestore
      await onConfirmado(user)
    } catch (err) {
      seguiu.current = false
      console.error(err)
      setErro(authErro(err))
    }
  }

  // Confere sozinho de tempos em tempos e quando a pessoa volta para a aba (ou confirma em outra aba).
  useEffect(() => {
    if (import.meta.env.MODE === 'demo') return // na demonstração, "Já confirmei" faz de conta
    const checar = async () => {
      if (document.visibilityState !== 'visible' || seguiu.current) return
      await reload(user).catch(() => {})
      if (user.emailVerified) seguir()
    }
    const t = setInterval(checar, 4000)
    const aoVoltar = () => checar()
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('storage', aoVoltar)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('storage', aoVoltar)
    }
  }, [user])

  async function jaConfirmei() {
    setErro(null)
    setChecando(true)
    try {
      await reload(user)
      if (!user.emailVerified) {
        setErro('Ainda não aparece confirmado. Abra o link do e-mail e tente de novo.')
        return
      }
      await seguir()
    } catch (err) {
      console.error(err)
      setErro(authErro(err))
    } finally {
      setChecando(false)
    }
  }

  async function reenviar() {
    setReenviando(true)
    try {
      await sendEmailVerification(user, VOLTA)
      toast.success('E-mail reenviado', { description: user.email ?? undefined })
    } catch (err) {
      setErro(authErro(err))
    } finally {
      setReenviando(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-[10vh] sm:px-8">
        <MailCheck className="size-10 text-info-fg" aria-hidden />
        <h1 className="display mt-5 text-3xl sm:text-4xl">Confirme seu e-mail</h1>
        <p className="mt-3 text-muted">
          Enviamos um link para <span className="text-ink">{user.email}</span>. Toque no botão do e-mail e esta tela segue sozinha. Se não achar o e-mail, olhe no spam ou nas promoções.
        </p>
        {erro && (
          <p role="alert" className="mt-6 text-sm text-danger">
            {erro}
          </p>
        )}
        <div className="mt-8 flex flex-col gap-3">
          <Button size="lg" loading={checando} onClick={jaConfirmei}>
            Já confirmei
          </Button>
          <Button variant="secondary" loading={reenviando} onClick={reenviar}>
            Reenviar e-mail
          </Button>
        </div>
        <button onClick={() => signOut(auth)} className="mt-8 text-sm text-muted hover:text-ink">
          Usar outra conta
        </button>
      </main>
    </div>
  )
}

function AbrindoPainel({ abrir }: { abrir: () => Promise<void> }) {
  const [erro, setErro] = useState<string | null>(null)
  const foi = useRef(false)
  useEffect(() => {
    if (foi.current) return
    foi.current = true
    abrir().catch((err) => {
      console.error(err)
      setErro(authErro(err))
    })
  }, [abrir])
  if (!erro) return <FullPageSpinner />
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-[10vh] sm:px-8">
        <h1 className="display text-3xl">Não deu para abrir o painel</h1>
        <p role="alert" className="mt-3 text-danger">
          {erro}
        </p>
        <Button size="lg" className="mt-8 w-full" onClick={() => window.location.reload()}>
          Tentar de novo
        </Button>
      </main>
    </div>
  )
}
