import { getIdToken } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { API_URL } from '@/lib/config'
import type { PlanoId } from '@/lib/types'

export const soDigitos = (s: string) => s.replace(/\D/g, '')

/** 000.000.000-00 ou 00.000.000/0000-00, conforme a quantidade de dígitos. */
export function cpfCnpjMask(v: string) {
  const d = soDigitos(v).slice(0, 14)
  if (d.length <= 11)
    return d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  return d
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

function digitoOk(d: string, pesos: number[]) {
  const soma = pesos.reduce((s, p, i) => s + p * Number(d[i]), 0)
  const r = soma % 11
  return r < 2 ? 0 : 11 - r
}

export function cpfCnpjValido(v: string) {
  const d = soDigitos(v)
  if (/^(\d)\1+$/.test(d)) return false
  if (d.length === 11) {
    const dv1 = ((d.slice(0, 9).split('').reduce((s, n, i) => s + Number(n) * (10 - i), 0) * 10) % 11) % 10
    const dv2 = ((d.slice(0, 10).split('').reduce((s, n, i) => s + Number(n) * (11 - i), 0) * 10) % 11) % 10
    return dv1 === Number(d[9]) && dv2 === Number(d[10])
  }
  if (d.length === 14) {
    const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const p2 = [6, ...p1]
    return digitoOk(d, p1) === Number(d[12]) && digitoOk(d, p2) === Number(d[13])
  }
  return false
}

/**
 * Pede ao servidor de pagamentos uma assinatura no Asaas e devolve o link da cobrança.
 * O servidor confere quem é pelo token do Firebase e define o preço pelo plano: o navegador não manda valor.
 */
export async function iniciarAssinatura(dados: { plano: PlanoId; cpfCnpj: string; nome: string }): Promise<{ url: string | null; mensagem?: string }> {
  if (!API_URL) throw new Error('sem-servidor')
  const token = auth.currentUser ? await getIdToken(auth.currentUser) : null
  if (!token) throw new Error('Entre de novo na sua conta.')
  const r = await fetch(`${API_URL}/assinar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...dados, cpfCnpj: soDigitos(dados.cpfCnpj) }),
  })
  const body = (await r.json().catch(() => ({}))) as { url?: string | null; mensagem?: string; erro?: string }
  if (!r.ok) throw new Error(body.erro ?? 'Não foi possível abrir o pagamento. Tente de novo em instantes.')
  return { url: body.url ?? null, mensagem: body.mensagem }
}
