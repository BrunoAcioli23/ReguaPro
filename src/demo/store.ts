// Modo demonstração: um "banco" em memória, salvo no localStorage deste navegador.
// Só é usado com `npm run demo` (o vite.config troca os módulos do Firebase por estes).

export class Timestamp {
  constructor(
    readonly seconds: number,
    readonly nanoseconds: number,
  ) {}
  static fromDate(d: Date) {
    return Timestamp.fromMillis(d.getTime())
  }
  static fromMillis(ms: number) {
    return new Timestamp(Math.floor(ms / 1000), (ms % 1000) * 1e6)
  }
  static now() {
    return Timestamp.fromMillis(Date.now())
  }
  toMillis() {
    return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6)
  }
  toDate() {
    return new Date(this.toMillis())
  }
  isEqual(o: Timestamp) {
    return o.toMillis() === this.toMillis()
  }
  valueOf() {
    return String(this.toMillis()).padStart(15, '0')
  }
}

export type Data = Record<string, unknown>

const KEY = 'reguapro:demo:db:v3'
const AUTH_KEY = 'reguapro:demo:auth:v2'

function encode(v: unknown): unknown {
  if (v instanceof Timestamp) return { __ts: v.toMillis() }
  if (Array.isArray(v)) return v.map(encode)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)]))
  return v
}
function decode(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(decode)
  if (v && typeof v === 'object') {
    if ('__ts' in v) return Timestamp.fromMillis((v as { __ts: number }).__ts)
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]))
  }
  return v
}

export const db = new Map<string, Data>()
let carregado = false

export function carregar(seed: () => Map<string, Data>) {
  if (carregado) return
  carregado = true
  const raw = localStorage.getItem(KEY)
  if (raw) {
    try {
      for (const [k, v] of Object.entries(JSON.parse(raw))) db.set(k, decode(v) as Data)
      return
    } catch {
      /* dados corrompidos: gera de novo */
    }
  }
  for (const [k, v] of seed()) db.set(k, v)
  salvar()
}

export function salvar() {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...db].map(([k, v]) => [k, encode(v)]))))
  } catch {
    // Cota do localStorage cheia (ex.: logo grande). Continua funcionando em memória.
  }
}

export function recomecar() {
  localStorage.removeItem(KEY)
  localStorage.removeItem(AUTH_KEY)
  location.assign('/painel')
}

export const authStorage = {
  ler: () => {
    const raw = localStorage.getItem(AUTH_KEY)
    return raw === null ? undefined : (JSON.parse(raw) as { uid: string; email: string; displayName: string | null; emailVerified?: boolean } | null)
  },
  gravar: (u: unknown) => localStorage.setItem(AUTH_KEY, JSON.stringify(u)),
}

/** Pequena espera para a interface se comportar como com rede de verdade (spinners, estados de carregando). */
export const latencia = (ms = 120) => new Promise((r) => setTimeout(r, ms))
