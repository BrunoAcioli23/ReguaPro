import { Link } from 'react-router'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/hooks/auth'
import { ButtonLink } from '@/components/ui'

export function PublicHeader({ minimal }: { minimal?: boolean }) {
  const { user, shop } = useAuth()
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
      <Link to="/" aria-label="RéguaPro, início">
        <Logo />
      </Link>
      {!minimal && (
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link to="/agendar" className="rounded-sm px-3 py-2 text-sm text-muted hover:text-ink">
            Marcar horário
          </Link>
          {user && shop ? (
            <ButtonLink to="/painel" size="sm" variant="secondary">
              Abrir painel
            </ButtonLink>
          ) : (
            <ButtonLink to="/entrar" size="sm" variant="secondary">
              Entrar
            </ButtonLink>
          )}
        </nav>
      )}
    </header>
  )
}
