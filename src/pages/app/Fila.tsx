import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { renderSVG } from 'uqr'
import { Copy, Megaphone, MessageCircle, Printer, UserPlus, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonClass, Empty, Field, IconButton, Input, PageHeader, Panel, PanelHeader, Select, Spinner } from '@/components/ui'
import { atualizarEstabelecimento } from '@/data/estabelecimento'
import { adicionarNaFila, mudarStatusFila } from '@/data/fila'
import { useShop } from '@/hooks/auth'
import { useFilaCompleta, type PessoaNaFila } from '@/hooks/useFila'
import { useAtendimentoDialog } from '@/layouts/AppLayout'
import { cn } from '@/lib/cn'
import { plural, whatsappLink } from '@/lib/format'
import { duracaoAprox, haQuanto } from '@/lib/time'

export const linkDaFila = (id: string) => `${location.origin}/f/${id}`

export default function Fila() {
  const shop = useShop()
  const { registrar } = useAtendimentoDialog()
  const fila = useFilaCompleta(shop.id)
  const [alternando, setAlternando] = useState(false)
  const [nome, setNome] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const aberta = !!shop.filaAberta
  const tempo = shop.tempoMedioMin ?? 30
  const link = linkDaFila(shop.id)
  const qr = useMemo(() => renderSVG(link, { border: 1 }), [link])

  async function alternar() {
    setAlternando(true)
    try {
      await atualizarEstabelecimento(shop.id, { filaAberta: !aberta })
      toast.success(aberta ? 'Fila fechada. Quem já está nela continua.' : 'Fila aberta. Clientes já podem entrar.')
    } finally {
      setAlternando(false)
    }
  }

  async function status(p: PessoaNaFila, s: 'chamado' | 'saiu' | 'aguardando', msg: string) {
    try {
      await mudarStatusFila(shop.id, p.id, s)
      toast.success(msg)
    } catch {
      toast.error('Não foi possível atualizar. Tente de novo.')
    }
  }

  async function adicionar(e: FormEvent) {
    e.preventDefault()
    if (nome.trim().length < 2) return
    setAdicionando(true)
    try {
      await adicionarNaFila(shop.id, nome)
      toast.success(`${nome.trim().split(' ')[0]} entrou na fila`)
      setNome('')
    } catch {
      toast.error('Não foi possível adicionar. Tente de novo.')
    } finally {
      setAdicionando(false)
    }
  }

  const atender = (p: PessoaNaFila) => registrar({ clienteNome: p.nome, clienteTelefone: p.telefone, filaId: p.id })

  return (
    <>
      <PageHeader
        title="Fila"
        description={aberta ? 'Aberta. Clientes entram pelo link ou pelo QR code.' : 'Fechada. Ninguém novo consegue entrar.'}
        actions={
          <Button variant={aberta ? 'secondary' : 'primary'} loading={alternando} onClick={alternar}>
            {aberta ? 'Fechar fila' : 'Abrir fila'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Chamados: quem já está na cadeira ou indo para ela */}
          {fila.chamados.length > 0 && (
            <Panel className="border-primary/60">
              <PanelHeader title="Chamado agora" />
              <ul className="divide-y divide-line">
                {fila.chamados.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                    <div className="min-w-48 flex-1">
                      <p className="truncate text-lg font-bold">{p.nome}</p>
                      <p className="text-sm text-muted">Entrou {haQuanto(p.entrouEm?.toDate())}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {p.telefone && (
                        <a
                          href={whatsappLink(p.telefone, `Fala, ${p.nome.split(' ')[0]}! É a sua vez aqui na ${shop.nome}. Pode vir para a cadeira.`)}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonClass('secondary', 'sm')}
                        >
                          <MessageCircle className="size-4" /> Avisar no WhatsApp
                        </a>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => status(p, 'saiu', `${p.nome.split(' ')[0]} saiu da fila`)}>
                        Não veio
                      </Button>
                      <Button size="sm" onClick={() => atender(p)}>
                        Registrar atendimento
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel>
            <PanelHeader
              title={fila.aguardando.length ? `Aguardando (${fila.aguardando.length})` : 'Aguardando'}
              description={fila.aguardando.length ? `Espera estimada para quem entrar agora: ${duracaoAprox(fila.aguardando.length * tempo)}` : undefined}
            />
            <form onSubmit={adicionar} className="flex gap-2 border-b border-line px-5 py-3">
              <Input aria-label="Nome de quem chegou" placeholder="Nome de quem chegou" value={nome} onChange={(e) => setNome(e.target.value)} className="h-9" />
              <Button type="submit" variant="secondary" size="sm" className="h-9" loading={adicionando}>
                <UserPlus className="size-4" /> Pôr na fila
              </Button>
            </form>
            {fila.loading ? (
              <div className="grid place-items-center py-12">
                <Spinner />
              </div>
            ) : fila.aguardando.length === 0 ? (
              <Empty icon={<Users />} title="Ninguém aguardando">
                {aberta ? 'Quando alguém entrar pelo link ou QR code, aparece aqui na hora.' : 'Abra a fila para os clientes poderem entrar.'}
              </Empty>
            ) : (
              <ol className="divide-y divide-line">
                {fila.aguardando.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3 sm:gap-4">
                    <span className={cn('num grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold', i === 0 ? 'bg-primary text-white' : 'bg-raised text-muted')}>
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.nome}</span>
                      <span className="block truncate text-sm text-muted">Entrou {haQuanto(p.entrouEm?.toDate())}</span>
                    </span>
                    {p.telefone && (
                      <a
                        href={whatsappLink(p.telefone, `Oi, ${p.nome.split(' ')[0]}! Aqui é da ${shop.nome}. Sua vez está chegando.`)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`WhatsApp de ${p.nome}`}
                        title="WhatsApp"
                        className="inline-flex size-9 items-center justify-center rounded-sm text-muted hover:bg-raised hover:text-ink"
                      >
                        <MessageCircle className="size-4" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant={i === 0 ? 'primary' : 'secondary'}
                      onClick={() => status(p, 'chamado', `${p.nome.split(' ')[0]} foi chamado`)}
                    >
                      <Megaphone className="size-4" /> <span className={cn(i > 0 && 'max-sm:sr-only')}>Chamar</span>
                    </Button>
                    <IconButton label={`Tirar ${p.nome} da fila`} onClick={() => status(p, 'saiu', `${p.nome.split(' ')[0]} saiu da fila`)} className="hover:text-danger">
                      <X className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          {(fila.atendidos > 0 || fila.desistencias > 0) && (
            <p className="text-sm text-muted">
              Hoje pela fila: {plural(fila.atendidos, 'atendido', 'atendidos')}
              {fila.desistencias > 0 && `, ${plural(fila.desistencias, 'desistência', 'desistências')}`}.
            </p>
          )}
        </div>

        {/* Link, QR e ajustes */}
        <div className="flex flex-col gap-6">
          <Panel className="p-5">
            <p className="font-semibold">Link da fila</p>
            <p className="mt-1 text-sm text-muted">Deixe o QR code no balcão ou mande o link. Quem abrir vê a fila e entra com um toque.</p>
            <div className="mx-auto mt-4 w-44 overflow-hidden rounded-md bg-white p-1" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR code da fila" role="img" />
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copiado'))}>
                <Copy className="size-4" /> Copiar link
              </Button>
              <Link to="/painel/fila/cartaz" target="_blank" className="inline-flex h-8 items-center justify-center gap-2 rounded-sm border border-line-strong px-3 text-sm font-semibold hover:bg-raised">
                <Printer className="size-4" /> Imprimir cartaz
              </Link>
            </div>
          </Panel>

          <Panel className="p-5">
            <Field label="Tempo médio por cliente" hint="Usado para mostrar ao cliente quanto ele vai esperar.">
              {(id) => (
                <Select id={id} value={tempo} onChange={(e) => atualizarEstabelecimento(shop.id, { tempoMedioMin: Number(e.target.value) })}>
                  {[15, 20, 25, 30, 40, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} minutos
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </Panel>
        </div>
      </div>
    </>
  )
}
