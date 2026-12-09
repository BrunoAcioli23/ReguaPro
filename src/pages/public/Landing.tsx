import { Link } from 'react-router'
import { Check } from 'lucide-react'
import { DayRuler, type RulerItem } from '@/components/app/DayRuler'
import { PublicHeader } from '@/components/app/PublicHeader'
import { ButtonLink } from '@/components/ui'
import { Mark } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import { toMin } from '@/lib/time'

// Agenda de exemplo para o hero. Nomes fictícios.
const DEMO: RulerItem[] = [
  { id: '1', inicioMin: toMin('09:00'), duracaoMin: 30, titulo: 'Rafael', detalhe: 'Degradê', status: 'concluido' },
  { id: '2', inicioMin: toMin('09:30'), duracaoMin: 60, titulo: 'Diego', detalhe: 'Corte e barba', status: 'concluido' },
  { id: '3', inicioMin: toMin('11:00'), duracaoMin: 30, titulo: 'Thiago', detalhe: 'Corte', status: 'confirmado' },
  { id: '4', inicioMin: toMin('13:00'), duracaoMin: 30, titulo: 'Marcos', detalhe: 'Barba', status: 'confirmado' },
  {
    id: '5',
    inicioMin: toMin('13:30'),
    duracaoMin: 30,
    titulo: 'Lucas',
    detalhe: 'Pezinho',
    status: 'pendente',
    aside: <span className="mt-0.5 shrink-0 text-xs font-semibold text-info-fg">Novo pedido</span>,
  },
]

const FAQ = [
  {
    q: 'Meu cliente precisa baixar aplicativo?',
    a: 'Não. Ele abre o link da sua barbearia no navegador do celular, escolhe serviço, dia e horário, e coloca nome e WhatsApp. Sem senha, sem cadastro.',
  },
  {
    q: 'E se dois clientes tentarem o mesmo horário?',
    a: 'Só o primeiro consegue. O segundo vê na hora que o horário foi pego e escolhe outro. Serviços mais longos ocupam os horários seguidos que precisam.',
  },
  {
    q: 'Atendo por ordem de chegada. Serve para mim?',
    a: 'Serve. Abra a fila online e deixe o QR code no balcão. O cliente entra na fila pelo celular, vê quantas pessoas tem na frente e é avisado quando chegar a vez. Dá para usar junto com a agenda ou só a fila.',
  },
  {
    q: 'Funciona no celular?',
    a: 'Foi feito primeiro para o celular. Registrar um atendimento entre um corte e outro leva poucos toques. No computador, você ganha a visão completa do mês.',
  },
  {
    q: 'Posso trocar de plano?',
    a: 'Quando quiser, em Configurações. Ao voltar para o Inicial, sua página de agendamento sai do ar, mas nenhum atendimento ou cliente é apagado.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <PublicHeader />

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-20">
        <div>
          <h1 className="display text-[clamp(2.8rem,8vw,5.6rem)]">
            Sua barbearia
            <br />
            na régua.
          </h1>
          <span className="listras mt-6 block h-2 w-48 origin-left animate-draw rounded-full" aria-hidden />
          <p className="mt-6 max-w-[34rem] text-lg text-muted">
            Registre cada atendimento em segundos, deixe o cliente marcar horário pelo celular e feche o dia sabendo exatamente quanto entrou.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink to="/criar-conta" size="lg">
              Criar conta da barbearia
            </ButtonLink>
            <ButtonLink to="/agendar" size="lg" variant="ghost">
              Quero marcar um corte
            </ButtonLink>
          </div>
        </div>

        <figure className="relative">
          <div className="rounded-lg border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <p className="font-semibold">Sábado</p>
              <p className="text-sm text-muted">5 marcados</p>
            </div>
            <div className="px-3 py-4">
              <DayRuler
                inicioMin={toMin('09:00')}
                fimMin={toMin('14:30')}
                items={DEMO}
                pausa={{ inicioMin: toMin('12:00'), fimMin: toMin('13:00') }}
                agoraMin={toMin('11:20')}
                escala={1.15}
                animar
              />
            </div>
            <div className="flex items-baseline justify-between border-t border-line px-5 py-3.5">
              <p className="text-sm text-muted">Entrou até agora</p>
              <p className="num text-lg font-bold">{money(130)}</p>
            </div>
          </div>
          <figcaption className="mt-3 text-center text-xs text-faint">A agenda do dia no RéguaPro. Cada marca é um quarto de hora.</figcaption>
        </figure>
      </section>

      {/* O que muda */}
      <section className="border-y border-line bg-surface/50">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          {[
            {
              t: 'Registrar leva três toques',
              d: 'Cliente, serviço, pronto. O nome aparece enquanto você digita e o valor soma sozinho, com espaço para desconto e o que ele consumiu.',
            },
            {
              t: 'O cliente marca sozinho',
              d: 'Sua barbearia ganha um link para a bio do Instagram. O cliente escolhe o horário livre e você só confirma, sem troca de mensagem.',
            },
            {
              t: 'O caixa fecha sem conta',
              d: 'Faturamento do dia, da semana e do mês, ticket médio e os serviços que mais saem. Cada cliente com histórico de visitas.',
            },
          ].map((x) => (
            <div key={x.t} className="border-line px-5 py-10 sm:px-8 md:border-l md:first:border-l-0">
              <h2 className="text-lg font-bold">
                {x.t}
              </h2>
              <p className="mt-2 text-muted">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Link de agendamento */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="display text-3xl sm:text-4xl">Um link. A agenda inteira.</h2>
          <p className="mt-4 text-muted">
            Coloque na bio, mande no grupo, cole no WhatsApp. Quem abre vê só os horários livres de verdade, respeitando seu expediente, sua pausa do almoço e a duração de cada serviço.
          </p>
        </div>
        <div className="mt-8 flex max-w-2xl items-center gap-3 rounded-md border border-line-strong bg-bg px-4 py-3">
          <span className="size-2.5 rounded-full bg-info-fg" aria-hidden />
          <span className="num truncate text-sm sm:text-base">
            <span className="text-faint">reguapro.efforedevelopment.com.br/b/</span>
            <span className="text-ink">sua-barbearia</span>
          </span>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <h2 className="display text-3xl sm:text-4xl">Planos</h2>
        <p className="mt-3 text-muted">Um corte por mês paga o Inicial. Troque de plano quando quiser.</p>
        <div className="mt-10 grid overflow-hidden rounded-lg border border-line md:grid-cols-3">
          {PLANOS.map((p) => {
            const destaque = p.id === 'platinum'
            return (
              <div
                key={p.id}
                className={cn(
                  'flex flex-col border-line p-6 max-md:border-t max-md:first:border-t-0 md:border-l md:first:border-l-0 sm:p-8',
                  destaque && 'relative bg-surface',
                )}
              >
                {destaque && <span className="listras absolute inset-x-0 top-0 h-1.5" aria-hidden />}
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{p.nome}</h3>
                  {destaque && <span className="text-xs font-semibold text-primary-fg">Recomendado</span>}
                </div>
                <p className="mt-4">
                  <span className="num display text-4xl">{money(p.preco)}</span>
                  <span className="text-muted"> /mês</span>
                </p>
                <p className="mt-3 text-muted">{p.resumo}</p>
                <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
                  {p.inclui.map((i) => (
                    <li key={i} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary-fg" aria-hidden /> {i}
                    </li>
                  ))}
                  {p.emBreve?.map((i) => (
                    <li key={i} className="flex gap-2.5 text-faint">
                      <span className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {i} <span className="text-xs">(em breve)</span>
                    </li>
                  ))}
                </ul>
                <ButtonLink to={`/criar-conta?plano=${p.id}`} variant={destaque ? 'primary' : 'secondary'} className="mt-8">
                  Começar com o {p.nome}
                </ButtonLink>
              </div>
            )
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[18rem_1fr]">
          <h2 className="display text-3xl">Dúvidas</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-xl leading-none text-faint transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="-mt-1 max-w-[62ch] pb-5 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-faint sm:px-8">
          <span className="flex items-center gap-2.5">
            <Mark className="h-4" /> RéguaPro
          </span>
          <span className="flex flex-wrap gap-5">
            <Link to="/agendar" className="hover:text-ink">
              Marcar horário
            </Link>
            <Link to="/entrar" className="hover:text-ink">
              Entrar
            </Link>
            <a href="https://wa.me/5511942138664?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20R%C3%A9guaPro" target="_blank" rel="noreferrer" className="hover:text-ink">
              Suporte
            </a>
          </span>
          <span>
            Feito pela{' '}
            <a href="https://www.efforedevelopment.com.br" target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
              Effore Development
            </a>
          </span>
        </div>
      </footer>
    </div>
  )
}
