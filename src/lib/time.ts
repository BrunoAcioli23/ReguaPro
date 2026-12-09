import type { DiaSemana, HorarioDia } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const timeStr = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const fromDateKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}
export const fromMin = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes())
export const sameDay = (a: Date, b: Date) => dateKey(a) === dateKey(b)

export const combine = (day: Date, hhmm: string) => {
  const m = toMin(hhmm)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60)
}

export type Periodo = 'hoje' | 'semana' | 'mes' | 'ano'

export function rangeDoPeriodo(p: Periodo, now = new Date()): { inicio: Date; fim: Date } {
  const fim = endOfDay(now)
  switch (p) {
    case 'hoje':
      return { inicio: startOfDay(now), fim }
    case 'semana':
      return { inicio: startOfDay(addDays(now, -6)), fim }
    case 'mes':
      return { inicio: new Date(now.getFullYear(), now.getMonth(), 1), fim }
    case 'ano':
      return { inicio: new Date(now.getFullYear(), 0, 1), fim }
  }
}

const fDiaCurto = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
const fDiaLongo = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const fData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const fMes = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
const fMesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

const clean = (s: string) => s.replace(/\./g, '')
export const fmtDiaCurto = (d: Date) => clean(fDiaCurto.format(d))
export const fmtDiaLongo = (d: Date) => fDiaLongo.format(d)
export const fmtData = (d: Date) => fData.format(d)
export const fmtMes = (d: Date) => clean(fMes.format(d))
export const fmtMesAno = (d: Date) => fMesAno.format(d)
export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
export const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const

export function fmtQuando(d: Date, now = new Date()) {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000)
  const hora = timeStr(d)
  if (diff === 0) return `Hoje, ${hora}`
  if (diff === -1) return `Ontem, ${hora}`
  if (diff === 1) return `Amanhã, ${hora}`
  return `${fmtDiaCurto(d)}, ${hora}`
}

export const slotId = (dia: string, hora: string) => `${dia}_${hora.replace(':', '')}`

export const DIAS: DiaSemana[] = [0, 1, 2, 3, 4, 5, 6]

export function horariosPadrao(): Record<DiaSemana, HorarioDia> {
  const util = { aberto: true, inicio: '09:00', fim: '19:00', pausa: true, pausaInicio: '12:00', pausaFim: '13:00' }
  return {
    0: { ...util, aberto: false, pausa: false },
    1: { ...util },
    2: { ...util },
    3: { ...util },
    4: { ...util },
    5: { ...util },
    6: { ...util, fim: '17:00', pausa: false },
  }
}

/** Horários de início possíveis num dia, respeitando expediente, pausa e o relógio. */
export function gerarSlots(h: HorarioDia | undefined, intervalo: number, dia: Date, now = new Date()): string[] {
  if (!h?.aberto || intervalo <= 0) return []
  const ini = toMin(h.inicio)
  const fim = toMin(h.fim)
  const pIni = h.pausa ? toMin(h.pausaInicio) : -1
  const pFim = h.pausa ? toMin(h.pausaFim) : -1
  const hoje = sameDay(dia, now)
  const agora = now.getHours() * 60 + now.getMinutes()
  const out: string[] = []
  for (let m = ini; m + intervalo <= fim; m += intervalo) {
    if (h.pausa && m < pFim && m + intervalo > pIni) continue
    if (hoje && m <= agora + 15) continue
    out.push(fromMin(m))
  }
  return out
}

/** "agora", "há 8 min", "há 1h05" */
export function haQuanto(d: Date | null | undefined, now = new Date()) {
  if (!d) return 'agora'
  const min = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 60000))
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  return `há ${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`
}

/** "uns 15 min", "1h30" */
export function duracaoAprox(min: number) {
  if (min < 60) return `${Math.max(5, Math.round(min / 5) * 5)} min`
  const h = Math.floor(min / 60)
  const m = Math.round((min % 60) / 5) * 5
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}
