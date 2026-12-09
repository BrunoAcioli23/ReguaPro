import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { createUserWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { Check } from 'lucide-react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Button, buttonClass, Field, FullPageSpinner, Input } from '@/components/ui'
import { criarEstabelecimento } from '@/data/estabelecimento'
import { useAuth } from '@/hooks/auth'
import { auth } from '@/lib/firebase'
import { authErro } from '@/lib/authErrors'
import { CADASTRO_ABERTO, contatoLink } from '@/lib/config'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import type { PlanoId } from '@/lib/types'

export default function CriarConta() {
  const { user, shop, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const inicial = PLANOS.some((p) => p.id === params.get('plano')) ? (params.get('plano') as PlanoId) : 'platinum'

  const [plano, setPlano] = useState<PlanoId>(inicial)
  const [nome, setNome] = useState('')
  const [dono, setDono] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (loading && !enviando) return <FullPageSpinner />
  if (user && shop && !enviando) return <Navigate to="/painel" replace />
  if (!CADASTRO_ABERTO) return <CadastroFechado logado={!!user} />
  // Conta criada mas sem barbearia (cadastro interrompido): só falta a barbearia.
  const soBarbearia = !!user && !shop

  async function criar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nome.trim().length < 2) return setErro('Escreva o nome da barbearia.')
    if (!soBarbearia && senha.length < 6) return setErro('Use uma senha com pelo menos 6 caracteres.')
    setEnviando(true)
    try {
      const u = soBarbearia ? user! : (await createUserWithEmailAndPassword(auth, email.trim(), senha)).user
      if (dono.trim()) await updateProfile(u, { displayName: dono.trim() })
      await criarEstabelecimento(u.uid, { nome, proprietario: dono, plano })
      navigate('/painel', { replace: true })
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
            {soBarbearia ? 'Sua conta já existe. Diga o nome da barbearia para abrir o painel.' : 'Em dois minutos você registra o primeiro atendimento.'}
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
          <p className="mt-3 text-xs text-faint">Dá para trocar depois, em Configurações.</p>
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
