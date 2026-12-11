import { useMemo, useState } from 'react'
import { limit, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { CalendarClock, ChevronLeft, ChevronRight, Copy, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { DayRuler, type RulerItem } from '@/components/app/DayRuler'
import { Button, ButtonLink, Dialog, Empty, IconButton, Input, PageHeader, Panel, PanelHeader, StatusChip } from '@/components/ui'
import { mudarStatus } from '@/data/agenda'
import { sub } from '@/data/refs'
import { useShop } from '@/hooks/auth'
import { useLive } from '@/hooks/useLive'
import { useAtendimentoDialog } from '@/layouts/AppLayout'
import { money, whatsappLink } from '@/lib/format'
import { temAgenda } from '@/lib/plans'
import { addDays, dateKey, endOfDay, fmtDiaLongo, fmtQuando, fromDateKey, sameDay, startOfDay, toMin } from '@/lib/time'
import type { Agendamento, DiaSemana, StatusAgendamento } from '@/lib/types'

export default function Agenda() {
  const shop = useShop()
  if (!temAgenda(shop.plano)) return <SemAgenda />
  return <AgendaDoDia />
}

function SemAgenda() {
  return (
    <>
      <PageHeader title="Agenda" />
      <Panel>
        <Empty
          icon={<CalendarClock />}
          title="A agenda online faz parte do Platinum"
          action={
            <ButtonLink to="/painel/configuracoes" variant="secondary">
              Mudar de plano
            </ButtonLink>
          }
        >
          Seus clientes escolhem serviço e horário numa página da sua barbearia, e o horário já entra confirmado na sua agenda.
        </Empty>
      </Panel>
    </>
  )
}

function AgendaDoDia() {
  const shop = useShop()
  const { registrar } = useAtendimentoDialog()
  const [dia, setDia] = useState(() => startOfDay(new Date()))
  const [aberto, setAberto] = useState<Agendamento | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const { data: doDia } = useLive<Agendamento>(
    () =>
      query(
        sub(shop.id, 'agendamentos'),
        where('inicio', '>=', Timestamp.fromDate(startOfDay(dia))),
        where('inicio', '<=', Timestamp.fromDate(endOfDay(dia))),
        orderBy('inicio'),
      ),
    `agenda:${shop.id}:${dateKey(dia)}`,
  )
  // Próximos horários marcados, de hoje em diante (filtra o status aqui para não precisar de índice composto)
  const hoje = startOfDay(new Date())
  const { data: futuros } = useLive<Agendamento>(
    () => query(sub(shop.id, 'agendamentos'), where('inicio', '>=', Timestamp.fromDate(hoje)), orderBy('inicio'), limit(40)),
    `prox:${shop.id}:${dateKey(hoje)}`,
  )
  const proximos = useMemo(
    () => futuros.filter((a) => (a.status === 'confirmado' || a.status === 'pendente') && a.inicio.toDate() > new Date()).slice(0, 8),
    [futuros],
  )

  const h = shop.horarios[dia.getDay() as DiaSemana]
  const ativos = doDia.filter((a) => a.status !== 'recusado' && a.status !== 'cancelado')
  const descartados = doDia.length - ativos.length
  const minutos = ativos.map((a) => {
    const d = a.inicio.toDate()
    return d.getHours() * 60 + d.getMinutes()
  })
  const inicioMin = Math.min(h?.aberto ? toMin(h.inicio) : 8 * 60, ...minutos)
  const fimMin = Math.max(h?.aberto ? toMin(h.fim) : 19 * 60, ...ativos.map((a, i) => minutos[i]! + a.duracaoMin))
  const agora = new Date()

  const items: RulerItem[] = ativos.map((a, i) => ({
    id: a.id,
    inicioMin: minutos[i]!,
    duracaoMin: a.duracaoMin || shop.intervaloMin,
    titulo: a.clienteNome,
    detalhe: a.servicoNome,
    status: a.status,
    onClick: () => setAberto(a),
    aside: a.status === 'pendente' ? <span className="mt-0.5 shrink-0 text-xs font-semibold text-info-fg">Responder</span> : undefined,
  }))

  const link = `${location.origin}/b/${shop.id}`

  async function acao(a: Agendamento, status: StatusAgendamento, msg: string) {
    setOcupado(true)
    try {
      await mudarStatus(shop.id, a, status)
      toast.success(msg)
      setAberto(null)
    } catch (e) {
      console.error(e)
      toast.error('Não foi possível atualizar. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Agenda"
        description={shop.agendamentoOnline ? 'Os horários marcados pelo link entram aqui na hora, já confirmados.' : undefined}
        actions={
          shop.agendamentoOnline && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copiado', { description: 'Mande para seus clientes ou coloque na bio.' }))}
            >
              <Copy className="size-4" /> Copiar link de agendamento
            </Button>
          )
        }
      />

      {!shop.agendamentoOnline && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-info/50 bg-info-soft px-4 py-3">
          <p className="text-sm">Sua página de agendamento está desligada. Clientes ainda não conseguem marcar.</p>
          <ButtonLink to="/painel/configuracoes" size="sm">
            Ligar agendamento
          </ButtonLink>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex items-center gap-1">
              <IconButton label="Dia anterior" onClick={() => setDia((d) => addDays(d, -1))}>
                <ChevronLeft className="size-5" />
              </IconButton>
              <IconButton label="Próximo dia" onClick={() => setDia((d) => addDays(d, 1))}>
                <ChevronRight className="size-5" />
              </IconButton>
              <h2 className="ml-2 font-semibold first-letter:uppercase">{sameDay(dia, agora) ? 'Hoje' : fmtDiaLongo(dia)}</h2>
            </div>
            <div className="flex items-center gap-2">
              {!sameDay(dia, agora) && (
                <Button variant="ghost" size="sm" onClick={() => setDia(startOfDay(new Date()))}>
                  Hoje
                </Button>
              )}
              <Input
                type="date"
                aria-label="Escolher dia"
                className="h-8 w-auto text-sm"
                value={dateKey(dia)}
                onChange={(e) => e.target.value && setDia(fromDateKey(e.target.value))}
              />
            </div>
          </div>
          <div className="px-2 py-5 sm:px-4">
            {!h?.aberto && ativos.length === 0 ? (
              <Empty title="Fechado neste dia">Mude os dias de atendimento em Configurações.</Empty>
            ) : (
              <>
                <DayRuler
                  inicioMin={inicioMin}
                  fimMin={fimMin}
                  items={items}
                  pausa={h?.aberto && h.pausa ? { inicioMin: toMin(h.pausaInicio), fimMin: toMin(h.pausaFim) } : null}
                  agoraMin={sameDay(dia, agora) ? agora.getHours() * 60 + agora.getMinutes() : null}
                />
                {ativos.length === 0 && <p className="mt-4 text-center text-sm text-muted">Nenhum horário marcado neste dia.</p>}
                {descartados > 0 && (
                  <p className="mt-4 text-center text-xs text-faint">
                    {descartados} {descartados === 1 ? 'pedido recusado ou cancelado' : 'pedidos recusados ou cancelados'} neste dia.
                  </p>
                )}
              </>
            )}
          </div>
        </Panel>

        <Panel className="self-start">
          <PanelHeader title="Próximos horários" description={proximos.length ? undefined : 'Ninguém marcado ainda.'} />
          {proximos.length > 0 && (
            <ul className="divide-y divide-line">
              {proximos.map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => {
                      setDia(startOfDay(a.inicio.toDate()))
                      setAberto(a)
                    }}
                    className="flex w-full flex-col px-5 py-3 text-left hover:bg-raised/50"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {fmtQuando(a.inicio.toDate())}
                      {a.status === 'pendente' && <span className="text-xs text-info-fg">Responder</span>}
                    </span>
                    <span className="truncate text-sm text-muted">
                      {a.clienteNome}, {a.servicoNome.toLowerCase()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Dialog
        open={!!aberto}
        onClose={() => setAberto(null)}
        title={aberto?.clienteNome ?? ''}
        description={aberto ? fmtQuando(aberto.inicio.toDate()) : ''}
        footer={
          aberto && (
            <>
              {aberto.status === 'pendente' && (
                <>
                  <Button variant="danger" loading={ocupado} onClick={() => acao(aberto, 'recusado', 'Pedido recusado. O horário ficou livre.')}>
                    Recusar
                  </Button>
                  <Button loading={ocupado} onClick={() => acao(aberto, 'confirmado', 'Horário confirmado')}>
                    Confirmar horário
                  </Button>
                </>
              )}
              {aberto.status === 'confirmado' && (
                <>
                  <Button variant="danger" loading={ocupado} onClick={() => acao(aberto, 'cancelado', 'Horário cancelado. Ficou livre de novo.')}>
                    Cancelar horário
                  </Button>
                  <Button
                    onClick={() => {
                      const a = aberto
                      setAberto(null)
                      registrar({
                        clienteNome: a.clienteNome,
                        clienteTelefone: a.clienteTelefone,
                        servicoIds: [a.servicoId],
                        agendamentoId: a.id,
                        slots: a.slots?.length ? a.slots : [a.slotId],
                        data: a.inicio.toDate(),
                      })
                    }}
                  >
                    Registrar atendimento
                  </Button>
                </>
              )}
            </>
          )
        }
      >
        {aberto && (
          <dl className="grid grid-cols-[7rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted">Situação</dt>
            <dd>
              <StatusChip status={aberto.status} />
            </dd>
            <dt className="text-muted">Serviço</dt>
            <dd>
              {aberto.servicoNome}, <span className="num">{money(aberto.preco)}</span>
            </dd>
            <dt className="text-muted">Telefone</dt>
            <dd className="flex flex-wrap items-center gap-3">
              <span className="num">{aberto.clienteTelefone}</span>
              <a
                href={whatsappLink(
                  aberto.clienteTelefone,
                  `Olá, ${aberto.clienteNome.split(' ')[0]}! Aqui é da ${shop.nome}, sobre seu horário de ${fmtQuando(aberto.inicio.toDate()).toLowerCase()}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-primary-fg hover:underline"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            </dd>
          </dl>
        )}
      </Dialog>
    </>
  )
}
