import { useMemo, useState } from 'react'
import { orderBy, query, Timestamp, where } from 'firebase/firestore'
import { ChevronLeft, ChevronRight, Pencil, Receipt, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Dialog, Empty, IconButton, Input, PageHeader, Panel, Select, Spinner } from '@/components/ui'
import { excluirAtendimento } from '@/data/atendimentos'
import { sub } from '@/data/refs'
import { useShop } from '@/hooks/auth'
import { useLive } from '@/hooks/useLive'
import { useAtendimentoDialog } from '@/layouts/AppLayout'
import { money, normalize, plural } from '@/lib/format'
import { fmtDiaCurto, fmtMesAno, timeStr } from '@/lib/time'
import type { Atendimento } from '@/lib/types'

export default function Atendimentos() {
  const shop = useShop()
  const { registrar, editar } = useAtendimentoDialog()
  const [mes, setMes] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [busca, setBusca] = useState('')
  const [servico, setServico] = useState('')
  const [excluindo, setExcluindo] = useState<Atendimento | null>(null)
  const [apagando, setApagando] = useState(false)

  const fimMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0, 23, 59, 59, 999)
  const { data, loading } = useLive<Atendimento>(
    () =>
      query(
        sub(shop.id, 'atendimentos'),
        where('data', '>=', Timestamp.fromDate(mes)),
        where('data', '<=', Timestamp.fromDate(fimMes)),
        orderBy('data', 'desc'),
      ),
    `atm:${shop.id}:${mes.getFullYear()}-${mes.getMonth()}`,
  )

  const nomesServico = useMemo(() => [...new Set(data.flatMap((a) => a.servicos.map((s) => s.nome)))].sort(), [data])
  const filtrados = useMemo(() => {
    const q = normalize(busca)
    return data.filter((a) => (!q || normalize(a.clienteNome).includes(q)) && (!servico || a.servicos.some((s) => s.nome === servico)))
  }, [data, busca, servico])
  const total = filtrados.reduce((s, a) => s + a.total, 0)

  // Agrupa por dia para a lista ler como um caderno de caixa.
  const porDia = useMemo(() => {
    const g: { dia: string; itens: Atendimento[]; total: number }[] = []
    for (const a of filtrados) {
      const k = fmtDiaCurto(a.data.toDate())
      let grupo = g[g.length - 1]
      if (!grupo || grupo.dia !== k) g.push((grupo = { dia: k, itens: [], total: 0 }))
      grupo.itens.push(a)
      grupo.total += a.total
    }
    return g
  }, [filtrados])

  const hoje = new Date()
  const ehMesAtual = mes.getFullYear() === hoje.getFullYear() && mes.getMonth() === hoje.getMonth()

  async function confirmarExclusao() {
    if (!excluindo) return
    setApagando(true)
    try {
      await excluirAtendimento(shop.id, excluindo)
      toast.success('Atendimento excluído')
      setExcluindo(null)
    } catch (e) {
      console.error(e)
      toast.error('Não foi possível excluir. Tente de novo.')
    } finally {
      setApagando(false)
    }
  }

  return (
    <>
      <PageHeader title="Atendimentos" actions={<Button onClick={() => registrar()} className="max-lg:hidden">Registrar atendimento</Button>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-sm border border-line bg-surface">
          <IconButton label="Mês anterior" onClick={() => setMes((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}>
            <ChevronLeft className="size-5" />
          </IconButton>
          <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase">{fmtMesAno(mes)}</span>
          <IconButton label="Próximo mês" disabled={ehMesAtual} className="disabled:opacity-30" onClick={() => setMes((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}>
            <ChevronRight className="size-5" />
          </IconButton>
        </div>
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <Input aria-label="Buscar cliente" placeholder="Buscar cliente" value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-9" />
        </div>
        <Select aria-label="Filtrar por serviço" value={servico} onChange={(e) => setServico(e.target.value)} className="w-auto min-w-44">
          <option value="">Todos os serviços</option>
          {nomesServico.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
      </div>

      <Panel>
        <div className="flex items-baseline justify-between gap-4 border-b border-line px-5 py-3.5">
          <p className="text-sm text-muted">{loading ? 'Carregando…' : plural(filtrados.length, 'atendimento', 'atendimentos')}</p>
          <p className="num font-bold">{money(total)}</p>
        </div>
        {loading ? (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        ) : filtrados.length === 0 ? (
          <Empty icon={<Receipt />} title={busca || servico ? 'Nada encontrado com esses filtros' : 'Nenhum atendimento neste mês'}>
            {busca || servico ? 'Limpe a busca ou escolha outro serviço.' : 'Os atendimentos registrados aparecem aqui, agrupados por dia.'}
          </Empty>
        ) : (
          porDia.map((g) => (
            <div key={g.dia}>
              <div className="sticky top-14 z-[1] flex justify-between bg-bg/95 px-5 py-2 text-xs font-medium text-faint backdrop-blur lg:top-0">
                <span className="first-letter:uppercase">{g.dia}</span>
                <span className="num">{money(g.total)}</span>
              </div>
              <ul className="divide-y divide-line">
                {g.itens.map((a) => (
                  <li key={a.id} className="group flex items-center gap-4 px-5 py-3">
                    <span className="num w-11 shrink-0 text-sm text-muted">{timeStr(a.data.toDate())}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{a.clienteNome}</span>
                      <span className="block truncate text-sm text-muted">
                        {[...a.servicos.map((s) => s.nome), ...a.produtos.map((p) => (p.qtd > 1 ? `${p.qtd}× ${p.nome}` : p.nome))].join(', ')}
                        {a.observacao && <span className="text-faint"> — {a.observacao}</span>}
                      </span>
                    </span>
                    <span className="num shrink-0 font-semibold">{money(a.total)}</span>
                    <span className="flex shrink-0 gap-0.5 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                      <IconButton label={`Editar atendimento de ${a.clienteNome}`} onClick={() => editar(a)}>
                        <Pencil className="size-4" />
                      </IconButton>
                      <IconButton label={`Excluir atendimento de ${a.clienteNome}`} onClick={() => setExcluindo(a)} className="hover:text-danger">
                        <Trash2 className="size-4" />
                      </IconButton>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </Panel>

      <Dialog
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        title="Excluir atendimento?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setExcluindo(null)}>
              Manter
            </Button>
            <Button variant="danger" loading={apagando} onClick={confirmarExclusao}>
              Excluir
            </Button>
          </>
        }
      >
        {excluindo && (
          <p className="text-muted">
            O atendimento de <strong className="text-ink">{excluindo.clienteNome}</strong> ({money(excluindo.total)}) sai do faturamento e do histórico do cliente. Não
            dá para desfazer.
          </p>
        )}
      </Dialog>
    </>
  )
}
