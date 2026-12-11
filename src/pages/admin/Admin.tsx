import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { onSnapshot, collection } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { LogOut, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Button, Empty, FullPageSpinner, PageHeader, Panel, Select } from '@/components/ui'
import { Logo } from '@/components/ui/Logo'
import { criarAssinatura, darCortesia, estenderDias, mudarPlano, mudarStatus, registrarPagamento } from '@/data/admin'
import { assinaturasCol, ROOT, withId } from '@/data/refs'
import { ehAdmin, situacao, useAuth } from '@/hooks/auth'
import { auth, db } from '@/lib/firebase'
import { ADMIN_EMAIL } from '@/lib/config'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { PLANOS, planoNome } from '@/lib/plans'
import type { Assinatura, Estabelecimento, PlanoId } from '@/lib/types'

export default function Admin() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/entrar" replace state={{ from: '/admin' }} />
  if (user.email?.toLowerCase() === ADMIN_EMAIL && !user.emailVerified) return <Navigate to="/criar-conta" replace />
  if (!ehAdmin(user))
    return (
      <main className="mx-auto max-w-md px-5 pt-[15vh]">
        <h1 className="display text-3xl">Sem acesso</h1>
        <p className="mt-3 text-muted">Esta área é só do administrador do RéguaPro.</p>
        <Link to="/painel" className="mt-6 inline-block font-semibold text-primary-fg hover:underline">
          Ir para o painel
        </Link>
      </main>
    )
  return <Painel />
}

type Linha = { shop: Estabelecimento; assinatura: Assinatura | null }

const STATUS_LABEL: Record<string, string> = { teste: 'Teste', ativa: 'Ativa', atrasada: 'Atrasada', cancelada: 'Cancelada', bloqueada: 'Bloqueada', cortesia: 'Cortesia' }

function Painel() {
  const [shops, setShops] = useState<Estabelecimento[] | null>(null)
  const [assinaturas, setAssinaturas] = useState<Assinatura[] | null>(null)

  useEffect(() => {
    const a = onSnapshot(collection(db, ROOT), (s) => setShops(s.docs.map((d) => withId<Estabelecimento>(d))), () => toast.error('Não foi possível ler as barbearias.'))
    const b = onSnapshot(assinaturasCol(), (s) => setAssinaturas(s.docs.map((d) => withId<Assinatura>(d))), () => toast.error('Sem permissão para ler as assinaturas. Publique as regras novas.'))
    return () => {
      a()
      b()
    }
  }, [])

  const linhas = useMemo<Linha[]>(() => {
    if (!shops || !assinaturas) return []
    const porId = new Map(assinaturas.map((x) => [x.id, x]))
    return shops
      .map((shop) => ({ shop, assinatura: porId.get(shop.id) ?? null }))
      .sort((x, y) => (y.shop.criadoEm?.toMillis() ?? 0) - (x.shop.criadoEm?.toMillis() ?? 0))
  }, [shops, assinaturas])

  const resumo = useMemo(() => {
    let teste = 0,
      ativas = 0,
      vencidas = 0,
      receita = 0
    for (const { shop, assinatura } of linhas) {
      if (!assinatura || assinatura.status === 'cortesia') continue // não pagam: fora da conta
      const s = situacao(assinatura)
      if (!s.liberado) vencidas++
      else if (assinatura?.status === 'teste') teste++
      else {
        ativas++
        receita += PLANOS.find((p) => p.id === (assinatura?.plano ?? shop.plano))?.preco ?? 0
      }
    }
    return { teste, ativas, vencidas, receita }
  }, [linhas])

  if (!shops || !assinaturas) return <FullPageSpinner />

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <span className="flex items-center gap-3">
          <Logo /> <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-muted">Admin</span>
        </span>
        <Button variant="ghost" size="sm" onClick={() => signOut(auth)}>
          <LogOut className="size-4" /> Sair
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8">
        <PageHeader title="Barbearias" description="Quem está em teste, quem pagou e quem venceu." />

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['Em teste', resumo.teste],
            ['Ativas', resumo.ativas],
            ['Vencidas ou bloqueadas', resumo.vencidas],
            ['Receita por mês', money(resumo.receita)],
          ].map(([l, v]) => (
            <Panel key={l} className="p-4">
              <p className="text-sm text-muted">{l}</p>
              <p className="num mt-1 text-2xl font-bold">{v}</p>
            </Panel>
          ))}
        </div>

        <Panel>
          {linhas.length === 0 ? (
            <Empty icon={<Store />} title="Nenhuma barbearia ainda" />
          ) : (
            <ul className="divide-y divide-line">
              {linhas.map((l) => (
                <LinhaBarbearia key={l.shop.id} {...l} />
              ))}
            </ul>
          )}
        </Panel>
        <p className="mt-4 text-xs text-faint">Pagamentos feitos pelo Asaas entram sozinhos. Use "Recebi pagamento" só para o que chegou por fora.</p>
      </main>
    </div>
  )
}

function LinhaBarbearia({ shop, assinatura }: Linha) {
  const [ocupado, setOcupado] = useState<string | null>(null)
  const s = situacao(assinatura)
  const vence = assinatura?.venceEm?.toDate()

  async function agir(nome: string, fn: () => Promise<unknown>, ok: string) {
    setOcupado(nome)
    try {
      await fn()
      toast.success(ok)
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível. Confira se as regras novas foram publicadas.')
    } finally {
      setOcupado(null)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
      <div className="flex min-w-56 flex-1 items-center gap-3">
        <Avatar nome={shop.nome} src={shop.logoUrl} className="size-10" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{shop.nome}</p>
          <p className="truncate text-sm text-muted">
            {[shop.proprietario, shop.cidade, shop.criadoEm && `desde ${shop.criadoEm.toDate().toLocaleDateString('pt-BR')}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <div className="w-44 text-sm">
        {assinatura ? (
          <>
            <span
              className={cn(
                'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold',
                !s.liberado ? 'bg-primary-soft text-primary-fg' : assinatura.status === 'teste' ? 'bg-info-soft text-info-fg' : 'bg-raised text-ink',
              )}
            >
              {!s.liberado && assinatura.status !== 'bloqueada' ? 'Vencida' : STATUS_LABEL[assinatura.status]}
            </span>
            <p className="mt-1 text-muted">{assinatura.status === 'cortesia' ? 'sem vencimento' : `até ${vence?.toLocaleDateString('pt-BR')}`}</p>
          </>
        ) : (
          <span className="text-muted">Sem assinatura (liberada)</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {assinatura ? (
          <>
            <Select
              aria-label={`Plano de ${shop.nome}`}
              value={assinatura.plano}
              onChange={(e) => agir('plano', () => mudarPlano(shop.id, e.target.value as PlanoId), `Plano ${planoNome(e.target.value as PlanoId)}`)}
              className="h-8 w-36 text-sm"
            >
              {PLANOS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </Select>
            {assinatura.status !== 'cortesia' && (
              <>
                <Button size="sm" loading={ocupado === 'pago'} onClick={() => agir('pago', () => registrarPagamento(assinatura), 'Mais um mês liberado')}>
                  Recebi pagamento
                </Button>
                <Button size="sm" variant="secondary" loading={ocupado === 'dias'} onClick={() => agir('dias', () => estenderDias(assinatura, 7), 'Mais 7 dias')}>
                  +7 dias
                </Button>
                <Button size="sm" variant="ghost" loading={ocupado === 'cortesia'} onClick={() => confirm(`Dar cortesia para ${shop.nome}? Plano Empresarial sem cobrança e sem vencimento.`) && agir('cortesia', () => darCortesia(shop.id), 'Cortesia: Empresarial sem cobrança')}>
                  Cortesia
                </Button>
              </>
            )}
            {assinatura.status === 'bloqueada' ? (
              <Button size="sm" variant="ghost" loading={ocupado === 'status'} onClick={() => agir('status', () => mudarStatus(shop.id, 'ativa'), 'Desbloqueada')}>
                Desbloquear
              </Button>
            ) : (
              <Button
                size="sm"
                variant="danger"
                loading={ocupado === 'status'}
                onClick={() => confirm(`Bloquear ${shop.nome}? O painel fica só para consulta e a fila e a agenda param de aceitar clientes.`) && agir('status', () => mudarStatus(shop.id, 'bloqueada'), 'Bloqueada')}
              >
                Bloquear
              </Button>
            )}
          </>
        ) : (
          <>
            <Button size="sm" variant="secondary" loading={ocupado === 'criar'} onClick={() => agir('criar', () => criarAssinatura(shop.id, shop.plano), 'Assinatura criada, ativa por 1 mês')}>
              Criar assinatura
            </Button>
            <Button size="sm" variant="ghost" loading={ocupado === 'cortesia'} onClick={() => agir('cortesia', () => darCortesia(shop.id), 'Cortesia: Empresarial sem cobrança')}>
              Dar cortesia
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
