import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PublicHeader } from '@/components/app/PublicHeader'
import { ButtonLink, buttonClass } from '@/components/ui'
import { Mark } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import { CADASTRO_ABERTO, contatoLink, DIAS_TESTE } from '@/lib/config'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import type { PlanoId } from '@/lib/types'

// Telas reais do app, capturadas do modo demonstração (public/landing).
const tela = (nome: string) => `/landing/${nome}.webp`

function Celular({ src, alt, className, prioridade }: { src: string; alt: string; className?: string; prioridade?: boolean }) {
  return (
    <div className={cn('relative shrink-0 rounded-[2.2rem] bg-[#26262b] p-[6px] shadow-[0_40px_80px_-28px_rgb(0_0_0/0.95)] ring-1 ring-white/10', className)}>
      <img
        src={src}
        alt={alt}
        width={780}
        height={1688}
        loading={prioridade ? 'eager' : 'lazy'}
        decoding="async"
        className="block aspect-[390/844] w-full rounded-[1.8rem] bg-bg object-cover object-top"
      />
    </div>
  )
}

function Recurso({ titulo, texto, plano, children, invertido }: { titulo: string; texto: string; plano: string; children: ReactNode; invertido?: boolean }) {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div className={cn(invertido && 'lg:order-2')}>
          <h2 className="display text-[clamp(2rem,4vw,3rem)]">{titulo}</h2>
          <p className="mt-4 max-w-[30rem] text-lg text-muted">{texto}</p>
          <p className="mt-5 text-sm text-faint">{plano}</p>
        </div>
        <div className="flex items-start justify-center gap-4 sm:gap-6">{children}</div>
      </div>
    </section>
  )
}

const RESUMO: Record<PlanoId, string> = {
  inicial: 'Atendimentos, clientes, caixa e fila online.',
  platinum: 'Tudo do Inicial e agendamento online.',
  empresarial: 'Para equipes. Agenda por barbeiro em breve.',
}

const FAQ = [
  { q: 'Preciso de cartão para testar?', a: `Não. Você cria a conta e usa ${DIAS_TESTE} dias sem pagar nada nem cadastrar cartão.` },
  { q: `E depois dos ${DIAS_TESTE} dias?`, a: 'Se assinar, tudo continua igual. Se não, o painel fica só para consulta. Nada é apagado.' },
  { q: 'Como eu pago?', a: 'Pix, boleto ou cartão, todo mês. Sem fidelidade: cancela quando quiser.' },
  { q: 'O cliente precisa baixar aplicativo?', a: 'Não. Ele abre o link ou o QR code no navegador do celular. Sem senha, sem cadastro.' },
  { q: 'Dois clientes podem pegar o mesmo horário?', a: 'Não. O segundo vê na hora que o horário foi pego e escolhe outro.' },
  { q: 'Posso trocar de plano?', a: 'Quando quiser, nas configurações. Nenhum atendimento ou cliente é apagado.' },
]

const PASSOS = [
  { t: 'Crie a conta', d: 'Nome da barbearia, e-mail e senha. Sem cartão.' },
  { t: `Use ${DIAS_TESTE} dias de graça`, d: 'Fila, agenda, clientes e caixa liberados no plano que você escolher.' },
  { t: 'Gostou? Assine', d: 'Pix, boleto ou cartão. Se não assinar, nada é cobrado.' },
]

function ChamadaTeste({ size = 'lg', children }: { size?: 'md' | 'lg'; children?: ReactNode }) {
  return CADASTRO_ABERTO ? (
    <ButtonLink to="/criar-conta" size={size}>
      {children ?? `Testar ${DIAS_TESTE} dias grátis`}
    </ButtonLink>
  ) : (
    <a href={contatoLink('Olá! Quero usar o RéguaPro na minha barbearia.')} target="_blank" rel="noreferrer" className={buttonClass('primary', size)}>
      Quero usar na minha barbearia
    </a>
  )
}

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <PublicHeader />

      {/* Abertura */}
      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pb-28 lg:pt-14">
        <div>
          <h1 className="display max-w-[12ch] text-[clamp(2.6rem,5.6vw,4.5rem)]">Agenda, fila e caixa da sua barbearia.</h1>
          <p className="mt-6 max-w-[30rem] text-lg text-muted">O cliente marca horário ou entra na fila pelo celular. Você vê quanto entrou no dia.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ChamadaTeste />
            <a href="#precos" className="inline-flex h-12 items-center px-4 font-semibold text-muted hover:text-ink">
              Ver preços
            </a>
          </div>
          {CADASTRO_ABERTO && (
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-faint">
              <span>Sem cartão de crédito</span>
              <span aria-hidden>·</span>
              <span>Sem fidelidade</span>
              <span aria-hidden>·</span>
              <span>Pix, boleto ou cartão</span>
            </p>
          )}
        </div>

        {/* Dois celulares: o painel do barbeiro e o celular do cliente sendo chamado */}
        <div className="relative mx-auto flex w-full max-w-[30rem] items-start justify-center pb-10 lg:max-w-none">
          <Celular src={tela('hoje')} alt="Painel do RéguaPro no celular: faturamento do mês, atendimentos e ticket médio" className="relative z-10 w-[47%] max-w-[16rem]" prioridade />
          <Celular
            src={tela('sua-vez')}
            alt="Celular do cliente com a tela vermelha: É a sua vez!"
            className="relative -ml-[6%] mt-16 w-[42%] max-w-[14.5rem] rotate-[4deg]"
            prioridade
          />
        </div>
      </section>

      <Recurso titulo="Fila pelo QR code" texto="O cliente entra na fila pela câmera do celular e acompanha a posição. Quando você chama, o celular dele vibra." plano="Em todos os planos.">
        <Celular src={tela('fila-painel')} alt="Tela da fila no painel: quem foi chamado e quem está aguardando" className="w-[46%] max-w-[15rem]" />
        <Celular src={tela('fila-cliente')} alt="Tela do cliente na fila: você é o 4º, 3 na sua frente" className="mt-14 w-[46%] max-w-[15rem]" />
      </Recurso>

      <Recurso titulo="Agendamento online" texto="Um link na bio do Instagram. O cliente vê os horários livres e marca. Você confirma com um toque." plano="No plano Platinum." invertido>
        <Celular src={tela('agendar')} alt="Página de agendamento: escolha do dia e do horário" className="w-[46%] max-w-[15rem]" />
        <Celular src={tela('agenda')} alt="Agenda do dia no painel, com os horários marcados" className="mt-14 w-[46%] max-w-[15rem]" />
      </Recurso>

      {/* Computador */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="display text-[clamp(2rem,4vw,3rem)]">No computador, o mês inteiro.</h2>
          <p className="mt-4 max-w-[34rem] text-lg text-muted">Faturamento, ticket médio, a fila e os próximos horários numa tela só.</p>
          <div className="mt-12 overflow-hidden rounded-lg border border-line-strong bg-surface shadow-[0_40px_90px_-30px_rgb(0_0_0/0.95)]">
            <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="ml-3 truncate rounded-sm bg-bg px-3 py-0.5 text-xs text-faint">reguapro.efforedevelopment.com.br/painel</span>
            </div>
            <img
              src={tela('desktop')}
              alt="Painel do RéguaPro no computador: faturamento do mês, gráfico por dia, fila agora e próximos horários"
              width={1920}
              height={1200}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
          </div>
        </div>
      </section>

      {/* Teste grátis */}
      {CADASTRO_ABERTO && (
        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid grid-cols-[minmax(0,1fr)] items-end gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <p className="num display text-[clamp(4.5rem,12vw,8.5rem)] leading-[0.85] text-primary-fg">{DIAS_TESTE} dias</p>
                <h2 className="display mt-3 text-[clamp(2rem,4vw,3rem)]">grátis para testar tudo.</h2>
              </div>
              <ChamadaTeste>Começar o teste</ChamadaTeste>
            </div>
            <ol className="mt-14 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
              {PASSOS.map((p, i) => (
                <li key={p.t} className="bg-bg p-6 sm:p-8">
                  <span className="num text-sm font-semibold text-faint">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-3 text-lg font-bold">{p.t}</h3>
                  <p className="mt-1.5 text-muted">{p.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Preços */}
      <section id="precos" className="scroll-mt-6 border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="display text-[clamp(2rem,4vw,3rem)]">Preços</h2>
          {CADASTRO_ABERTO && <p className="mt-3 text-lg text-muted">Todos com {DIAS_TESTE} dias grátis. Você só paga se continuar.</p>}
          <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
            {PLANOS.map((p) => {
              const destaque = p.id === 'platinum'
              return (
                <div key={p.id} className="relative flex flex-col bg-bg p-6 sm:p-8">
                  {destaque && <span className="listras absolute inset-x-0 top-0 h-1" aria-hidden />}
                  <h3 className="font-bold">{p.nome}</h3>
                  <p className="mt-3">
                    <span className="num display text-4xl">{money(p.preco)}</span>
                    <span className="text-muted"> por mês</span>
                  </p>
                  <p className="mt-3 flex-1 text-muted">{RESUMO[p.id]}</p>
                  {CADASTRO_ABERTO ? (
                    <ButtonLink to={`/criar-conta?plano=${p.id}`} variant={destaque ? 'primary' : 'secondary'} className="mt-6">
                      Testar o {p.nome} grátis
                    </ButtonLink>
                  ) : (
                    <a
                      href={contatoLink(`Olá! Quero usar o RéguaPro no plano ${p.nome}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClass(destaque ? 'primary' : 'secondary', 'md', 'mt-6')}
                    >
                      Quero o {p.nome}
                    </a>
                  )}
                </div>
              )
            })}
          </div>

          <dl className="mt-16 grid gap-8 md:grid-cols-3">
            {FAQ.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1.5 text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {CADASTRO_ABERTO && (
        <section className="relative border-t border-line">
          <span className="listras absolute inset-x-0 top-0 h-1" aria-hidden />
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between lg:py-20">
            <div>
              <h2 className="display text-[clamp(1.8rem,3.5vw,2.6rem)]">Teste na sua barbearia esta semana.</h2>
              <p className="mt-2 text-muted">{DIAS_TESTE} dias grátis, sem cartão. Cancela quando quiser.</p>
            </div>
            <ChamadaTeste />
          </div>
        </section>
      )}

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
