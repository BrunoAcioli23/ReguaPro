// Dados fictícios do modo demonstração. Gerados a partir de hoje, sempre iguais para o mesmo dia.
import { normalize } from '@/lib/format'
import { addDays, combine, dateKey, fromMin, gerarSlots, horariosPadrao, slotId, startOfDay, toMin } from '@/lib/time'
import type { DiaSemana, Estabelecimento } from '@/lib/types'
import { Timestamp, type Data } from './store'

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SERVICOS = [
  { id: 'corte', nome: 'Corte', preco: 45, duracaoMin: 30, peso: 30 },
  { id: 'degrade', nome: 'Degradê', preco: 50, duracaoMin: 30, peso: 26 },
  { id: 'barba', nome: 'Barba', preco: 35, duracaoMin: 30, peso: 14 },
  { id: 'corte-barba', nome: 'Corte e barba', preco: 75, duracaoMin: 60, peso: 18 },
  { id: 'pezinho', nome: 'Pezinho', preco: 15, duracaoMin: 15, peso: 7 },
  { id: 'sobrancelha', nome: 'Sobrancelha', preco: 15, duracaoMin: 15, peso: 5 },
]
const PRODUTOS = [
  { id: 'agua', nome: 'Água', preco: 4 },
  { id: 'refri', nome: 'Refrigerante', preco: 6 },
  { id: 'cerveja', nome: 'Cerveja long neck', preco: 10 },
  { id: 'pomada', nome: 'Pomada modeladora', preco: 39.9 },
]
const NOMES = [
  'Rafael Moreira', 'Diego Albuquerque', 'Thiago Ramos', 'Marcos Vinícius', 'Lucas Pereira', 'Gabriel Souza', 'Felipe Costa',
  'Bruno Henrique', 'Matheus Lima', 'João Pedro Alves', 'Caio Fernandes', 'Igor Nascimento', 'Vitor Hugo', 'André Luiz',
  'Leandro Silva', 'Renan Oliveira', 'Pedro Henrique', 'Gustavo Rocha', 'Danilo Martins', 'Eduardo Barros', 'Rodrigo Dias',
  'Samuel Teixeira', 'Wesley Cardoso', 'Kaique Santos', 'Murilo Azevedo', 'Otávio Prado', 'Henrique Lopes', 'Arthur Mendes',
  'Davi Correia', 'Enzo Ribeiro',
]

const telefone = (r: () => number) => `(11) 9${String(Math.floor(r() * 9000) + 1000)}-${String(Math.floor(r() * 9000) + 1000)}`

function pick<T extends { peso: number }>(r: () => number, xs: T[]) {
  let x = r() * xs.reduce((a, b) => a + b.peso, 0)
  for (const it of xs) if ((x -= it.peso) <= 0) return it
  return xs[0]!
}

function loja(nome: string, extra: Partial<Estabelecimento>): Data {
  return {
    nome,
    nomeBusca: normalize(nome),
    proprietario: '',
    telefone: '(11) 90000-0000',
    endereco: '',
    cidade: '',
    logoUrl: '',
    plano: 'platinum',
    agendamentoOnline: true,
    intervaloMin: 30,
    horarios: horariosPadrao(),
    criadoEm: Timestamp.fromDate(addDays(new Date(), -200)),
    ...extra,
  }
}

export function seed() {
  const out = new Map<string, Data>()
  const hoje = startOfDay(new Date())
  const agora = new Date()
  const r = rng(Number(dateKey(hoje).replace(/-/g, '')))
  const U = 'demo'
  const base = `estabelecimentos/${U}`
  const horarios = horariosPadrao()

  const shop = loja('Barbearia Fio de Navalha', {
    proprietario: 'Diego Santos',
    telefone: '(11) 98888-7777',
    endereco: 'Rua das Palmeiras, 230',
    cidade: 'São Paulo',
    horarios,
    filaAberta: true,
    tempoMedioMin: 30,
  })
  out.set(base, shop)
  out.set(`assinaturas/${U}`, { plano: 'platinum', status: 'ativa', venceEm: Timestamp.fromDate(addDays(new Date(), 18)), criadoEm: Timestamp.fromDate(addDays(new Date(), -200)) })

  for (const { id, peso: _p, ...s } of SERVICOS) out.set(`${base}/servicos/${id}`, s)
  for (const { id, ...p } of PRODUTOS) out.set(`${base}/produtos/${id}`, p)

  // Clientes: os primeiros nomes são clientes fiéis e aparecem mais.
  const clientes = NOMES.map((nome, i) => ({
    id: `c${i}`,
    nome,
    telefone: r() < 0.85 ? telefone(r) : '',
    peso: i < 8 ? 6 : i < 18 ? 3 : 1,
    visitas: 0,
    totalGasto: 0,
    ultima: 0,
  }))

  // Atendimentos dos últimos 120 dias, com leve crescimento até hoje.
  const porDia = [0, 5, 6, 6, 8, 11, 14]
  let n = 0
  for (let i = 120; i >= 0; i--) {
    const dia = addDays(hoje, -i)
    const h = horarios[dia.getDay() as DiaSemana]
    if (!h.aberto) continue
    const slots = gerarSlots(h, 15, dia, new Date(0)).filter((s) => i > 0 || combine(dia, s) < agora)
    if (!slots.length) continue
    const crescimento = 0.75 + (0.35 * (120 - i)) / 120
    const qtd = Math.min(slots.length, Math.max(1, Math.round(porDia[dia.getDay()]! * crescimento + (r() * 4 - 2))))
    const usados = [...slots].sort(() => r() - 0.5).slice(0, qtd).sort()
    for (const hora of usados) {
      const c = pick(r, clientes)
      const servs = [pick(r, SERVICOS)]
      if (servs[0]!.id === 'corte' && r() < 0.15) servs.push(SERVICOS.find((s) => s.id === 'sobrancelha')!)
      const prods = r() < 0.28 ? [{ ...PRODUTOS[Math.floor(r() * PRODUTOS.length)]!, qtd: r() < 0.2 ? 2 : 1 }] : []
      let total = servs.reduce((a, s) => a + s.preco, 0) + prods.reduce((a, p) => a + p.preco * p.qtd, 0)
      if (r() < 0.08) total = Math.floor((total * 0.9) / 5) * 5
      const data = combine(dia, hora)
      out.set(`${base}/atendimentos/a${n++}`, {
        clienteId: c.id,
        clienteNome: c.nome,
        servicos: servs.map(({ id, nome, preco }) => ({ id, nome, preco })),
        produtos: prods,
        total,
        data: Timestamp.fromDate(data),
        observacao: r() < 0.05 ? 'Pagou no Pix' : '',
      })
      c.visitas++
      c.totalGasto += total
      c.ultima = Math.max(c.ultima, data.getTime())
    }
  }

  for (const c of clientes) {
    out.set(`${base}/clientes/${c.id}`, {
      nome: c.nome,
      nomeBusca: normalize(c.nome),
      telefone: c.telefone,
      visitas: c.visitas,
      totalGasto: Math.round(c.totalGasto * 100) / 100,
      ultimaVisita: c.ultima ? Timestamp.fromMillis(c.ultima) : null,
      criadoEm: Timestamp.fromDate(addDays(hoje, -150)),
    })
  }

  // Agenda: hoje e os próximos dias, com pedidos esperando resposta.
  const plano: { dia: number; qtd: number; pendentes: number; recusados?: number }[] = [
    { dia: 0, qtd: 4, pendentes: 1, recusados: 1 },
    { dia: 1, qtd: 4, pendentes: 2 },
    { dia: 2, qtd: 2, pendentes: 2 },
    { dia: 4, qtd: 3, pendentes: 1 },
  ]
  let k = 0
  for (const p of plano) {
    const dia = addDays(hoje, p.dia)
    const h = horarios[dia.getDay() as DiaSemana]
    const livres = gerarSlots(h, 30, dia, agora)
    const ocupado = new Set<string>()
    let feitos = 0
    for (const hora of [...livres].sort(() => r() - 0.5)) {
      if (feitos >= p.qtd + (p.recusados ?? 0)) break
      const s = pick(r, SERVICOS.filter((x) => x.duracaoMin >= 30))
      const horas = s.duracaoMin > 30 ? [hora, fromMin(toMin(hora) + 30)] : [hora]
      if (!horas.every((x) => livres.includes(x) && !ocupado.has(x))) continue
      const recusado = feitos >= p.qtd
      const status = recusado ? 'recusado' : feitos < p.pendentes ? 'pendente' : 'confirmado'
      const c = clientes[Math.floor(r() * clientes.length)]!
      const id = `ag${k++}`
      const dk = dateKey(dia)
      const slots = horas.map((x) => slotId(dk, x))
      out.set(`${base}/agendamentos/${id}`, {
        slotId: slots[0],
        slots,
        clienteNome: c.nome,
        clienteTelefone: c.telefone || telefone(r),
        servicoId: s.id,
        servicoNome: s.nome,
        preco: s.preco,
        duracaoMin: s.duracaoMin,
        inicio: Timestamp.fromDate(combine(dia, hora)),
        status,
        criadoEm: Timestamp.fromDate(addDays(agora, -1)),
      })
      if (!recusado) {
        horas.forEach((x, j) => {
          ocupado.add(x)
          out.set(`${base}/ocupados/${slots[j]}`, { data: dk, hora: x, agendamentoId: id, status })
        })
      }
      feitos++
    }
  }

  // Fila de hoje: alguns já atendidos, um na cadeira, três aguardando.
  const fila: [string, string, number, string][] = [
    ['Paulo Victor', '', 150, 'atendido'],
    ['Ricardo Gomes', '(11) 97777-1234', 120, 'atendido'],
    ['Alan Ferreira', '', 95, 'saiu'],
    ['Nicolas Araújo', '(11) 96543-2101', 70, 'atendido'],
    ['Fábio Moura', '(11) 95555-8899', 38, 'chamado'],
    ['Cauã Batista', '', 24, 'aguardando'],
    ['Heitor Campos', '(11) 94444-2233', 15, 'aguardando'],
    ['Lorenzo Pires', '', 6, 'aguardando'],
  ]
  fila.forEach(([nome, tel, minAtras, status], i) => {
    const entrouEm = Timestamp.fromMillis(Math.max(startOfDay(agora).getTime() + 60000 * i, agora.getTime() - minAtras * 60000))
    out.set(`${base}/fila/f${i}`, { nome, telefone: tel, token: 'demo-token-' + i.toString().padStart(14, '0'), entrouEm })
    out.set(`${base}/filaPublica/f${i}`, { status, entrouEm })
  })

  // Outras barbearias, para a busca do cliente ter o que mostrar.
  const outras: [string, string, string, string][] = [
    ['demo-dom-bigode', 'Dom Bigode Barbearia', 'Av. Brasil, 1500', 'Campinas'],
    ['demo-navalha-preta', 'Studio Navalha Preta', 'Rua do Comércio, 88', 'Santos'],
  ]
  for (const [id, nome, endereco, cidade] of outras) {
    out.set(`estabelecimentos/${id}`, loja(nome, { endereco, cidade }))
    for (const { id: sid, peso: _p, ...sv } of SERVICOS.slice(0, 4)) out.set(`estabelecimentos/${id}/servicos/${sid}`, { ...sv, preco: sv.preco + 5 })
  }

  return out
}
