import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { orderBy, query, Timestamp, where } from 'firebase/firestore'
import { CalendarClock, ListOrdered, Receipt } from 'lucide-react'
import { RevenueBars, type Bucket } from '@/components/app/RevenueBars'
import { Empty, Panel, PanelHeader, Segmented, Spinner, StatusChip, ButtonLink } from '@/components/ui'
import { sub } from '@/data/refs'
import { useShop } from '@/hooks/auth'
import { useLive } from '@/hooks/useLive'
import { useFilaPublica } from '@/hooks/useFila'
import { useAtendimentoDialog } from '@/layouts/AppLayout'
import { money, plural } from '@/lib/format'
import { temAgenda } from '@/lib/plans'
import { addDays, dateKey, endOfDay, fmtDiaCurto, fmtDiaLongo, fmtMes, fmtQuando, rangeDoPeriodo, startOfDay, timeStr, type Periodo } from '@/lib/time'
import type { Agendamento, Atendimento } from '@/lib/types'

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'semana', label: '7 dias' },
  { value: 'mes', label: 'Mês' },
  { value: 'ano', label: 'Ano' },
]

function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function agrupar(lista: Atendimento[], periodo: Periodo, inicio: Date, fim: Date): Bucket[] {
  const buckets: Bucket[] = []
  const add = (key: string, label: string, detalhe: string) => buckets.push({ key, label, detalhe, valor: 0, qtd: 0 })
  let keyOf: (d: Date) => string

  if (periodo === 'hoje') {
    const horas = lista.map((a) => a.data.toDate().getHours())
    const de = Math.min(8, ...horas)
    const ate = Math.max(20, ...horas)
    for (let h = de; h <= ate; h++) add(String(h), `${h}h`, `${h}h às ${h + 1}h`)
    keyOf = (d) => String(d.getHours())
  } else if (periodo === 'ano') {
    for (let m = 0; m <= fim.getMonth(); m++) {
      const d = new Date(inicio.getFullYear(), m, 1)
      add(String(m), fmtMes(d), fmtMes(d) + ' ' + d.getFullYear())
    }
    keyOf = (d) => String(d.getMonth())
  } else {
    for (let d = new Date(inicio); d <= fim; d = addDays(d, 1)) {
      add(dateKey(d), periodo === 'semana' ? fmtDiaCurto(d).split(',')[0]! : String(d.getDate()), fmtDiaCurto(d))
    }
    keyOf = dateKey
  }
  const map = new Map(buckets.map((b) => [b.key, b]))
  for (const a of lista) {
    const b = map.get(keyOf(a.data.toDate()))
    if (b) {
      b.valor += a.total
      b.qtd += 1
    }
  }
  return buckets
}

export default function Hoje() {
  const shop = useShop()
  const { registrar, editar } = useAtendimentoDialog()
  const [periodo, setPeriodo] = useState<Periodo>('hoje')
  const { inicio, fim } = useMemo(() => rangeDoPeriodo(periodo), [periodo])

  const { data: atendimentos, loading } = useLive<Atendimento>(
    () =>
      query(
        sub(shop.id, 'atendimentos'),
        where('data', '>=', Timestamp.fromDate(inicio)),
        where('data', '<=', Timestamp.fromDate(fim)),
        orderBy('data', 'desc'),
      ),
    `at:${shop.id}:${periodo}:${dateKey(inicio)}`,
  )

  const agendaOn = temAgenda(shop.plano)
  const hoje = new Date()
  const { data: agendaHoje } = useLive<Agendamento>(
    () =>
      agendaOn
        ? query(
            sub(shop.id, 'agendamentos'),
            where('inicio', '>=', Timestamp.fromDate(startOfDay(hoje))),
            where('inicio', '<=', Timestamp.fromDate(endOfDay(hoje))),
            orderBy('inicio'),
          )
        : null,
    `ag-hoje:${shop.id}:${agendaOn}:${dateKey(hoje)}`,
  )

  const faturamento = atendimentos.reduce((a, x) => a + x.total, 0)
  const ticket = atendimentos.length ? faturamento / atendimentos.length : 0
  const buckets = useMemo(() => agrupar(atendimentos, periodo, inicio, fim), [atendimentos, periodo, inicio, fim])

  const ranking = useMemo(() => {
    const m = new Map<string, { nome: string; qtd: number; valor: number }>()
    for (const a of atendimentos)
      for (const s of a.servicos) {
        const r = m.get(s.nome) ?? { nome: s.nome, qtd: 0, valor: 0 }
        r.qtd++
        r.valor += s.preco
        m.set(s.nome, r)
      }
    return [...m.values()].sort((a, b) => b.qtd - a.qtd).slice(0, 5)
  }, [atendimentos])
  const maxRank = ranking[0]?.qtd ?? 1

  const proximos = agendaHoje.filter((a) => (a.status === 'pendente' || a.status === 'confirmado') && a.inicio.toDate() >= new Date(Date.now() - 30 * 60000))
  const pendentes = agendaHoje.filter((a) => a.status === 'pendente').length
  const primeiroNome = shop.proprietario.split(' ')[0]
  const fila = useFilaPublica(shop.id)
  const mostrarFila = shop.filaAberta || fila.aguardando.length > 0 || fila.chamados.length > 0

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted first-letter:uppercase">{fmtDiaLongo(hoje)}</p>
          <h1 className="display mt-1 text-[1.9rem] sm:text-[2.4rem]">
            {saudacao()}
            {primeiroNome ? `, ${primeiroNome}` : ''}.
          </h1>
        </div>
        <Segmented label="Período" value={periodo} onChange={setPeriodo} options={PERIODOS} />
      </div>

      {/* Números do período: um painel só, dividido */}
      <Panel className="grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="col-span-2 border-b border-line p-5 sm:col-span-1 sm:border-b-0 sm:border-r">
          <p className="text-sm text-muted">Faturamento</p>
          <p className="num display mt-1 text-[2.4rem] sm:text-[2.8rem]">{loading ? '—' : money(faturamento)}</p>
        </div>
        <div className="border-r border-line p-5">
          <p className="text-sm text-muted">Atendimentos</p>
          <p className="num mt-1 text-[1.9rem] font-bold">{loading ? '—' : atendimentos.length}</p>
        </div>
        <div className="p-5">
          <p className="text-sm text-muted">Ticket médio</p>
          <p className="num mt-1 text-[1.9rem] font-bold">{loading ? '—' : money(ticket)}</p>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel className="p-5">
            {loading ? (
              <div className="grid h-[250px] place-items-center">
                <Spinner />
              </div>
            ) : (
              <RevenueBars
                data={buckets}
                titulo={periodo === 'hoje' ? 'Faturamento por hora' : periodo === 'ano' ? 'Faturamento por mês' : 'Faturamento por dia'}
              />
            )}
          </Panel>

          <Panel>
            <PanelHeader
              title="Últimos atendimentos"
              action={
                <Link to="/painel/atendimentos" className="text-sm text-muted hover:text-ink">
                  Ver todos
                </Link>
              }
            />
            {!loading && atendimentos.length === 0 ? (
              <Empty
                icon={<Receipt />}
                title={periodo === 'hoje' ? 'Nenhum atendimento hoje ainda' : 'Nenhum atendimento nesse período'}
                action={
                  <button onClick={() => registrar()} className="text-sm font-semibold text-primary-fg hover:underline">
                    Registrar o primeiro
                  </button>
                }
              >
                Cada corte registrado entra aqui e no faturamento.
              </Empty>
            ) : (
              <ul className="divide-y divide-line">
                {atendimentos.slice(0, 6).map((a) => (
                  <li key={a.id}>
                    <button onClick={() => editar(a)} className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-raised/50">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.clienteNome}</span>
                        <span className="block truncate text-sm text-muted">
                          {[...a.servicos.map((s) => s.nome), ...a.produtos.map((p) => (p.qtd > 1 ? `${p.qtd}× ${p.nome}` : p.nome))].join(', ')}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="num block font-semibold">{money(a.total)}</span>
                        <span className="block text-xs text-faint">{fmtQuando(a.data.toDate())}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          {mostrarFila && (
            <Link to="/painel/fila" className="block rounded-md border border-line bg-surface p-5 transition-colors hover:border-line-strong">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Fila agora</p>
                <ListOrdered className="size-5 text-faint" aria-hidden />
              </div>
              <p className="mt-2">
                <span className="num text-[2.2rem] font-bold leading-none">{fila.aguardando.length}</span>
                <span className="ml-2 text-muted">aguardando</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {!shop.filaAberta ? 'Fila fechada para novos clientes.' : fila.chamados.length ? `${plural(fila.chamados.length, 'chamado', 'chamados')} agora.` : 'Fila aberta.'}
              </p>
            </Link>
          )}
          {agendaOn ? (
            <Panel>
              <PanelHeader
                title="Próximos de hoje"
                description={pendentes ? `${plural(pendentes, 'pedido esperando', 'pedidos esperando')} sua resposta` : undefined}
                action={
                  <Link to="/painel/agenda" className="text-sm text-muted hover:text-ink">
                    Agenda
                  </Link>
                }
              />
              {proximos.length === 0 ? (
                <p className="px-5 py-6 text-sm text-muted">Ninguém marcado para o resto do dia.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {proximos.slice(0, 5).map((a) => (
                    <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                      <span className="num w-12 shrink-0 text-lg font-bold">{timeStr(a.inicio.toDate())}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{a.clienteNome}</span>
                        <span className="block truncate text-xs text-muted">{a.servicoNome}</span>
                      </span>
                      {a.status === 'pendente' && <StatusChip status="pendente" labels={{ pendente: 'Novo' }} />}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : (
            <Panel className="p-5">
              <CalendarClock className="size-6 text-primary-fg" aria-hidden />
              <p className="mt-3 font-semibold">Deixe o cliente marcar sozinho</p>
              <p className="mt-1 text-sm text-muted">No Platinum sua barbearia ganha uma página de agendamento e uma agenda do dia.</p>
              <ButtonLink to="/painel/configuracoes" variant="secondary" size="sm" className="mt-4">
                Ver planos
              </ButtonLink>
            </Panel>
          )}

          <Panel>
            <PanelHeader title="Serviços mais feitos" />
            {ranking.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">Aparece quando houver atendimentos no período.</p>
            ) : (
              <ul className="flex flex-col gap-3.5 px-5 py-4">
                {ranking.map((r) => (
                  <li key={r.nome}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate">{r.nome}</span>
                      <span className="num shrink-0 font-semibold">{r.qtd}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-line" aria-hidden>
                      <div className="h-full rounded-full bg-chart" style={{ width: `${(r.qtd / maxRank) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
