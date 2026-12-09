// O cliente agenda sem criar conta. Guardamos no aparelho dele o que ele marcou,
// e o nome/telefone para preencher da próxima vez.

export interface MeuAgendamento {
  estabelecimentoId: string
  estabelecimentoNome: string
  telefoneBarbearia: string
  agendamentoId: string
  slotId: string
  servicoNome: string
  preco: number
  inicio: number // epoch ms
}

const KEY = 'reguapro:agendamentos'
const KEY_EU = 'reguapro:eu'

export function listarMeus(): MeuAgendamento[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

export function guardarMeu(a: MeuAgendamento) {
  const lista = [a, ...listarMeus().filter((x) => x.agendamentoId !== a.agendamentoId)].slice(0, 50)
  localStorage.setItem(KEY, JSON.stringify(lista))
}

export function removerMeu(agendamentoId: string) {
  localStorage.setItem(KEY, JSON.stringify(listarMeus().filter((x) => x.agendamentoId !== agendamentoId)))
}

export function lerEu(): { nome: string; telefone: string } {
  try {
    return JSON.parse(localStorage.getItem(KEY_EU) ?? '') ?? { nome: '', telefone: '' }
  } catch {
    return { nome: '', telefone: '' }
  }
}

export const guardarEu = (nome: string, telefone: string) => localStorage.setItem(KEY_EU, JSON.stringify({ nome, telefone }))
