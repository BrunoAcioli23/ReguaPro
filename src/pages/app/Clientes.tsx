import { useMemo, useState, type FormEvent } from 'react'
import { MessageCircle, Pencil, Search, Trash2, UserPlus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Dialog, Empty, Field, IconButton, Input, PageHeader, Panel, Segmented, Spinner } from '@/components/ui'
import { atualizarCliente, criarCliente, excluirCliente } from '@/data/clientes'
import { useShop } from '@/hooks/auth'
import { useClientes } from '@/hooks/useCatalogo'
import { money, normalize, phoneMask, plural, whatsappLink } from '@/lib/format'
import { fmtData } from '@/lib/time'
import type { Cliente } from '@/lib/types'

type Ordem = 'nome' | 'recentes' | 'gasto'

export default function Clientes() {
  const shop = useShop()
  const { data: clientes, loading } = useClientes(shop.id)
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<Ordem>('nome')
  const [form, setForm] = useState<{ open: boolean; cliente?: Cliente }>({ open: false })
  const [excluindo, setExcluindo] = useState<Cliente | null>(null)

  const lista = useMemo(() => {
    const q = normalize(busca)
    const f = clientes.filter((c) => !q || c.nomeBusca.includes(q) || c.telefone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'))
    if (ordem === 'recentes') f.sort((a, b) => (b.ultimaVisita?.toMillis() ?? 0) - (a.ultimaVisita?.toMillis() ?? 0))
    if (ordem === 'gasto') f.sort((a, b) => b.totalGasto - a.totalGasto)
    return f
  }, [clientes, busca, ordem])

  async function excluir() {
    if (!excluindo) return
    try {
      await excluirCliente(shop.id, excluindo.id)
      toast.success(`${excluindo.nome} saiu da lista`)
      setExcluindo(null)
    } catch {
      toast.error('Não foi possível excluir. Tente de novo.')
    }
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description={loading ? undefined : plural(clientes.length, 'cliente', 'clientes')}
        actions={
          <Button variant="secondary" onClick={() => setForm({ open: true })}>
            <UserPlus className="size-4" /> Adicionar cliente
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <Input aria-label="Buscar por nome ou telefone" placeholder="Nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-9" />
        </div>
        <Segmented
          label="Ordenar"
          value={ordem}
          onChange={setOrdem}
          options={[
            { value: 'nome', label: 'A–Z' },
            { value: 'recentes', label: 'Última visita' },
            { value: 'gasto', label: 'Quem mais gasta' },
          ]}
        />
      </div>

      <Panel>
        {loading ? (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        ) : lista.length === 0 ? (
          <Empty icon={<Users />} title={busca ? 'Ninguém com esse nome' : 'Sua lista de clientes está vazia'}>
            {busca ? 'Confira a grafia ou busque pelo telefone.' : 'Quem você atende entra aqui sozinho ao registrar o atendimento.'}
          </Empty>
        ) : (
          <ul className="divide-y divide-line">
            {lista.map((c) => (
              <li key={c.id} className="group flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-medium">{c.nome}</p>
                  <p className="num text-sm text-muted">{c.telefone || 'Sem telefone'}</p>
                </div>
                <div className="flex gap-6 text-sm">
                  <div>
                    <p className="text-xs text-faint">Visitas</p>
                    <p className="num">{c.visitas}</p>
                  </div>
                  <div className="w-24">
                    <p className="text-xs text-faint">Total gasto</p>
                    <p className="num">{money(c.totalGasto)}</p>
                  </div>
                  <div className="w-24 max-sm:hidden">
                    <p className="text-xs text-faint">Última visita</p>
                    <p className="num">{c.ultimaVisita ? fmtData(c.ultimaVisita.toDate()) : '—'}</p>
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {c.telefone && (
                    <a
                      href={whatsappLink(c.telefone)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`WhatsApp de ${c.nome}`}
                      title="WhatsApp"
                      className="inline-flex size-9 items-center justify-center rounded-sm text-muted hover:bg-raised hover:text-ink"
                    >
                      <MessageCircle className="size-4" />
                    </a>
                  )}
                  <IconButton label={`Editar ${c.nome}`} onClick={() => setForm({ open: true, cliente: c })}>
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton label={`Excluir ${c.nome}`} onClick={() => setExcluindo(c)} className="hover:text-danger">
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ClienteDialog uid={shop.id} {...form} onClose={() => setForm({ open: false })} />

      <Dialog
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        title={`Excluir ${excluindo?.nome ?? ''}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setExcluindo(null)}>
              Manter
            </Button>
            <Button variant="danger" onClick={excluir}>
              Excluir cliente
            </Button>
          </>
        }
      >
        <p className="text-muted">Os atendimentos dele continuam no faturamento. Só o cadastro e o histórico de visitas somem.</p>
      </Dialog>
    </>
  )
}

function ClienteDialog({ uid, open, cliente, onClose }: { uid: string; open: boolean; cliente?: Cliente; onClose: () => void }) {
  const [nome, setNome] = useState('')
  const [tel, setTel] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [abertoPara, setAbertoPara] = useState<string | null>(null)

  const chave = open ? (cliente?.id ?? 'novo') : null
  if (chave !== abertoPara) {
    setAbertoPara(chave)
    setNome(cliente?.nome ?? '')
    setTel(cliente?.telefone ?? '')
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (nome.trim().length < 2) return
    setSalvando(true)
    try {
      if (cliente) await atualizarCliente(uid, cliente.id, nome, tel)
      else await criarCliente(uid, nome, tel)
      toast.success(cliente ? 'Cliente atualizado' : 'Cliente adicionado')
      onClose()
    } catch {
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={cliente ? 'Editar cliente' : 'Adicionar cliente'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-cliente" loading={salvando}>
            {cliente ? 'Salvar' : 'Adicionar'}
          </Button>
        </>
      }
    >
      <form id="form-cliente" onSubmit={salvar} className="flex flex-col gap-4">
        <Field label="Nome">{(id) => <Input id={id} required minLength={2} value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />}</Field>
        <Field label="Telefone" hint="Opcional. Usado para chamar no WhatsApp.">
          {(id) => <Input id={id} inputMode="tel" value={tel} onChange={(e) => setTel(phoneMask(e.target.value))} placeholder="(11) 90000-0000" />}
        </Field>
      </form>
    </Dialog>
  )
}
