import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Check, ShieldCheck } from 'lucide-react'
import { Button, buttonClass, Field, Input, PageHeader, Panel } from '@/components/ui'
import { cpfCnpjMask, cpfCnpjValido, iniciarAssinatura } from '@/data/pagamentos'
import { useAssinatura, useShop } from '@/hooks/auth'
import { API_URL, contatoLink } from '@/lib/config'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import type { PlanoId } from '@/lib/types'

export default function Assinar() {
  const shop = useShop()
  const { assinatura } = useAssinatura()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const pedido = params.get('plano')
  const [plano, setPlano] = useState<PlanoId>(PLANOS.some((p) => p.id === pedido) ? (pedido as PlanoId) : (assinatura?.plano ?? shop.plano))
  const [nome, setNome] = useState(shop.proprietario)
  const [doc, setDoc] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const escolhido = PLANOS.find((p) => p.id === plano)!

  async function pagar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nome.trim().length < 3) return setErro('Escreva o nome completo ou a razão social.')
    if (!cpfCnpjValido(doc)) return setErro('CPF ou CNPJ inválido. Confira os números.')
    setEnviando(true)
    try {
      const r = await iniciarAssinatura({ plano, cpfCnpj: doc, nome: nome.trim() })
      if (r.url) {
        window.location.href = r.url
        return
      }
      toast.success(r.mensagem ?? 'Pedido registrado.')
      navigate('/painel/configuracoes')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível abrir o pagamento.')
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader title="Assinar o RéguaPro" description="Escolha o plano e pague por Pix, boleto ou cartão. A cobrança se repete todo mês." />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div role="radiogroup" aria-label="Plano" className="grid content-start gap-3 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {PLANOS.map((p) => {
            const on = p.id === plano
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPlano(p.id)}
                className={cn('flex flex-col rounded-md border p-4 text-left transition-colors', on ? 'border-primary bg-primary-soft' : 'border-line hover:border-line-strong')}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{p.nome}</span>
                  {on && <Check className="size-4 text-primary-fg" strokeWidth={3} />}
                </span>
                <span className="num mt-1 text-xl font-bold">
                  {money(p.preco)}
                  <span className="text-sm font-normal text-muted"> /mês</span>
                </span>
                <span className="mt-2 text-sm text-muted">{p.resumo}</span>
                <ul className="mt-3 space-y-1 text-sm">
                  {p.inclui.map((i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-muted" /> {i}
                    </li>
                  ))}
                  {p.emBreve?.map((i) => (
                    <li key={i} className="flex gap-2 text-faint">
                      <span className="mt-0.5 shrink-0 rounded-sm bg-raised px-1.5 text-[0.65rem] font-semibold uppercase">em breve</span> {i}
                    </li>
                  ))}
                </ul>
              </button>
            )
          })}
        </div>

        <Panel className="h-fit p-5">
          {API_URL ? (
            <form onSubmit={pagar} className="flex flex-col gap-4">
              <p className="font-semibold">
                Plano {escolhido.nome} · <span className="num">{money(escolhido.preco)}</span>/mês
              </p>
              <Field label="Nome completo ou razão social">{(id) => <Input id={id} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />}</Field>
              <Field label="CPF ou CNPJ" hint="Obrigatório para emitir a cobrança.">
                {(id) => <Input id={id} inputMode="numeric" value={doc} onChange={(e) => setDoc(cpfCnpjMask(e.target.value))} placeholder="000.000.000-00" />}
              </Field>
              {erro && (
                <p role="alert" className="text-sm text-danger">
                  {erro}
                </p>
              )}
              <Button type="submit" size="lg" loading={enviando}>
                Ir para o pagamento
              </Button>
              <p className="flex gap-2 text-xs text-faint">
                <ShieldCheck className="size-4 shrink-0" aria-hidden /> O pagamento é feito no Asaas. O RéguaPro não vê nem guarda dados de cartão.
              </p>
            </form>
          ) : (
            <div>
              <p className="font-semibold">
                Plano {escolhido.nome} · <span className="num">{money(escolhido.preco)}</span>/mês
              </p>
              <p className="mt-2 text-sm text-muted">Chame a gente no WhatsApp e mandamos o link de pagamento.</p>
              <a
                href={contatoLink(`Olá! Quero assinar o plano ${escolhido.nome} do RéguaPro para a barbearia ${shop.nome}.`)}
                target="_blank"
                rel="noreferrer"
                className={buttonClass('primary', 'lg', 'mt-5 w-full')}
              >
                Assinar pelo WhatsApp
              </a>
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
