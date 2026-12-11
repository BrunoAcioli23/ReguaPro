import { createContext, useCallback, useContext, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { signOut } from 'firebase/auth'
import { CalendarClock, Gauge, ListOrdered, LogOut, Menu, Plus, Receipt, Scissors, Settings, Users, X } from 'lucide-react'
import { AtendimentoDialog, type Prefill } from '@/components/app/AtendimentoDialog'
import { Avatar, Button, ButtonLink } from '@/components/ui'
import { Logo } from '@/components/ui/Logo'
import { useAssinatura, useShop } from '@/hooks/auth'
import { auth } from '@/lib/firebase'
import { cn } from '@/lib/cn'
import { plural } from '@/lib/format'
import { planoNome } from '@/lib/plans'
import type { Atendimento } from '@/lib/types'

interface DialogApi {
  registrar: (prefill?: Prefill) => void
  editar: (a: Atendimento) => void
}
const AtendimentoCtx = createContext<DialogApi>({ registrar: () => {}, editar: () => {} })
export const useAtendimentoDialog = () => useContext(AtendimentoCtx)

const NAV = [
  { to: '/painel', label: 'Hoje', icon: Gauge, end: true },
  { to: '/painel/fila', label: 'Fila', icon: ListOrdered },
  { to: '/painel/agenda', label: 'Agenda', icon: CalendarClock },
  { to: '/painel/atendimentos', label: 'Atendimentos', icon: Receipt },
  { to: '/painel/clientes', label: 'Clientes', icon: Users },
  { to: '/painel/catalogo', label: 'Catálogo', icon: Scissors },
  { to: '/painel/configuracoes', label: 'Configurações', icon: Settings },
]
const NAV_MOBILE = NAV.slice(0, 4)

export default function AppLayout() {
  const shop = useShop()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<{ open: boolean; prefill?: Prefill | null; editando?: Atendimento | null }>({ open: false })
  const [maisAberto, setMaisAberto] = useState(false)

  const registrar = useCallback((prefill?: Prefill) => setDialog({ open: true, prefill: prefill ?? null }), [])
  const editar = useCallback((a: Atendimento) => setDialog({ open: true, editando: a }), [])

  async function sair() {
    await signOut(auth)
    navigate('/')
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex h-10 items-center gap-3 rounded-sm px-3 text-[0.94rem] font-medium transition-colors',
      isActive ? 'bg-raised text-ink shadow-[inset_2px_0_0_var(--color-primary)]' : 'text-muted hover:bg-raised/60 hover:text-ink',
    )

  return (
    <AtendimentoCtx.Provider value={{ registrar, editar }}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_1fr]">
        {/* Sidebar desktop */}
        <aside className="sticky top-0 hidden h-[calc(100dvh-var(--faixa-topo,0px))] flex-col border-r border-line bg-surface/60 px-3 py-5 lg:flex">
          <div className="px-3">
            <Logo />
          </div>
          <div className="mt-7 flex items-center gap-3 px-3">
            <Avatar nome={shop.nome} src={shop.logoUrl} className="size-9" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{shop.nome}</p>
              <p className="text-xs text-faint">Plano {planoNome(shop.plano)}</p>
            </div>
          </div>
          <Button className="mx-1 mt-5" onClick={() => registrar()}>
            <Plus className="size-4" strokeWidth={2.5} /> Registrar atendimento
          </Button>
          <nav className="mt-5 flex flex-col gap-0.5" aria-label="Painel">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon className="size-[1.1rem]" aria-hidden /> {label}
              </NavLink>
            ))}
          </nav>
          <button onClick={sair} className="mt-auto flex h-10 items-center gap-3 rounded-sm px-3 text-sm text-faint hover:bg-raised/60 hover:text-ink">
            <LogOut className="size-4" aria-hidden /> Sair
          </button>
        </aside>

        {/* Topo mobile */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar nome={shop.nome} src={shop.logoUrl} className="size-8" />
            <span className="truncate font-semibold">{shop.nome}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[72rem] px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          <AvisoAssinatura />
          <Outlet />
        </main>

        {/* Navegação inferior mobile */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          aria-label="Painel"
        >
          {NAV_MOBILE.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium', isActive ? 'text-primary-fg' : 'text-muted')}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
          <button onClick={() => setMaisAberto(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium text-muted">
            <Menu className="size-5" aria-hidden /> Mais
          </button>
        </nav>

        {/* Botão de registrar no mobile */}
        <button
          onClick={() => registrar()}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-primary pl-4 pr-5 font-semibold text-white shadow-[0_10px_30px_-6px_rgb(0_0_0/0.7)] lg:hidden"
        >
          <Plus className="size-5" strokeWidth={2.5} /> Atendimento
        </button>

        {/* Folha "Mais" */}
        {maisAberto && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Mais opções">
            <button className="absolute inset-0 bg-black/60" aria-label="Fechar" onClick={() => setMaisAberto(false)} />
            <div className="absolute inset-x-0 bottom-0 rounded-t-lg border-t border-line-strong bg-surface px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
              <div className="mb-2 flex items-center justify-between px-3">
                <span className="text-sm text-faint">Plano {planoNome(shop.plano)}</span>
                <button onClick={() => setMaisAberto(false)} aria-label="Fechar" className="grid size-9 place-items-center text-muted">
                  <X className="size-5" />
                </button>
              </div>
              {NAV.slice(4).map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass} onClick={() => setMaisAberto(false)}>
                  <Icon className="size-[1.1rem]" aria-hidden /> {label}
                </NavLink>
              ))}
              <button onClick={sair} className="flex h-10 w-full items-center gap-3 rounded-sm px-3 text-[0.94rem] text-muted">
                <LogOut className="size-[1.1rem]" aria-hidden /> Sair
              </button>
            </div>
          </div>
        )}
      </div>

      <AtendimentoDialog
        uid={shop.id}
        open={dialog.open}
        prefill={dialog.prefill}
        editando={dialog.editando}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
      />
    </AtendimentoCtx.Provider>
  )
}

/** Faixa no topo do painel: dias de teste que faltam, ou painel só para consulta. */
function AvisoAssinatura() {
  const { assinatura, liberado, diasRestantes } = useAssinatura()
  const { pathname } = useLocation()
  if (!assinatura || pathname.startsWith('/painel/assinar')) return null
  if (liberado && (assinatura.status !== 'teste' || (diasRestantes ?? 99) > 7)) return null

  const texto = liberado
    ? `Teste grátis: ${plural(diasRestantes ?? 0, 'dia restante', 'dias restantes')}. Assine para não perder o acesso.`
    : assinatura.status === 'bloqueada'
      ? 'Conta bloqueada. Seus dados estão guardados, mas o painel está só para consulta.'
      : assinatura.status === 'teste'
        ? 'Seu teste grátis acabou. Seus dados estão guardados, mas o painel está só para consulta até você assinar.'
        : 'Assinatura vencida. O painel está só para consulta até o pagamento.'

  return (
    <div
      role="status"
      className={cn(
        'mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm',
        liberado ? 'border-info/40 bg-info-soft' : 'border-primary/50 bg-primary-soft',
      )}
    >
      <p>{texto}</p>
      {assinatura.status !== 'bloqueada' && (
        <ButtonLink to="/painel/assinar" size="sm" variant={liberado ? 'secondary' : 'primary'}>
          Assinar agora
        </ButtonLink>
      )}
    </div>
  )
}
