// O lugar do cliente na fila fica guardado no celular dele, por barbearia.
export interface MeuLugar {
  id: string
  token: string
  nome: string
}

const key = (estabelecimentoId: string) => `reguapro:fila:${estabelecimentoId}`

export function lerMeuLugar(estabelecimentoId: string): MeuLugar | null {
  try {
    return JSON.parse(localStorage.getItem(key(estabelecimentoId)) ?? 'null')
  } catch {
    return null
  }
}
export const guardarMeuLugar = (estabelecimentoId: string, l: MeuLugar) => localStorage.setItem(key(estabelecimentoId), JSON.stringify(l))
export const esquecerMeuLugar = (estabelecimentoId: string) => localStorage.removeItem(key(estabelecimentoId))
