import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, MessageCircle, X } from 'lucide-react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { ButtonLink, Empty, IconButton, StatusChip } from '@/components/ui'
import { statusDoMeuAgendamento } from '@/data/agenda'
import { money, whatsappLink } from '@/lib/format'
import { listarMeus, removerMeu, type MeuAgendamento } from '@/lib/meusAgendamentos'
import { fmtQuando } from '@/lib/time'
import type { StatusAgendamento } from '@/lib/types'

export default function MeusAgendamentos() {
  const [lista, setLista] = useState<MeuAgendamento[]>(() => listarMeus().sort((a, b) => b.inicio - a.inicio))
  const [status, setStatus] = useState<Record<string, StatusAgendamento>>({})

  useEffect(() => {
    for (const a of lista) {
      if (status[a.agendamentoId]) continue
      statusDoMeuAgendamento(a.estabelecimentoId, a.slotId, a.agendamentoId)
        .then((s) => setStatus((m) => ({ ...m, [a.agendamentoId]: s })))
        .catch(() => {})
    }
  }, [lista, status])

  const agora = Date.now()
  const futuros = lista.filter((a) => a.inicio >= agora).reverse()
  const passados = lista.filter((a) => a.inicio < agora)

  const item = (a: MeuAgendamento, passado: boolean) => {
    const s = status[a.agendamentoId]
    return (
      <li key={a.agendamentoId} className="flex items-start gap-4 px-4 py-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{fmtQuando(new Date(a.inicio))}</p>
          <p className="text-sm text-muted">
            {a.servicoNome}, <span className="num">{money(a.preco)}</span>
          </p>
          <Link to={`/b/${a.estabelecimentoId}`} className="text-sm text-ink hover:underline">
            {a.estabelecimentoNome}
          </Link>
          {!passado && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {s && (
                <StatusChip
                  status={s}
                  labels={{ pendente: 'Esperando a barbearia', recusado: 'Não confirmado', cancelado: 'Cancelado pela barbearia' }}
                />
              )}
              {a.telefoneBarbearia && (s === 'pendente' || s === 'confirmado') && (
                <a
                  href={whatsappLink(a.telefoneBarbearia, `Oi! Sobre meu horário de ${fmtQuando(new Date(a.inicio)).toLowerCase()} (${a.servicoNome}).`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-primary-fg hover:underline"
                >
                  <MessageCircle className="size-4" /> Remarcar ou cancelar
                </a>
              )}
            </div>
          )}
        </div>
        <IconButton
          label="Tirar da lista"
          onClick={() => {
            removerMeu(a.agendamentoId)
            setLista((l) => l.filter((x) => x.agendamentoId !== a.agendamentoId))
          }}
        >
          <X className="size-4" />
        </IconButton>
      </li>
    )
  }

  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-8 sm:px-8">
        <h1 className="display text-3xl sm:text-4xl">Meus horários</h1>
        <p className="mt-2 text-muted">Os horários que você marcou neste aparelho.</p>

        {lista.length === 0 ? (
          <Empty icon={<CalendarDays />} title="Nenhum horário marcado por aqui" action={<ButtonLink to="/agendar">Marcar horário</ButtonLink>} />
        ) : (
          <>
            <h2 className="mb-3 mt-8 text-sm font-medium text-muted">Próximos</h2>
            {futuros.length ? (
              <ul className="divide-y divide-line rounded-md border border-line bg-surface">{futuros.map((a) => item(a, false))}</ul>
            ) : (
              <p className="text-sm text-muted">
                Nada marcado.{' '}
                <Link to="/agendar" className="text-primary-fg hover:underline">
                  Marcar horário
                </Link>
              </p>
            )}
            {passados.length > 0 && (
              <>
                <h2 className="mb-3 mt-10 text-sm font-medium text-muted">Anteriores</h2>
                <ul className="divide-y divide-line rounded-md border border-line bg-surface opacity-80">{passados.map((a) => item(a, true))}</ul>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
