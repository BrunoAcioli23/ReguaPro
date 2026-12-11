import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { ButtonLink, buttonClass } from '@/components/ui'
import { Logo, Mark } from '@/components/ui/Logo'
import { useAuth } from '@/hooks/auth'
import { cn } from '@/lib/cn'
import { CADASTRO_ABERTO, contatoLink, DIAS_TESTE } from '@/lib/config'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'

// Telas reais do app, capturadas do modo demonstração (public/landing).
const tela = (nome: string) => `/landing/${nome}.webp`
const SUPORTE = 'https://wa.me/5511942138664?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20R%C3%A9guaPro'

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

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

/** Aparece subindo quando entra na tela. */
function Surge({ children, className, atraso = 0 }: { children: ReactNode; className?: string; atraso?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisto(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={cn('surge', visto && 'surge-visto', className)} style={{ transitionDelay: `${atraso}ms` }}>
      {children}
    </div>
  )
}

function Rotulo({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-xs font-bold uppercase tracking-[0.14em] text-primary-fg', className)}>{children}</p>
}

function Titulo({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn('display mt-3 text-[clamp(2rem,4.2vw,3.2rem)]', className)}>{children}</h2>
}

function ChamadaTeste({ size = 'lg', className, children }: { size?: 'md' | 'lg'; className?: string; children?: ReactNode }) {
  return CADASTRO_ABERTO ? (
    <ButtonLink to="/criar-conta" size={size} className={className}>
      {children ?? `Testar ${DIAS_TESTE} dias grátis`}
    </ButtonLink>
  ) : (
    <a href={contatoLink('Olá! Quero usar o RéguaPro na minha barbearia.')} target="_blank" rel="noreferrer" className={buttonClass('primary', size, className)}>
      Quero usar na minha barbearia
    </a>
  )
}

function Garantias({ className }: { className?: string }) {
  return (
    <p className={cn('flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-faint', className)}>
      <span>{DIAS_TESTE} dias grátis</span>
      <span aria-hidden>·</span>
      <span>Sem cartão</span>
      <span aria-hidden>·</span>
      <span>Sem fidelidade</span>
    </p>
  )
}

/* ------------------------------------------------------------------ */
/* Topo                                                                */
/* ------------------------------------------------------------------ */

const MENU = [
  { href: '#dia', label: 'Um dia' },
  { href: '#como', label: 'Como funciona' },
  { href: '#precos', label: 'Preços' },
  { href: '#duvidas', label: 'Dúvidas' },
]

function Topo() {
  const { user, shop } = useAuth()
  return (
    <div className="sticky top-3 z-40 px-3 sm:px-5">
      <header className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full border border-line bg-bg/75 pl-5 pr-2 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.8)] backdrop-blur-md">
        <Link to="/" aria-label="RéguaPro, início">
          <Logo />
        </Link>
        <nav aria-label="Seções" className="hidden items-center gap-1 md:flex">
          {MENU.map((m) => (
            <a key={m.href} href={m.href} className="rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink">
              {m.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          {user && shop ? (
            <ButtonLink to="/painel" size="sm" variant="secondary" className="rounded-full">
              Abrir painel
            </ButtonLink>
          ) : (
            <>
              <Link to="/entrar" className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted hover:text-ink">
                Entrar
              </Link>
              {CADASTRO_ABERTO && (
                <ButtonLink to="/criar-conta" size="sm" className="rounded-full">
                  Testar grátis
                </ButtonLink>
              )}
            </>
          )}
        </div>
      </header>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Abertura                                                            */
/* ------------------------------------------------------------------ */

function Abertura() {
  return (
    <section className="relative isolate overflow-hidden pt-14 sm:pt-20">
      {/* Brilho vermelho e azul, as cores do poste */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-12rem] h-[34rem] w-[60rem] -translate-x-[70%] rounded-full bg-primary/25 blur-[120px]" />
        <div className="absolute left-1/2 top-[-6rem] h-[30rem] w-[50rem] -translate-x-[15%] rounded-full bg-info/20 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
        <Surge>
          <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/70 px-3 py-1 text-sm text-muted">
            <Mark className="size-4" /> Feito para barbearia
          </span>
        </Surge>
        <Surge atraso={80}>
          <h1 className="display mx-auto mt-6 max-w-[16ch] text-[clamp(2.7rem,7vw,5.2rem)]">
            Agenda, fila e caixa da sua <span className="text-primary-fg">barbearia</span>.
          </h1>
        </Surge>
        <Surge atraso={160}>
          <p className="mx-auto mt-6 max-w-[36rem] text-lg text-muted">
            O cliente marca horário ou entra na fila pelo celular. Você chama, atende e vê quanto entrou no dia.
          </p>
        </Surge>
        <Surge atraso={240}>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <ChamadaTeste />
            <a href="#dia" className={buttonClass('secondary', 'lg', 'gap-2')}>
              Ver como funciona <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
          {CADASTRO_ABERTO && <Garantias className="mt-5" />}
        </Surge>
      </div>

      {/* Três celulares: o cliente na fila, o painel e o aviso de "é a sua vez" */}
      <Surge atraso={320} className="relative mx-auto mt-16 flex max-w-4xl items-start justify-center px-5 sm:mt-20">
        <Celular
          src={tela('fila-cliente')}
          alt="Tela do cliente na fila: você é o 4º, 3 na sua frente"
          className="relative z-0 mt-16 w-[34%] max-w-[15rem] -rotate-[7deg] max-sm:hidden"
          prioridade
        />
        <Celular
          src={tela('hoje')}
          alt="Painel do RéguaPro no celular: faturamento do mês, atendimentos e ticket médio"
          className="relative z-10 w-[62%] max-w-[17rem] sm:-mx-[4%] sm:w-[38%]"
          prioridade
        />
        <Celular
          src={tela('sua-vez')}
          alt="Celular do cliente com a tela vermelha: É a sua vez!"
          className="relative z-0 -ml-[14%] mt-16 w-[48%] max-w-[15rem] rotate-[7deg] sm:ml-0 sm:w-[34%]"
          prioridade
        />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-40 bg-gradient-to-t from-bg to-transparent" />
      </Surge>
    </section>
  )
}

const FAIXA = ['Fila por QR code', 'Agendamento online', 'Aviso no WhatsApp', 'Caixa do dia', 'Histórico de clientes', 'Faturamento do mês', 'Sem app para baixar', 'Funciona no celular e no computador']

function Faixa() {
  const itens = [...FAIXA, ...FAIXA]
  return (
    <div className="relative overflow-hidden border-y border-line py-4 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <ul className="faixa flex w-max" aria-label="O que o RéguaPro faz">
        {itens.map((t, i) => (
          <li key={i} aria-hidden={i >= FAIXA.length} className="flex items-center gap-10 whitespace-nowrap pr-10 text-sm font-medium text-muted">
            {t}
            <span className="size-1.5 rounded-full bg-primary" />
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* A frase que acende com a rolagem                                    */
/* ------------------------------------------------------------------ */

const FRASE = 'Cliente não gosta de esperar sem saber. Barbeiro não gosta de perder horário. O RéguaPro resolve os dois.'

function Frase() {
  const palavras = FRASE.split(' ')
  const ref = useRef<HTMLParagraphElement>(null)
  const [acesas, setAcesas] = useState(0)
  useEffect(() => {
    let raf = 0
    const medir = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)))
      setAcesas(Math.round(p * palavras.length))
    }
    const aoRolar = () => {
      if (!raf) raf = requestAnimationFrame(medir)
    }
    medir()
    window.addEventListener('scroll', aoRolar, { passive: true })
    window.addEventListener('resize', aoRolar)
    return () => {
      window.removeEventListener('scroll', aoRolar)
      window.removeEventListener('resize', aoRolar)
      cancelAnimationFrame(raf)
    }
  }, [palavras.length])
  return (
    <section className="mx-auto max-w-5xl px-5 py-24 text-center sm:px-8 lg:py-36">
      <Rotulo>Por que existe</Rotulo>
      <p ref={ref} className="display mt-6 text-[clamp(1.9rem,4.6vw,3.6rem)] leading-[1.12]" aria-label={FRASE}>
        {palavras.map((p, i) => (
          <span
            key={i}
            aria-hidden
            className={cn('transition-colors duration-300', i < acesas ? (i >= palavras.length - 5 ? 'text-primary-fg' : 'text-ink') : 'text-line-strong')}
          >
            {p}{' '}
          </span>
        ))}
      </p>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* O problema                                                          */
/* ------------------------------------------------------------------ */

const PROBLEMAS = [
  { rotulo: 'Espera', t: '"Quantos faltam na minha frente?"', d: 'Cliente perguntando a cada cinco minutos, ou indo embora porque não sabe quanto vai demorar.' },
  { rotulo: 'Agenda', t: 'Horário marcado no WhatsApp', d: 'Mensagem até meia-noite pedindo horário, e você parando o corte para responder.' },
  { rotulo: 'Caixa', t: 'Faturamento no caderno', d: 'No fim do mês ninguém sabe ao certo quanto entrou nem qual serviço vende mais.' },
  { rotulo: 'Clientes', t: 'Cliente que sumiu', d: 'Sem histórico, não dá para saber quem parou de vir nem quem é o cliente mais fiel.' },
]

function Problemas() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:py-32">
        <Surge>
          <Rotulo>O problema</Rotulo>
          <Titulo>Quatro coisas que todo barbeiro conhece.</Titulo>
          <p className="mt-4 max-w-[26rem] text-lg text-muted">Não é falta de cliente. É falta de um jeito simples de organizar o dia.</p>
        </Surge>
        <div className="grid gap-3 sm:grid-cols-2">
          {PROBLEMAS.map((p, i) => (
            <Surge key={p.rotulo} atraso={i * 70} className="rounded-lg border border-line bg-surface p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-faint">{p.rotulo}</p>
              <h3 className="mt-3 text-lg font-bold">{p.t}</h3>
              <p className="mt-2 text-muted">{p.d}</p>
            </Surge>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Um dia na barbearia: o celular fica parado e troca de tela          */
/* ------------------------------------------------------------------ */

const DIA = [
  {
    hora: '08:50',
    t: 'Abre a fila',
    d: 'Um toque no painel e a fila já recebe clientes, pelo QR code do balcão ou pelo link. Quem chega sem celular, você põe na fila pelo nome.',
    img: 'fila-painel',
    alt: 'Painel da fila: quem foi chamado e quem está aguardando',
  },
  { hora: '09:10', t: 'O cliente não precisa ficar esperando', d: 'Ele entra pelo QR code ou pelo link, sem baixar aplicativo. Pode sair para resolver as coisas e acompanha pelo celular quantos faltam.', img: 'fila-cliente', alt: 'Tela do cliente na fila: você é o 4º, 3 na sua frente' },
  { hora: '11:30', t: 'Você chama o próximo', d: 'O celular dele vibra e a tela fica vermelha. Quer garantir? Avise no WhatsApp com um toque.', img: 'sua-vez', alt: 'Celular do cliente com a tela vermelha: É a sua vez!' },
  {
    hora: '15:00',
    t: 'Horário marcado pelo link',
    d: 'O cliente escolhe o dia e um horário livre no link da bio. Se o horário está livre, já fica confirmado.',
    img: 'agendar',
    alt: 'Página de agendamento: escolha do dia e do horário',
    plano: 'Platinum',
  },
  { hora: '20:00', t: 'Fecha o dia', d: 'Quanto entrou, quantos atendimentos e o ticket médio. Sem somar nada no caderno.', img: 'hoje', alt: 'Painel com o faturamento, os atendimentos e o ticket médio' },
  { hora: 'DOM', t: 'Vê quem sumiu', d: 'Clientes por última visita e por quem mais gasta. Chame no WhatsApp quem não aparece faz tempo.', img: 'clientes', alt: 'Lista de clientes com visitas e total gasto' },
]

function UmDia() {
  const [ativo, setAtivo] = useState(0)
  const refs = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setAtivo(Number((e.target as HTMLElement).dataset.i))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section id="dia" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 pt-24 sm:px-8 lg:pt-32">
        <Surge>
          <Rotulo>Um dia com o RéguaPro</Rotulo>
          <Titulo className="max-w-[18ch]">Do primeiro corte ao fechamento do caixa.</Titulo>
        </Surge>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-5 pb-24 pt-12 sm:px-8 lg:grid-cols-2 lg:pb-32">
        {/* Celular parado (só no computador) */}
        <div className="hidden lg:block">
          <div className="sticky top-[calc(50vh-17rem)] mx-auto w-[16.5rem]">
            <div className="relative rounded-[2.2rem] bg-[#26262b] p-[6px] shadow-[0_40px_80px_-28px_rgb(0_0_0/0.95)] ring-1 ring-white/10">
              <div className="relative aspect-[390/844] overflow-hidden rounded-[1.8rem] bg-bg">
                {DIA.map((p, i) => (
                  <img
                    key={p.img}
                    src={tela(p.img)}
                    alt={i === ativo ? p.alt : ''}
                    aria-hidden={i !== ativo}
                    loading="lazy"
                    decoding="async"
                    className={cn('absolute inset-0 size-full object-cover object-top transition-opacity duration-500', i === ativo ? 'opacity-100' : 'opacity-0')}
                  />
                ))}
              </div>
            </div>
            <div aria-hidden className="absolute -inset-10 -z-10 rounded-full bg-primary/10 blur-3xl" />
          </div>
        </div>

        <ol className="relative border-l border-line pl-8 sm:pl-10">
          {DIA.map((p, i) => (
            <li
              key={p.hora}
              data-i={i}
              ref={(el) => {
                refs.current[i] = el
              }}
              className="relative py-8 lg:flex lg:min-h-[62vh] lg:flex-col lg:justify-center lg:py-0"
            >
              <span
                aria-hidden
                className={cn(
                  'absolute -left-8 top-[2.6rem] size-3 -translate-x-1/2 rounded-full border-2 transition-colors sm:-left-10 lg:top-1/2 lg:-mt-1.5',
                  i === ativo ? 'border-primary bg-primary' : 'border-line-strong bg-bg',
                )}
              />
              <p className={cn('num text-sm font-semibold transition-colors', i === ativo ? 'text-primary-fg' : 'text-faint')}>{p.hora}</p>
              <h3 className={cn('display mt-2 text-[clamp(1.5rem,2.6vw,2.1rem)] transition-colors', i === ativo ? 'text-ink' : 'lg:text-faint')}>{p.t}</h3>
              <p className="mt-3 max-w-[26rem] text-lg text-muted">{p.d}</p>
              {p.plano && <p className="mt-3 text-sm text-faint">No plano {p.plano}.</p>}
              <Celular src={tela(p.img)} alt={p.alt} className="mt-8 w-[min(15rem,70%)] lg:hidden" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* No computador                                                       */
/* ------------------------------------------------------------------ */

function Computador() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <Surge className="text-center">
          <Rotulo>No computador</Rotulo>
          <Titulo>O mês inteiro numa tela só.</Titulo>
          <p className="mx-auto mt-4 max-w-[34rem] text-lg text-muted">Faturamento, ticket médio, a fila e os próximos horários. Abre no navegador, sem instalar nada.</p>
        </Surge>
        <Surge atraso={120} className="relative mt-14">
          <div aria-hidden className="absolute inset-x-[10%] -top-10 bottom-10 -z-10 rounded-full bg-info/15 blur-[100px]" />
          <div className="overflow-hidden rounded-lg border border-line-strong bg-surface shadow-[0_40px_90px_-30px_rgb(0_0_0/0.95)]">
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
        </Surge>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Como funciona                                                       */
/* ------------------------------------------------------------------ */

const PASSOS = [
  { t: 'Crie a conta', d: 'Nome da barbearia, e-mail e senha. Sem cartão.' },
  { t: 'Ajuste serviços e preços', d: 'Já vem com corte, barba, corte e barba e pezinho. É só mudar os valores.' },
  { t: 'Imprima o QR code', d: 'O cartaz da fila sai pronto. Deixe no balcão e ponha o link na bio do Instagram.' },
  { t: 'Atenda', d: 'Fila, agenda, clientes e caixa no mesmo painel, no celular ou no computador.' },
]

function ComoFunciona() {
  return (
    <section id="como" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:py-32">
        <div>
          <Surge>
            <Rotulo>Como funciona</Rotulo>
            <Titulo className="max-w-[16ch]">Quatro passos. O primeiro leva um minuto.</Titulo>
          </Surge>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2">
            {PASSOS.map((p, i) => (
              <li key={p.t}>
                <Surge atraso={i * 70} className="h-full rounded-lg border border-line bg-surface p-6">
                  <span className="num grid size-8 place-items-center rounded-full border border-primary/60 text-sm font-bold text-primary-fg">{i + 1}</span>
                  <h3 className="mt-4 text-lg font-bold">{p.t}</h3>
                  <p className="mt-1.5 text-muted">{p.d}</p>
                </Surge>
              </li>
            ))}
          </ol>
        </div>
        {/* O cartaz da fila, como uma folha impressa */}
        <Surge atraso={150} className="mx-auto w-[min(19rem,80%)]">
          <figure>
            <div className="rotate-[3deg] rounded-md bg-white p-3 shadow-[0_50px_90px_-30px_rgb(0_0_0/0.95)]">
              <img
                src={tela('cartaz')}
                alt="Cartaz da fila para imprimir: Entre na fila pelo celular, com o QR code"
                width={780}
                height={1760}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </div>
            <figcaption className="mt-8 text-center text-sm text-faint">O cartaz que o RéguaPro gera para o seu balcão.</figcaption>
          </figure>
        </Surge>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Preços                                                              */
/* ------------------------------------------------------------------ */

function Precos() {
  return (
    <section id="precos" className="relative isolate scroll-mt-20 border-t border-line">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <Surge className="text-center">
          <Rotulo>Preços</Rotulo>
          <Titulo>
            {DIAS_TESTE} dias grátis. Depois, a partir de <span className="whitespace-nowrap">{money(PLANOS[0].preco)}</span>.
          </Titulo>
          <p className="mx-auto mt-4 max-w-[32rem] text-lg text-muted">Sem cartão para testar e sem fidelidade para assinar. Pix, boleto ou cartão, todo mês.</p>
        </Surge>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {PLANOS.map((p, i) => {
            const destaque = p.id === 'platinum'
            return (
              <Surge
                key={p.id}
                atraso={i * 80}
                className={cn(
                  'relative flex flex-col rounded-lg border bg-surface p-6 sm:p-8',
                  destaque ? 'border-primary/70 shadow-[0_30px_80px_-30px_rgb(217_43_52/0.45)]' : 'border-line',
                )}
              >
                {destaque && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-white">Recomendado</span>}
                <h3 className="font-bold">{p.nome}</h3>
                <p className="mt-1 text-sm text-muted">{p.resumo}</p>
                <p className="mt-6">
                  <span className="num display text-[2.6rem]">{money(p.preco)}</span>
                  <span className="text-muted"> /mês</span>
                </p>
                <p className="text-sm text-faint">depois dos {DIAS_TESTE} dias grátis</p>
                <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
                  {p.inclui.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary-fg" aria-hidden />
                      {item}
                    </li>
                  ))}
                  {p.emBreve?.map((item) => (
                    <li key={item} className="flex gap-2.5 text-faint">
                      <Check className="mt-0.5 size-4 shrink-0 opacity-40" aria-hidden />
                      <span>
                        {item} <span className="ml-1 rounded-full border border-line-strong px-1.5 py-px text-[0.7rem]">em breve</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {CADASTRO_ABERTO ? (
                  <ButtonLink to={`/criar-conta?plano=${p.id}`} variant={destaque ? 'primary' : 'secondary'} className="mt-8">
                    Testar o {p.nome} grátis
                  </ButtonLink>
                ) : (
                  <a
                    href={contatoLink(`Olá! Quero usar o RéguaPro no plano ${p.nome}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass(destaque ? 'primary' : 'secondary', 'md', 'mt-8')}
                  >
                    Quero o {p.nome}
                  </a>
                )}
              </Surge>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Dúvidas                                                             */
/* ------------------------------------------------------------------ */

const DUVIDAS = [
  { q: 'Preciso de cartão para testar?', a: `Não. Você cria a conta e usa ${DIAS_TESTE} dias sem pagar nada nem cadastrar cartão.` },
  { q: `E depois dos ${DIAS_TESTE} dias?`, a: 'Se assinar, tudo continua igual. Se não, o painel fica só para consulta e nada é apagado. Dá para assinar a qualquer momento.' },
  { q: 'Como eu pago?', a: 'Pix, boleto ou cartão, todo mês. Sem fidelidade: cancela quando quiser.' },
  { q: 'O cliente precisa baixar aplicativo?', a: 'Não. Ele abre o link ou o QR code no navegador do celular. Sem senha e sem cadastro.' },
  { q: 'O cliente precisa ficar na barbearia esperando?', a: 'Não. Depois de entrar na fila, ele pode sair, resolver as coisas e acompanhar pelo celular quantos faltam. Quando chegar a vez, o celular avisa.' },
  { q: 'Preciso confirmar cada horário marcado?', a: 'Não. Se o horário está livre, ele já entra confirmado na sua agenda. Se precisar, você cancela pelo painel.' },
  { q: 'Como o cliente sabe que chegou a vez dele?', a: 'Quando você chama, o celular dele vibra, toca um bipe e a tela fica vermelha. Se quiser, avise também pelo WhatsApp com um toque.' },
  { q: 'Tenho mais de um barbeiro. Serve para mim?', a: 'Serve para a barbearia toda hoje. Agenda por barbeiro e comissões estão chegando no plano Empresarial.' },
  { q: 'Posso trocar de plano?', a: 'Quando quiser, nas configurações. Nenhum atendimento ou cliente é apagado.' },
]

function Duvidas() {
  return (
    <section id="duvidas" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-3xl px-5 py-24 sm:px-8 lg:py-32">
        <Surge className="text-center">
          <Rotulo>Dúvidas</Rotulo>
          <Titulo>Perguntas frequentes</Titulo>
        </Surge>
        <div className="mt-12 border-t border-line">
          {DUVIDAS.map((d) => (
            <details key={d.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
                {d.q}
                <Plus className="size-4 shrink-0 text-muted transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="-mt-1 pb-5 pr-8 text-muted">{d.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-muted">
          Ficou outra dúvida?{' '}
          <a href={SUPORTE} target="_blank" rel="noreferrer" className="font-semibold text-ink underline underline-offset-2">
            Fale com a gente no WhatsApp
          </a>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Final e rodapé                                                      */
/* ------------------------------------------------------------------ */

function Final() {
  return (
    <section className="relative isolate overflow-hidden border-t border-line">
      <span className="listras absolute inset-x-0 top-0 h-1" aria-hidden />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute bottom-[-14rem] left-1/2 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
      </div>
      <Surge className="mx-auto max-w-3xl px-5 py-28 text-center sm:px-8 lg:py-36">
        <h2 className="display text-[clamp(2.3rem,5.5vw,4rem)]">
          Teste na sua barbearia <span className="text-primary-fg">esta semana</span>.
        </h2>
        <p className="mx-auto mt-5 max-w-[30rem] text-lg text-muted">Em um minuto o painel está aberto. Amanhã cedo o QR code já está no balcão.</p>
        <ChamadaTeste className="mt-9" />
        {CADASTRO_ABERTO && <Garantias className="mt-5" />}
      </Surge>
    </section>
  )
}

function Rodape() {
  const col = 'flex flex-col gap-2.5 text-sm text-muted'
  const link = 'hover:text-ink'
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-x-6 gap-y-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-3 md:col-span-1">
          <Logo />
          <p className="mt-3 max-w-[16rem] text-sm text-faint">Agenda, fila e caixa da sua barbearia.</p>
        </div>
        <div className={col}>
          <p className="font-semibold text-ink">Produto</p>
          <a href="#dia" className={link}>
            Um dia
          </a>
          <a href="#como" className={link}>
            Como funciona
          </a>
          <a href="#precos" className={link}>
            Preços
          </a>
          <a href="#duvidas" className={link}>
            Dúvidas
          </a>
        </div>
        <div className={col}>
          <p className="font-semibold text-ink">Conta</p>
          <Link to="/entrar" className={link}>
            Entrar
          </Link>
          {CADASTRO_ABERTO && (
            <Link to="/criar-conta" className={link}>
              Criar conta
            </Link>
          )}
          <Link to="/agendar" className={link}>
            Marcar horário
          </Link>
        </div>
        <div className={col}>
          <p className="font-semibold text-ink">Suporte</p>
          <a href={SUPORTE} target="_blank" rel="noreferrer" className={link}>
            WhatsApp
          </a>
          <Link to="/termos" className={link}>
            Termos de uso
          </Link>
          <Link to="/privacidade" className={link}>
            Privacidade
          </Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-line px-5 py-6 text-xs text-faint sm:px-8">
        <span>© {new Date().getFullYear()} RéguaPro</span>
        <span>
          Feito pela{' '}
          <a href="https://www.efforedevelopment.com.br" target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
            Effore Development
          </a>
        </span>
      </div>
    </footer>
  )
}

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <Topo />
      <main>
        <Abertura />
        <Faixa />
        <Frase />
        <Problemas />
        <UmDia />
        <Computador />
        <ComoFunciona />
        <Precos />
        <Duvidas />
        <Final />
      </main>
      <Rodape />
    </div>
  )
}
