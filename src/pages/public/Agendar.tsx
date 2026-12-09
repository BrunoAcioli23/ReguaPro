import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { MapPin, Search } from 'lucide-react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Avatar, Empty, Input, Spinner } from '@/components/ui'
import { listarComAgenda } from '@/data/agenda'
import { normalize } from '@/lib/format'
import { listarMeus } from '@/lib/meusAgendamentos'
import type { Estabelecimento } from '@/lib/types'

export default function Agendar() {
  const [lista, setLista] = useState<Estabelecimento[] | null>(null)
  const [erro, setErro] = useState(false)
  const [busca, setBusca] = useState('')
  const temMeus = useMemo(() => listarMeus().length > 0, [])

  useEffect(() => {
    listarComAgenda()
      .then(setLista)
      .catch((e) => {
        console.error(e)
        setErro(true)
      })
  }, [])

  const filtrada = useMemo(() => {
    const q = normalize(busca)
    if (!lista) return []
    return lista.filter((b) => !q || b.nomeBusca.includes(q) || normalize(b.cidade).includes(q) || normalize(b.endereco).includes(q))
  }, [lista, busca])

  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-8 sm:px-8">
        <h1 className="display text-3xl sm:text-4xl">Marcar horário</h1>
        <p className="mt-2 text-muted">Ache sua barbearia pelo nome ou pela cidade.</p>
        {temMeus && (
          <Link to="/meus-agendamentos" className="mt-3 inline-block text-sm font-semibold text-primary-fg hover:underline">
            Ver meus horários marcados
          </Link>
        )}

        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-faint" aria-hidden />
          <Input
            aria-label="Nome da barbearia ou cidade"
            placeholder="Nome da barbearia ou cidade"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="h-12 pl-11 text-base"
            autoFocus
          />
        </div>

        <div className="mt-6">
          {erro ? (
            <Empty title="Não foi possível carregar as barbearias">Confira sua conexão e recarregue a página.</Empty>
          ) : !lista ? (
            <div className="grid place-items-center py-16">
              <Spinner />
            </div>
          ) : filtrada.length === 0 ? (
            <Empty title={busca ? `Nenhuma barbearia com "${busca}"` : 'Nenhuma barbearia aceitando agendamento ainda'}>
              {busca ? 'Tente só uma parte do nome, ou a cidade.' : 'Peça para sua barbearia o link de agendamento.'}
            </Empty>
          ) : (
            <ul className="divide-y divide-line rounded-md border border-line bg-surface">
              {filtrada.map((b) => (
                <li key={b.id}>
                  <Link to={`/b/${b.id}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-raised/60">
                    <Avatar nome={b.nome} src={b.logoUrl} className="size-12" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{b.nome}</span>
                      {(b.endereco || b.cidade) && (
                        <span className="flex items-center gap-1 truncate text-sm text-muted">
                          <MapPin className="size-3.5 shrink-0" aria-hidden />
                          {[b.endereco, b.cidade].filter(Boolean).join(', ')}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
