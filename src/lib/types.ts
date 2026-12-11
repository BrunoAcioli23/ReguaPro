import type { Timestamp } from 'firebase/firestore'

export type PlanoId = 'inicial' | 'platinum' | 'empresarial'

/**
 * teste: dentro dos dias grátis · ativa: pagamento em dia · atrasada: a cobrança venceu e não foi paga
 * cancelada: a barbearia cancelou · bloqueada: o administrador bloqueou · cortesia: grátis, sem vencimento.
 * O que libera o painel é `venceEm` no futuro e não estar bloqueada; o status é para mostrar.
 */
export type StatusAssinatura = 'teste' | 'ativa' | 'atrasada' | 'cancelada' | 'bloqueada' | 'cortesia'

/** assinaturas/{uid}: só o administrador e o servidor de pagamentos gravam (a barbearia só cria o teste). */
export interface Assinatura {
  id: string
  plano: PlanoId
  status: StatusAssinatura
  venceEm: Timestamp
  criadoEm?: Timestamp
  atualizadoEm?: Timestamp
  /** plano escolhido na tela de assinar, até o pagamento confirmar */
  planoSolicitado?: PlanoId
  asaasCustomerId?: string
  asaasSubscriptionId?: string
  /** link da cobrança em aberto no Asaas */
  linkPagamento?: string
}

/** 0 = domingo … 6 = sábado, como Date.getDay() */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface HorarioDia {
  aberto: boolean
  inicio: string // "09:00"
  fim: string
  pausa: boolean
  pausaInicio: string
  pausaFim: string
}

export interface Estabelecimento {
  id: string
  nome: string
  nomeBusca: string
  proprietario: string
  telefone: string
  endereco: string
  cidade: string
  logoUrl: string
  plano: PlanoId
  agendamentoOnline: boolean
  intervaloMin: number
  /** fila por ordem de chegada aceitando gente agora */
  filaAberta?: boolean
  /** usado para estimar a espera na fila */
  tempoMedioMin?: number
  horarios: Record<DiaSemana, HorarioDia>
  criadoEm?: Timestamp
}

export interface Servico {
  id: string
  nome: string
  preco: number
  duracaoMin: number
}

export interface Produto {
  id: string
  nome: string
  preco: number
}

export interface Cliente {
  id: string
  nome: string
  nomeBusca: string
  telefone: string
  visitas: number
  totalGasto: number
  ultimaVisita?: Timestamp | null
  criadoEm?: Timestamp
}

export interface ItemServico {
  id: string
  nome: string
  preco: number
}

export interface ItemProduto {
  id: string
  nome: string
  preco: number
  qtd: number
}

export interface Atendimento {
  id: string
  clienteId: string
  clienteNome: string
  servicos: ItemServico[]
  produtos: ItemProduto[]
  total: number
  data: Timestamp
  observacao: string
  agendamentoId?: string
}

export type StatusAgendamento = 'pendente' | 'confirmado' | 'concluido' | 'recusado' | 'cancelado'

export interface Agendamento {
  id: string
  /** primeiro horário reservado */
  slotId: string
  /** todos os horários que o serviço ocupa, em ordem */
  slots: string[]
  clienteNome: string
  clienteTelefone: string
  servicoId: string
  servicoNome: string
  preco: number
  duracaoMin: number
  inicio: Timestamp
  status: StatusAgendamento
  criadoEm?: Timestamp
}

/** Documento público que só diz "este horário está ocupado". Nada pessoal. */
export interface Ocupado {
  data: string // "2026-12-08"
  hora: string // "10:30"
  agendamentoId: string
  status: StatusAgendamento
}

// ---------- Fila por ordem de chegada ----------

export type StatusFila = 'aguardando' | 'chamado' | 'atendido' | 'saiu'

/** Documento público: só status e hora de entrada, para contar a fila e calcular a posição. */
export interface FilaPublica {
  id: string
  status: StatusFila
  entrouEm: Timestamp | null
}

/** Documento privado (só a barbearia lê): quem é a pessoa. */
export interface FilaPrivada {
  id: string
  nome: string
  telefone: string
  entrouEm: Timestamp | null
}
