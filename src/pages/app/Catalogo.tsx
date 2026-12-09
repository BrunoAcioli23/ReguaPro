import { useState, type FormEvent } from 'react'
import { Coffee, Pencil, Plus, Scissors, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Dialog, Empty, Field, IconButton, Input, PageHeader, Panel, PanelHeader, Select, Spinner } from '@/components/ui'
import { excluirProduto, excluirServico, salvarProduto, salvarServico } from '@/data/catalogo'
import { useShop } from '@/hooks/auth'
import { useProdutos, useServicos } from '@/hooks/useCatalogo'
import { money, parseMoney } from '@/lib/format'

type Tipo = 'servico' | 'produto'
interface Item {
  id: string
  nome: string
  preco: number
  duracaoMin?: number
}

const DURACOES = [15, 30, 45, 60, 75, 90, 120]
const fmtDur = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)}h${m % 60}` : `${m / 60}h`)

export default function Catalogo() {
  const shop = useShop()
  const servicos = useServicos(shop.id)
  const produtos = useProdutos(shop.id)
  const [form, setForm] = useState<{ tipo: Tipo; item?: Item } | null>(null)
  const [excluindo, setExcluindo] = useState<{ tipo: Tipo; item: Item } | null>(null)

  async function excluir() {
    if (!excluindo) return
    try {
      if (excluindo.tipo === 'servico') await excluirServico(shop.id, excluindo.item.id)
      else await excluirProduto(shop.id, excluindo.item.id)
      toast.success(`${excluindo.item.nome} excluído`)
      setExcluindo(null)
    } catch {
      toast.error('Não foi possível excluir. Tente de novo.')
    }
  }

  const lista = (tipo: Tipo, itens: Item[], loading: boolean) =>
    loading ? (
      <div className="grid place-items-center py-10">
        <Spinner />
      </div>
    ) : itens.length === 0 ? (
      <Empty icon={tipo === 'servico' ? <Scissors /> : <Coffee />} title={tipo === 'servico' ? 'Nenhum serviço' : 'Nenhum produto'}>
        {tipo === 'servico' ? 'Cadastre os serviços que você faz e quanto cobra.' : 'Bebidas, pomadas, o que você vende no balcão.'}
      </Empty>
    ) : (
      <ul className="divide-y divide-line">
        {itens.map((it) => (
          <li key={it.id} className="group flex items-center gap-4 px-5 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{it.nome}</span>
              {it.duracaoMin ? <span className="text-sm text-muted">{fmtDur(it.duracaoMin)}</span> : null}
            </span>
            <span className="num font-semibold">{money(it.preco)}</span>
            <span className="flex gap-0.5">
              <IconButton label={`Editar ${it.nome}`} onClick={() => setForm({ tipo, item: it })}>
                <Pencil className="size-4" />
              </IconButton>
              <IconButton label={`Excluir ${it.nome}`} onClick={() => setExcluindo({ tipo, item: it })} className="hover:text-danger">
                <Trash2 className="size-4" />
              </IconButton>
            </span>
          </li>
        ))}
      </ul>
    )

  return (
    <>
      <PageHeader title="Catálogo" description="O que você oferece e quanto cobra. Os serviços aparecem na sua página de agendamento." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Serviços"
            action={
              <Button size="sm" variant="secondary" onClick={() => setForm({ tipo: 'servico' })}>
                <Plus className="size-4" /> Novo serviço
              </Button>
            }
          />
          {lista('servico', servicos.data, servicos.loading)}
        </Panel>
        <Panel>
          <PanelHeader
            title="Consumo e produtos"
            action={
              <Button size="sm" variant="secondary" onClick={() => setForm({ tipo: 'produto' })}>
                <Plus className="size-4" /> Novo produto
              </Button>
            }
          />
          {lista('produto', produtos.data, produtos.loading)}
        </Panel>
      </div>

      <ItemDialog uid={shop.id} form={form} onClose={() => setForm(null)} />

      <Dialog
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        title={`Excluir ${excluindo?.item.nome ?? ''}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setExcluindo(null)}>
              Manter
            </Button>
            <Button variant="danger" onClick={excluir}>
              Excluir
            </Button>
          </>
        }
      >
        <p className="text-muted">Atendimentos antigos continuam mostrando esse item. Ele só some das opções novas.</p>
      </Dialog>
    </>
  )
}

function ItemDialog({ uid, form, onClose }: { uid: string; form: { tipo: Tipo; item?: Item } | null; onClose: () => void }) {
  const [nome, setNome] = useState('')
  const [preco, setPreco] = useState('')
  const [dur, setDur] = useState(30)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [chave, setChave] = useState<string | null>(null)

  const atual = form ? `${form.tipo}:${form.item?.id ?? 'novo'}` : null
  if (atual !== chave) {
    setChave(atual)
    setNome(form?.item?.nome ?? '')
    setPreco(form?.item ? form.item.preco.toFixed(2).replace('.', ',') : '')
    setDur(form?.item?.duracaoMin ?? 30)
    setErro(null)
  }

  const servico = form?.tipo === 'servico'

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const v = parseMoney(preco)
    if (!Number.isFinite(v) || v < 0) return setErro('Escreva o preço, por exemplo 45 ou 45,90.')
    setSalvando(true)
    try {
      if (servico) await salvarServico(uid, { nome: nome.trim(), preco: v, duracaoMin: dur }, form?.item?.id)
      else await salvarProduto(uid, { nome: nome.trim(), preco: v }, form?.item?.id)
      toast.success(form?.item ? 'Alterações salvas' : `${nome.trim()} adicionado`)
      onClose()
    } catch {
      setErro('Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={!!form}
      onClose={onClose}
      title={form?.item ? `Editar ${servico ? 'serviço' : 'produto'}` : servico ? 'Novo serviço' : 'Novo produto'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-item" loading={salvando}>
            {form?.item ? 'Salvar' : 'Adicionar'}
          </Button>
        </>
      }
    >
      <form id="form-item" onSubmit={salvar} className="grid grid-cols-2 gap-4">
        <Field label="Nome" className="col-span-2">
          {(id) => <Input id={id} required value={nome} onChange={(e) => setNome(e.target.value)} placeholder={servico ? 'Degradê' : 'Água'} autoFocus />}
        </Field>
        <Field label="Preço (R$)" className={servico ? '' : 'col-span-2'}>
          {(id) => <Input id={id} required inputMode="decimal" className="num" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" />}
        </Field>
        {servico && (
          <Field label="Duração" hint="Quanto tempo ocupa na agenda">
            {(id) => (
              <Select id={id} value={dur} onChange={(e) => setDur(Number(e.target.value))}>
                {DURACOES.map((d) => (
                  <option key={d} value={d}>
                    {fmtDur(d)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {erro && (
          <p role="alert" className="col-span-2 text-sm text-danger">
            {erro}
          </p>
        )}
      </form>
    </Dialog>
  )
}
