import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check, ExternalLink, ImageUp } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Button, ButtonLink, buttonClass, Field, Input, PageHeader, Select } from '@/components/ui'
import { atualizarEstabelecimento, enviarLogo } from '@/data/estabelecimento'
import { useAssinatura, useAuth, useShop } from '@/hooks/auth'
import { cn } from '@/lib/cn'
import { money, phoneMask, plural } from '@/lib/format'
import { planoNome, PLANOS, temAgenda } from '@/lib/plans'
import { DIAS, DIAS_LONGOS, toMin } from '@/lib/time'
import type { DiaSemana, HorarioDia } from '@/lib/types'

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[16rem_1fr] lg:gap-10">
      <div>
        <h2 className="font-semibold">{titulo}</h2>
        {descricao && <p className="mt-1 text-sm text-muted">{descricao}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export default function Configuracoes() {
  return (
    <>
      <PageHeader title="Configurações" />
      <Perfil />
      <Agendamento />
      <Plano />
      <Conta />
    </>
  )
}

function Perfil() {
  const shop = useShop()
  const [f, setF] = useState({ nome: shop.nome, proprietario: shop.proprietario, telefone: shop.telefone, endereco: shop.endereco, cidade: shop.cidade })
  const [salvando, setSalvando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((s) => ({ ...s, [k]: k === 'telefone' ? phoneMask(e.target.value) : e.target.value }))

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    try {
      await atualizarEstabelecimento(shop.id, { ...f, nome: f.nome.trim(), cidade: f.cidade.trim() })
      toast.success('Dados da barbearia salvos')
    } catch {
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  async function trocarLogo(file?: File) {
    if (!file) return
    setEnviando(true)
    try {
      await enviarLogo(shop.id, file)
      toast.success('Logo atualizado')
    } catch (e) {
      toast.error(e instanceof Error && e.message.includes('.') ? e.message : 'Não foi possível enviar a imagem.')
    } finally {
      setEnviando(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <Secao titulo="Barbearia" descricao="Aparece na sua página de agendamento.">
      <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 sm:col-span-2">
          <Avatar nome={shop.nome} src={shop.logoUrl} className="size-16 text-lg" />
          <div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="logo" onChange={(e) => trocarLogo(e.target.files?.[0])} />
            <Button variant="secondary" size="sm" loading={enviando} onClick={() => fileRef.current?.click()}>
              <ImageUp className="size-4" /> {shop.logoUrl ? 'Trocar logo' : 'Enviar logo'}
            </Button>
            <p className="mt-1 text-xs text-faint">JPG ou PNG, de preferência quadrado.</p>
          </div>
        </div>
        <Field label="Nome da barbearia">{(id) => <Input id={id} required value={f.nome} onChange={set('nome')} />}</Field>
        <Field label="Seu nome">{(id) => <Input id={id} value={f.proprietario} onChange={set('proprietario')} />}</Field>
        <Field label="WhatsApp" hint="Clientes usam para falar com você.">
          {(id) => <Input id={id} inputMode="tel" value={f.telefone} onChange={set('telefone')} placeholder="(11) 90000-0000" />}
        </Field>
        <Field label="Cidade" hint="Ajuda o cliente a achar você na busca.">
          {(id) => <Input id={id} value={f.cidade} onChange={set('cidade')} placeholder="São Paulo" />}
        </Field>
        <Field label="Endereço" className="sm:col-span-2">
          {(id) => <Input id={id} value={f.endereco} onChange={set('endereco')} placeholder="Rua, número, bairro" />}
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" loading={salvando}>
            Salvar dados
          </Button>
        </div>
      </form>
    </Secao>
  )
}

function Agendamento() {
  const shop = useShop()
  const [horarios, setHorarios] = useState(shop.horarios)
  const [intervalo, setIntervalo] = useState(shop.intervaloMin)
  const [salvando, setSalvando] = useState(false)
  const [alternando, setAlternando] = useState(false)
  const pode = temAgenda(shop.plano)
  const link = `${location.origin}/b/${shop.id}`

  const setDia = (d: DiaSemana, patch: Partial<HorarioDia>) => setHorarios((h) => ({ ...h, [d]: { ...h[d], ...patch } }))

  const erros = DIAS.map((d) => {
    const h = horarios[d]
    if (!h.aberto) return null
    if (toMin(h.fim) <= toMin(h.inicio)) return 'O fechamento precisa ser depois da abertura.'
    if (h.pausa && (toMin(h.pausaInicio) < toMin(h.inicio) || toMin(h.pausaFim) > toMin(h.fim) || toMin(h.pausaFim) <= toMin(h.pausaInicio)))
      return 'A pausa precisa ficar dentro do expediente.'
    return null
  })

  async function salvar() {
    if (erros.some(Boolean)) return toast.error('Corrija os horários marcados.')
    setSalvando(true)
    try {
      await atualizarEstabelecimento(shop.id, { horarios, intervaloMin: intervalo })
      toast.success('Horários salvos')
    } catch {
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  async function alternar() {
    if (!shop.agendamentoOnline && (!shop.telefone || !shop.cidade)) {
      return toast.error('Preencha WhatsApp e cidade da barbearia antes de ligar o agendamento.')
    }
    setAlternando(true)
    try {
      await atualizarEstabelecimento(shop.id, { agendamentoOnline: !shop.agendamentoOnline })
      toast.success(shop.agendamentoOnline ? 'Agendamento desligado' : 'Agendamento ligado. Sua página já está no ar.')
    } finally {
      setAlternando(false)
    }
  }

  return (
    <Secao
      titulo="Horários e agendamento"
      descricao={pode ? 'Quando você atende e de quanto em quanto tempo o cliente pode marcar.' : 'A página de agendamento faz parte do Platinum. Os horários já podem ser ajustados.'}
    >
      {pode && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface p-4">
          <div className="min-w-0">
            <p className="font-medium">{shop.agendamentoOnline ? 'Sua página de agendamento está no ar' : 'Página de agendamento desligada'}</p>
            {shop.agendamentoOnline ? (
              <a href={link} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate text-sm text-primary-fg hover:underline">
                {link.replace(/^https?:\/\//, '')} <ExternalLink className="size-3.5 shrink-0" />
              </a>
            ) : (
              <p className="text-sm text-muted">Ligue para clientes marcarem horário sozinhos.</p>
            )}
          </div>
          <Button variant={shop.agendamentoOnline ? 'secondary' : 'primary'} size="sm" loading={alternando} onClick={alternar}>
            {shop.agendamentoOnline ? 'Desligar' : 'Ligar agendamento'}
          </Button>
        </div>
      )}

      <Field label="Intervalo entre horários" className="mb-5 max-w-56" hint="Um serviço mais longo ocupa vários horários seguidos.">
        {(id) => (
          <Select id={id} value={intervalo} onChange={(e) => setIntervalo(Number(e.target.value))}>
            {[15, 20, 30, 40, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m} minutos
              </option>
            ))}
          </Select>
        )}
      </Field>

      <ul className="divide-y divide-line rounded-md border border-line">
        {DIAS.map((d) => {
          const h = horarios[d]
          return (
            <li key={d} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <label className="flex w-28 cursor-pointer items-center gap-2.5">
                  <input type="checkbox" checked={h.aberto} onChange={(e) => setDia(d, { aberto: e.target.checked })} className="size-4 accent-[#d92b34]" />
                  <span className={cn('font-medium', !h.aberto && 'text-faint')}>{DIAS_LONGOS[d]}</span>
                </label>
                {h.aberto ? (
                  <>
                    <span className="flex items-center gap-2 text-sm">
                      <Input type="time" aria-label={`${DIAS_LONGOS[d]}: abre`} value={h.inicio} onChange={(e) => setDia(d, { inicio: e.target.value })} className="h-9 w-[6.5rem]" />
                      <span className="text-faint">às</span>
                      <Input type="time" aria-label={`${DIAS_LONGOS[d]}: fecha`} value={h.fim} onChange={(e) => setDia(d, { fim: e.target.value })} className="h-9 w-[6.5rem]" />
                    </span>
                    <span className="flex items-center gap-2 text-sm">
                      <label className="flex cursor-pointer items-center gap-2 text-muted">
                        <input type="checkbox" checked={h.pausa} onChange={(e) => setDia(d, { pausa: e.target.checked })} className="size-4 accent-[#d92b34]" />
                        Pausa
                      </label>
                      {h.pausa && (
                        <>
                          <Input type="time" aria-label={`${DIAS_LONGOS[d]}: início da pausa`} value={h.pausaInicio} onChange={(e) => setDia(d, { pausaInicio: e.target.value })} className="h-9 w-[6.5rem]" />
                          <span className="text-faint">às</span>
                          <Input type="time" aria-label={`${DIAS_LONGOS[d]}: fim da pausa`} value={h.pausaFim} onChange={(e) => setDia(d, { pausaFim: e.target.value })} className="h-9 w-[6.5rem]" />
                        </>
                      )}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-faint">Fechado</span>
                )}
              </div>
              {erros[d] && <p className="mt-2 text-sm text-danger">{erros[d]}</p>}
            </li>
          )
        })}
      </ul>
      <Button className="mt-4" loading={salvando} onClick={salvar}>
        Salvar horários
      </Button>
    </Secao>
  )
}

function Plano() {
  const shop = useShop()
  const { assinatura, liberado, diasRestantes, legado } = useAssinatura()
  const vence = assinatura?.venceEm?.toDate()

  const cortesia = assinatura?.status === 'cortesia'
  const resumo = legado
    ? `Plano ${planoNome(shop.plano)}.`
    : cortesia
      ? `Plano ${planoNome(assinatura!.plano)}, cortesia do RéguaPro: sem cobrança.`
    : assinatura?.status === 'teste'
      ? liberado
        ? `Teste grátis do plano ${planoNome(assinatura.plano)}: ${plural(diasRestantes ?? 0, 'dia restante', 'dias restantes')}.`
        : 'Seu teste grátis acabou. O painel está só para consulta até você assinar.'
      : assinatura?.status === 'bloqueada'
        ? 'Conta bloqueada. Fale com a gente pelo WhatsApp.'
        : liberado
          ? `Plano ${planoNome(assinatura!.plano)}, pago até ${vence?.toLocaleDateString('pt-BR')}.`
          : 'Assinatura vencida. O painel está só para consulta até o pagamento.'

  return (
    <Secao titulo="Plano e pagamento" descricao="Pague por Pix, boleto ou cartão. A cobrança se repete todo mês.">
      <p className={cn('text-sm', liberado ? 'text-ink' : 'text-danger')}>{resumo}</p>
      {assinatura?.linkPagamento && assinatura.status !== 'ativa' && (
        <a href={assinatura.linkPagamento} target="_blank" rel="noreferrer" className={buttonClass('primary', 'md', 'mt-4')}>
          <ExternalLink className="size-4" /> Pagar cobrança em aberto
        </a>
      )}
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {PLANOS.map((p) => {
          const atual = p.id === (assinatura?.plano ?? shop.plano)
          return (
            <div key={p.id} className={cn('flex flex-col rounded-md border p-4', atual ? 'border-primary bg-primary-soft' : 'border-line')}>
              <p className="font-semibold">{p.nome}</p>
              <p className="num mt-1 text-xl font-bold">
                {money(p.preco)}
                <span className="text-sm font-normal text-muted"> /mês</span>
              </p>
              <p className="mt-2 flex-1 text-sm text-muted">{p.resumo}</p>
              {cortesia ? (
                atual && (
                  <p className="mt-4 inline-flex h-8 items-center gap-1.5 text-sm font-semibold text-primary-fg">
                    <Check className="size-4" /> Seu plano
                  </p>
                )
              ) : atual && assinatura?.status === 'ativa' ? (
                <p className="mt-4 inline-flex h-8 items-center gap-1.5 text-sm font-semibold text-primary-fg">
                  <Check className="size-4" /> Seu plano
                </p>
              ) : (
                <ButtonLink to={`/painel/assinar?plano=${p.id}`} variant={atual ? 'primary' : 'secondary'} size="sm" className="mt-4">
                  {assinatura?.status === 'ativa' ? `Mudar para ${p.nome}` : `Assinar ${p.nome}`}
                </ButtonLink>
              )}
            </div>
          )
        })}
      </div>
    </Secao>
  )
}

function Conta() {
  const { user } = useAuth()
  return (
    <Secao titulo="Conta">
      <p className="text-sm text-muted">
        Você entra com <span className="text-ink">{user?.email}</span>.
      </p>
    </Secao>
  )
}
