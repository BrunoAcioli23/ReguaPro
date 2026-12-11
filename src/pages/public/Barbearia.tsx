import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarCheck, Check, MapPin, MessageCircle } from 'lucide-react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Avatar, Button, ButtonLink, Empty, Field, FullPageSpinner, Input, Spinner } from '@/components/ui'
import { carregarEstabelecimento, carregarServicos, criarAgendamento, horariosOcupados, HorarioOcupadoError } from '@/data/agenda'
import { cn } from '@/lib/cn'
import { money, phoneMask, whatsappLink } from '@/lib/format'
import { guardarEu, guardarMeu, lerEu } from '@/lib/meusAgendamentos'
import { addDays, dateKey, DIAS_CURTOS, fmtDiaLongo, gerarSlots, startOfDay, toMin } from '@/lib/time'
import type { DiaSemana, Estabelecimento, Servico } from '@/lib/types'

const DIAS_A_FRENTE = 21

export default function Barbearia() {
  const { id = '' } = useParams()
  const [shop, setShop] = useState<Estabelecimento | null | undefined>(undefined)
  const [servicos, setServicos] = useState<Servico[]>([])

  useEffect(() => {
    Promise.all([carregarEstabelecimento(id), carregarServicos(id)])
      .then(([s, sv]) => {
        setShop(s)
        setServicos(sv)
      })
      .catch(() => setShop(null))
  }, [id])

  if (shop === undefined) return <FullPageSpinner />
  if (shop === null)
    return (
      <div className="min-h-dvh">
        <PublicHeader />
        <Empty title="Barbearia não encontrada" action={<ButtonLink to="/agendar">Procurar barbearia</ButtonLink>}>
          O link pode estar errado ou a barbearia saiu do RéguaPro.
        </Empty>
      </div>
    )

  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-2xl px-5 pb-40 pt-6 sm:px-8">
        <div className="flex items-center gap-4">
          <Avatar nome={shop.nome} src={shop.logoUrl} className="size-16 text-lg" />
          <div className="min-w-0">
            <h1 className="display text-2xl sm:text-3xl">{shop.nome}</h1>
            {(shop.endereco || shop.cidade) && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="size-4 shrink-0" aria-hidden /> {[shop.endereco, shop.cidade].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>
        {shop.telefone && (
          <a href={whatsappLink(shop.telefone)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary-fg hover:underline">
            <MessageCircle className="size-4" /> Falar no WhatsApp
          </a>
        )}

        {shop.agendamentoOnline ? (
          <Reserva shop={shop} servicos={servicos} />
        ) : (
          <div className="mt-10 rounded-md border border-line bg-surface p-6">
            <p className="font-semibold">Essa barbearia não está recebendo agendamentos pelo site agora.</p>
            <p className="mt-1 text-sm text-muted">{shop.telefone ? 'Chame no WhatsApp para marcar.' : 'Fale direto com a barbearia para marcar.'}</p>
          </div>
        )}
      </main>
    </div>
  )
}

function Passo({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 flex items-center gap-3 font-semibold">
        <span className="num grid size-6 place-items-center rounded-full border border-line-strong text-xs text-muted">{n}</span>
        {titulo}
      </h2>
      {children}
    </section>
  )
}

function Reserva({ shop, servicos }: { shop: Estabelecimento; servicos: Servico[] }) {
  const eu = useMemo(lerEu, [])
  const [servico, setServico] = useState<Servico | null>(servicos.length === 1 ? servicos[0]! : null)
  const [dia, setDia] = useState<Date | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [ocupados, setOcupados] = useState<Set<string> | null>(null)
  const [nome, setNome] = useState(eu.nome)
  const [tel, setTel] = useState(eu.telefone)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState<{ dia: Date; hora: string; servico: Servico } | null>(null)
  const [recarregar, setRecarregar] = useState(0)

  const dias = useMemo(() => {
    const hoje = startOfDay(new Date())
    return Array.from({ length: DIAS_A_FRENTE }, (_, i) => addDays(hoje, i))
  }, [])
  const abertoNoDia = (d: Date) => gerarSlots(shop.horarios[d.getDay() as DiaSemana], shop.intervaloMin, d).length > 0

  useEffect(() => {
    if (!dia) return
    setOcupados(null)
    horariosOcupados(shop.id, dateKey(dia))
      .then(setOcupados)
      .catch(() => setOcupados(new Set()))
  }, [dia, shop.id, recarregar])

  // Um serviço de 60 min com intervalo de 30 min precisa de 2 horários seguidos livres.
  const horarios = useMemo(() => {
    if (!dia || !servico || !ocupados) return []
    const slots = gerarSlots(shop.horarios[dia.getDay() as DiaSemana], shop.intervaloMin, dia)
    const n = Math.max(1, Math.ceil((servico.duracaoMin || shop.intervaloMin) / shop.intervaloMin))
    return slots.map((h, i) => {
      const bloco = slots.slice(i, i + n)
      const seguido = bloco.length === n && bloco.every((b, j) => j === 0 || toMin(b) - toMin(bloco[j - 1]!) === shop.intervaloMin)
      return { hora: h, bloco, livre: seguido && bloco.every((b) => !ocupados.has(b)) }
    })
  }, [dia, servico, ocupados, shop])

  const escolhido = horarios.find((h) => h.hora === hora)
  const pronto = servico && dia && escolhido?.livre

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    if (!servico || !dia || !escolhido) return
    if (nome.trim().length < 2) return setErro('Escreva seu nome.')
    if (tel.replace(/\D/g, '').length < 10) return setErro('Escreva seu WhatsApp com DDD.')
    setErro(null)
    setEnviando(true)
    try {
      const r = await criarAgendamento({
        estabelecimentoId: shop.id,
        dia,
        diaKey: dateKey(dia),
        horas: escolhido.bloco,
        servico,
        clienteNome: nome,
        clienteTelefone: tel,
      })
      guardarEu(nome.trim(), tel)
      guardarMeu({
        estabelecimentoId: shop.id,
        estabelecimentoNome: shop.nome,
        telefoneBarbearia: shop.telefone,
        agendamentoId: r.agendamentoId,
        slotId: r.slotId,
        servicoNome: servico.nome,
        preco: servico.preco,
        inicio: new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), ...(escolhido.hora.split(':').map(Number) as [number, number])).getTime(),
      })
      setFeito({ dia, hora: escolhido.hora, servico })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (err instanceof HorarioOcupadoError) {
        setErro('Alguém acabou de pegar esse horário. Escolha outro.')
        setHora(null)
        setRecarregar((n) => n + 1)
      } else {
        console.error(err)
        setErro('Não foi possível marcar. Confira sua conexão e tente de novo.')
      }
    } finally {
      setEnviando(false)
    }
  }

  if (feito)
    return (
      <div className="mt-10 rounded-md border border-info/50 bg-info-soft p-6">
        <CalendarCheck className="size-7 text-info-fg" aria-hidden />
        <h2 className="display mt-3 text-2xl">Horário confirmado</h2>
        <p className="mt-2">
          <span className="first-letter:uppercase">{fmtDiaLongo(feito.dia)}</span>, às <strong className="num">{feito.hora}</strong>. {feito.servico.nome},{' '}
          <span className="num">{money(feito.servico.preco)}</span>.
        </p>
        <p className="mt-3 text-sm text-muted">Seu horário está garantido. Você vê seus horários em Meus horários, neste aparelho. Se precisar desmarcar, avise a barbearia.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink to="/meus-agendamentos">Meus horários</ButtonLink>
          {shop.telefone && (
            <a href={whatsappLink(shop.telefone, `Oi! Acabei de marcar ${feito.servico.nome} para ${fmtDiaLongo(feito.dia)} às ${feito.hora}.`)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-sm border border-line-strong px-4 font-semibold hover:bg-raised">
              <MessageCircle className="size-4" /> Avisar no WhatsApp
            </a>
          )}
        </div>
      </div>
    )

  return (
    <form onSubmit={confirmar}>
      <Passo n={1} titulo="Serviço">
        {servicos.length === 0 ? (
          <p className="text-sm text-muted">A barbearia ainda não cadastrou serviços.</p>
        ) : (
          <div role="radiogroup" aria-label="Serviço" className="divide-y divide-line rounded-md border border-line bg-surface">
            {servicos.map((s) => {
              const on = servico?.id === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setServico(s)
                    setHora(null)
                  }}
                  className={cn('flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors first:rounded-t-md last:rounded-b-md', on ? 'bg-primary-soft' : 'hover:bg-raised/60')}
                >
                  <span className={cn('grid size-4 shrink-0 place-items-center rounded-full border', on ? 'border-primary bg-primary text-white' : 'border-line-strong')}>
                    {on && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="flex-1">
                    <span className="block font-medium">{s.nome}</span>
                    {s.duracaoMin > 0 && <span className="text-sm text-muted">{s.duracaoMin} min</span>}
                  </span>
                  <span className="num font-semibold">{money(s.preco)}</span>
                </button>
              )
            })}
          </div>
        )}
      </Passo>

      <Passo n={2} titulo="Dia">
        <div className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8" role="radiogroup" aria-label="Dia">
          {dias.map((d) => {
            const aberto = abertoNoDia(d)
            const on = dia && dateKey(d) === dateKey(dia)
            return (
              <button
                key={dateKey(d)}
                type="button"
                role="radio"
                aria-checked={!!on}
                aria-label={fmtDiaLongo(d) + (aberto ? '' : ', fechado')}
                disabled={!aberto}
                onClick={() => {
                  setDia(d)
                  setHora(null)
                }}
                className={cn(
                  'flex w-16 shrink-0 snap-start flex-col items-center rounded-md border py-2.5 transition-colors',
                  on ? 'border-primary bg-primary text-white' : 'border-line bg-surface hover:border-line-strong',
                  !aberto && 'opacity-35',
                )}
              >
                <span className={cn('text-xs', on ? 'text-white/80' : 'text-muted')}>{DIAS_CURTOS[d.getDay()]}</span>
                <span className="num text-lg font-bold">{d.getDate()}</span>
              </button>
            )
          })}
        </div>
      </Passo>

      <Passo n={3} titulo="Horário">
        {!servico || !dia ? (
          <p className="text-sm text-muted">Escolha o serviço e o dia para ver os horários livres.</p>
        ) : !ocupados ? (
          <Spinner />
        ) : horarios.filter((h) => h.livre).length === 0 ? (
          <p className="text-sm text-muted">Nenhum horário livre nesse dia{servico.duracaoMin > shop.intervaloMin ? ' para esse serviço' : ''}. Tente outro dia.</p>
        ) : (
          <div role="radiogroup" aria-label="Horário" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {horarios.map((h) => (
              <button
                key={h.hora}
                type="button"
                role="radio"
                aria-checked={hora === h.hora}
                disabled={!h.livre}
                onClick={() => setHora(h.hora)}
                className={cn(
                  'num h-11 rounded-sm border text-sm font-semibold transition-colors',
                  hora === h.hora ? 'border-primary bg-primary text-white' : 'border-line bg-surface hover:border-line-strong',
                  !h.livre && 'border-transparent bg-transparent text-faint line-through opacity-50',
                )}
              >
                {h.hora}
              </button>
            ))}
          </div>
        )}
      </Passo>

      <Passo n={4} titulo="Seus dados">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome">{(id) => <Input id={id} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />}</Field>
          <Field label="WhatsApp" hint="A barbearia usa para falar com você.">
            {(id) => <Input id={id} type="tel" autoComplete="tel" inputMode="tel" value={tel} onChange={(e) => setTel(phoneMask(e.target.value))} placeholder="(11) 90000-0000" />}
          </Field>
        </div>
      </Passo>

      {/* Resumo fixo embaixo */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-5 py-3 sm:px-8">
          <div className="min-w-0 flex-1 text-sm">
            {erro ? (
              <p role="alert" className="text-danger">
                {erro}
              </p>
            ) : pronto ? (
              <>
                <p className="truncate font-semibold">
                  {servico.nome}, <span className="num">{money(servico.preco)}</span>
                </p>
                <p className="truncate text-muted first-letter:uppercase">
                  {fmtDiaLongo(dia)}, <span className="num">{hora}</span>
                </p>
              </>
            ) : (
              <p className="text-muted">{!servico ? 'Escolha um serviço' : !dia ? 'Escolha o dia' : 'Escolha o horário'}</p>
            )}
          </div>
          <Button type="submit" size="lg" disabled={!pronto} loading={enviando}>
            Marcar horário
          </Button>
        </div>
      </div>
      <p className="mt-10 text-center text-xs text-faint">
        Já marcou?{' '}
        <Link to="/meus-agendamentos" className="underline">
          Ver meus horários
        </Link>
      </p>
    </form>
  )
}
