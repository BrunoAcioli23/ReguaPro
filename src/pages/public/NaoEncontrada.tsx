import { PublicHeader } from '@/components/app/PublicHeader'
import { ButtonLink } from '@/components/ui'

export default function NaoEncontrada() {
  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-xl px-5 pt-[12vh] sm:px-8">
        <p className="num text-sm text-faint">404</p>
        <h1 className="display mt-2 text-4xl">Essa página não existe.</h1>
        <p className="mt-3 text-muted">O endereço pode ter mudado. A v2 do RéguaPro tem endereços novos.</p>
        <div className="mt-8 flex gap-2">
          <ButtonLink to="/">Ir para o início</ButtonLink>
          <ButtonLink to="/agendar" variant="secondary">
            Marcar horário
          </ButtonLink>
        </div>
      </main>
    </div>
  )
}
