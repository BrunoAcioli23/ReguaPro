import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Minus, Plus, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Dialog, Field, Input, Textarea } from '@/components/ui'
import { editarAtendimento, registrarAtendimento, type NovoAtendimento } from '@/data/atendimentos'
import { useClientes, useProdutos, useServicos } from '@/hooks/useCatalogo'
import { cn } from '@/lib/cn'
import { money, normalize, parseMoney, phoneMask, plural } from '@/lib/format'
import { dateKey, fromDateKey, combine, timeStr } from '@/lib/time'
import type { Atendimento, Cliente } from '@/lib/types'

export interface Prefill {
  clienteNome?: string
  clienteTelefone?: string
  servicoIds?: string[]
  agendamentoId?: string
  slots?: string[]
  filaId?: string
  data?: Date
}

interface Props {
  uid: string
  open: boolean
  onClose: () => void
  prefill?: Prefill | null
  editando?: Atendimento | null
}

export function AtendimentoDialog({ uid, open, onClose, prefill, editando }: Props) {
  const servicos = useServicos(uid).data
  const produtos = useProdutos(uid).data
  const clientes = useClientes(uid).data

  const [dia, setDia] = useState('')
  const [hora, setHora] = useState('')
  const [clienteTexto, setClienteTexto] = useState('')
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [telefone, setTelefone] = useState('')
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false)
  const [selServicos, setSelServicos] = useState<Set<string>>(new Set())
  const [qtdProdutos, setQtdProdutos] = useState<Record<string, number>>({})
  const [totalManual, setTotalManual] = useState<string | null>(null)
  const [obs, setObs] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  // Preenche o formulário toda vez que abre.
  useEffect(() => {
    if (!open) return
    const d = editando?.data.toDate() ?? prefill?.data ?? new Date()
    setDia(dateKey(d))
    setHora(timeStr(d))
    setClienteTexto(editando?.clienteNome ?? prefill?.clienteNome ?? '')
    setCliente(null)
    setTelefone(prefill?.clienteTelefone ?? '')
    setSelServicos(new Set(editando?.servicos.map((s) => s.id) ?? prefill?.servicoIds ?? []))
    setQtdProdutos(Object.fromEntries(editando?.produtos.map((p) => [p.id, p.qtd]) ?? []))
    setTotalManual(null)
    setObs(editando?.observacao ?? '')
    setErro(null)
  }, [open, editando, prefill])

  // Se o nome digitado bate com um cliente existente, usa ele.
  useEffect(() => {
    if (!open || editando) return
    if (cliente && normalize(cliente.nome) === normalize(clienteTexto)) return
    const exato = clientes.find((c) => c.nomeBusca === normalize(clienteTexto))
    setCliente(exato ?? null)
  }, [clienteTexto, clientes, open, editando, cliente])

  const sugestoes = useMemo(() => {
    const q = normalize(clienteTexto)
    if (!q || editando) return []
    return clientes.filter((c) => c.nomeBusca.includes(q) && c.id !== cliente?.id).slice(0, 5)
  }, [clienteTexto, clientes, cliente, editando])

  // Serviços do atendimento que foram apagados do catálogo continuam aparecendo na edição.
  const listaServicos = useMemo(() => {
    const extras = (editando?.servicos ?? []).filter((s) => !servicos.some((x) => x.id === s.id))
    return [...servicos, ...extras.map((e) => ({ ...e, duracaoMin: 0 }))]
  }, [servicos, editando])
  const listaProdutos = useMemo(() => {
    const extras = (editando?.produtos ?? []).filter((p) => !produtos.some((x) => x.id === p.id))
    return [...produtos, ...extras]
  }, [produtos, editando])

  const itensServico = listaServicos.filter((s) => selServicos.has(s.id)).map(({ id, nome, preco }) => ({ id, nome, preco }))
  const itensProduto = listaProdutos
    .filter((p) => (qtdProdutos[p.id] ?? 0) > 0)
    .map(({ id, nome, preco }) => ({ id, nome, preco, qtd: qtdProdutos[id]! }))
  const calculado = itensServico.reduce((a, s) => a + s.preco, 0) + itensProduto.reduce((a, p) => a + p.preco * p.qtd, 0)
  const total = totalManual !== null ? parseMoney(totalManual) : editando && selServicosIguais() ? editando.total : calculado

  function selServicosIguais() {
    // Na edição, mantém o valor cobrado (pode ter tido desconto) enquanto nada mudar.
    if (!editando) return false
    const ids = editando.servicos.map((s) => s.id).sort().join()
    const prods = editando.produtos.map((p) => `${p.id}:${p.qtd}`).sort().join()
    return ids === [...selServicos].sort().join() && prods === itensProduto.map((p) => `${p.id}:${p.qtd}`).sort().join()
  }

  const novoCliente = !editando && clienteTexto.trim().length >= 2 && !cliente

  function toggleServico(id: string) {
    setSelServicos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
    setTotalManual(null)
  }

  function mudarQtd(id: string, delta: number) {
    setQtdProdutos((q) => ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + delta) }))
    setTotalManual(null)
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (clienteTexto.trim().length < 2) return setErro('Escreva o nome do cliente.')
    if (!itensServico.length && !itensProduto.length) return setErro('Escolha pelo menos um serviço ou produto.')
    if (!Number.isFinite(total) || total < 0) return setErro('O valor cobrado não é um número válido.')
    setErro(null)
    setSalvando(true)
    const payload: NovoAtendimento = {
      clienteId: cliente?.id ?? null,
      clienteNome: cliente?.nome ?? clienteTexto,
      clienteTelefone: telefone,
      servicos: itensServico,
      produtos: itensProduto,
      total,
      data: combine(fromDateKey(dia), hora || '12:00'),
      observacao: obs,
      agendamentoId: prefill?.agendamentoId,
      slots: prefill?.slots,
      filaId: prefill?.filaId,
    }
    try {
      if (editando) {
        await editarAtendimento(uid, editando, payload)
        toast.success('Atendimento atualizado')
      } else {
        await registrarAtendimento(uid, payload)
        toast.success(`Atendimento de ${payload.clienteNome.split(' ')[0]} registrado`, { description: money(total) })
      }
      onClose()
    } catch (err) {
      console.error(err)
      setErro('Não foi possível salvar. Confira sua conexão e tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editando ? 'Editar atendimento' : 'Registrar atendimento'}
      description={prefill?.agendamentoId ? 'Vindo da agenda. Confira e salve.' : undefined}
      footer={
        <>
          <div className="mr-auto">
            <p className="text-xs text-muted">Total</p>
            <p className="num text-xl font-bold">{Number.isFinite(total) ? money(total) : '—'}</p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-atendimento" loading={salvando}>
            {editando ? 'Salvar alterações' : 'Registrar'}
          </Button>
        </>
      }
    >
      <form id="form-atendimento" onSubmit={salvar} className="flex flex-col gap-6">
        {/* Cliente */}
        <div className="relative">
          <Field
            label="Cliente"
            hint={
              editando
                ? 'O cliente não muda na edição.'
                : cliente
                  ? `${plural(cliente.visitas, 'visita', 'visitas')} até hoje`
                  : novoCliente
                    ? 'Cliente novo: vai entrar na sua lista de clientes.'
                    : undefined
            }
          >
            {(id) => (
              <Input
                id={id}
                value={clienteTexto}
                disabled={!!editando}
                autoComplete="off"
                placeholder="Nome do cliente"
                autoFocus={!prefill && !editando}
                onChange={(e) => {
                  setClienteTexto(e.target.value)
                  setSugestoesAbertas(true)
                }}
                onFocus={() => setSugestoesAbertas(true)}
                onBlur={() => setTimeout(() => setSugestoesAbertas(false), 120)}
                role="combobox"
                aria-expanded={sugestoesAbertas && sugestoes.length > 0}
              />
            )}
          </Field>
          {sugestoesAbertas && sugestoes.length > 0 && (
            <ul className="absolute inset-x-0 top-[4.3rem] z-20 overflow-hidden rounded-sm border border-line-strong bg-raised shadow-xl" role="listbox">
              {sugestoes.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-line"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setCliente(c)
                      setClienteTexto(c.nome)
                      setSugestoesAbertas(false)
                    }}
                  >
                    <span className="font-medium">{c.nome}</span>
                    <span className="text-xs text-faint">{plural(c.visitas, 'visita', 'visitas')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {novoCliente && (
            <div className="mt-3 flex items-center gap-2">
              <UserPlus className="size-4 shrink-0 text-faint" aria-hidden />
              <Input
                aria-label="Telefone do cliente novo (opcional)"
                placeholder="Telefone (opcional)"
                inputMode="tel"
                value={telefone}
                onChange={(e) => setTelefone(phoneMask(e.target.value))}
                className="h-9"
              />
            </div>
          )}
        </div>

        {/* Serviços */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-muted">Serviços</legend>
          {listaServicos.length === 0 ? (
            <p className="text-sm text-faint">Nenhum serviço cadastrado. Cadastre em Catálogo.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {listaServicos.map((s) => {
                const on = selServicos.has(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleServico(s.id)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-sm border px-3 py-2.5 text-left transition-colors',
                      on ? 'border-primary bg-primary-soft' : 'border-line hover:border-line-strong',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn('grid size-4 place-items-center rounded-[3px] border', on ? 'border-primary bg-primary text-white' : 'border-line-strong')}
                        aria-hidden
                      >
                        {on && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <span className="text-sm font-medium">{s.nome}</span>
                    </span>
                    <span className="num text-sm text-muted">{money(s.preco)}</span>
                  </button>
                )
              })}
            </div>
          )}
        </fieldset>

        {/* Produtos */}
        {listaProdutos.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted">Consumo e produtos</legend>
            <ul className="divide-y divide-line rounded-sm border border-line">
              {listaProdutos.map((p) => {
                const q = qtdProdutos[p.id] ?? 0
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="min-w-0">
                      <span className={cn('block truncate text-sm', q > 0 ? 'font-semibold' : 'text-muted')}>{p.nome}</span>
                      <span className="num text-xs text-faint">{money(p.preco)}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Tirar um ${p.nome}`}
                        disabled={q === 0}
                        onClick={() => mudarQtd(p.id, -1)}
                        className="grid size-8 place-items-center rounded-sm text-muted hover:bg-raised hover:text-ink disabled:opacity-30"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="num w-6 text-center text-sm font-semibold" aria-live="polite">
                        {q}
                      </span>
                      <button
                        type="button"
                        aria-label={`Adicionar um ${p.nome}`}
                        onClick={() => mudarQtd(p.id, 1)}
                        className="grid size-8 place-items-center rounded-sm text-muted hover:bg-raised hover:text-ink"
                      >
                        <Plus className="size-4" />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )}

        {/* Valor, data e observação */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field
            label="Valor cobrado"
            className="col-span-2 sm:col-span-1"
            hint={totalManual !== null && Number.isFinite(total) && total !== calculado ? `Tabela: ${money(calculado)}` : 'Mude se deu desconto'}
          >
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                className="num"
                value={totalManual ?? (Number.isFinite(total) ? total.toFixed(2).replace('.', ',') : '')}
                onChange={(e) => setTotalManual(e.target.value)}
              />
            )}
          </Field>
          <Field label="Dia">{(id) => <Input id={id} type="date" value={dia} onChange={(e) => setDia(e.target.value)} required />}</Field>
          <Field label="Hora">{(id) => <Input id={id} type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />}</Field>
        </div>

        <Field label="Observação" hint={`${obs.length}/200`}>
          {(id) => <Textarea id={id} rows={2} maxLength={200} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Opcional" />}
        </Field>

        {erro && (
          <p role="alert" className="rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">
            {erro}
          </p>
        )}
      </form>
    </Dialog>
  )
}
