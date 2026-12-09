import type { PlanoId } from './types'

export interface Plano {
  id: PlanoId
  nome: string
  preco: number
  resumo: string
  inclui: string[]
  emBreve?: string[]
}

export const PLANOS: Plano[] = [
  {
    id: 'inicial',
    nome: 'Inicial',
    preco: 34.9,
    resumo: 'Para quem quer parar de anotar no caderno.',
    inclui: ['Registro de atendimentos', 'Fila online com QR code', 'Serviços, produtos e clientes', 'Faturamento por dia, mês e ano', 'Histórico de cada cliente'],
  },
  {
    id: 'platinum',
    nome: 'Platinum',
    preco: 69.9,
    resumo: 'Seu cliente marca horário pelo celular.',
    inclui: ['Tudo do Inicial', 'Página de agendamento online', 'Agenda do dia com confirmação', 'Horários e pausas por dia da semana'],
  },
  {
    id: 'empresarial',
    nome: 'Empresarial',
    preco: 139.9,
    resumo: 'Para barbearias com equipe.',
    inclui: ['Tudo do Platinum'],
    emBreve: ['Agenda por barbeiro', 'Comissões', 'Mais de uma unidade'],
  },
]

export const planoNome = (id: PlanoId) => PLANOS.find((p) => p.id === id)?.nome ?? id
export const temAgenda = (id: PlanoId) => id !== 'inicial'
