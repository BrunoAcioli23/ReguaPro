import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { fromMin } from '@/lib/time'
import type { StatusAgendamento } from '@/lib/types'

export interface RulerItem {
  id: string
  inicioMin: number
  duracaoMin: number
  titulo: string
  detalhe?: string
  status: StatusAgendamento
  onClick?: () => void
  aside?: ReactNode
}

interface Props {
  inicioMin: number
  fimMin: number
  items: RulerItem[]
  pausa?: { inicioMin: number; fimMin: number } | null
  agoraMin?: number | null
  /** pixels por minuto */
  escala?: number
  animar?: boolean
  className?: string
}

const tone: Record<StatusAgendamento, string> = {
  pendente: 'border-info-fg bg-[#101a33] text-ink',
  confirmado: 'border-ink bg-raised text-ink',
  concluido: 'border-line-strong bg-surface text-muted',
  recusado: 'border-line bg-surface text-faint line-through',
  cancelado: 'border-line bg-surface text-faint line-through',
}

/**
 * Agenda do dia desenhada como uma régua: marca longa na hora cheia, média na meia hora, curta nos quartos.
 * A escala é real: a altura de cada bloco é a duração do serviço.
 */
export function DayRuler({ inicioMin, fimMin, items, pausa, agoraMin, escala = 1.6, animar, className }: Props) {
  const total = Math.max(fimMin - inicioMin, 60)
  const altura = total * escala
  const ticks: number[] = []
  for (let m = Math.ceil(inicioMin / 15) * 15; m <= fimMin; m += 15) ticks.push(m)
  const y = (m: number) => (m - inicioMin) * escala

  return (
    <div className={cn('relative flex', className)} style={{ height: altura + 12 }}>
      {/* Escala */}
      <div className="relative w-16 shrink-0" aria-hidden>
        {ticks.map((m, i) => {
          const hora = m % 60 === 0
          const meia = m % 30 === 0
          return (
            <div key={m} className="absolute right-0 flex items-center" style={{ top: y(m) + 6, transform: 'translateY(-50%)' }}>
              {hora && <span className="num mr-2 text-xs font-medium text-muted">{fromMin(m)}</span>}
              <span
                className={cn('block h-px origin-right bg-line-strong', hora ? 'w-4 bg-faint' : meia ? 'w-2.5' : 'w-1.5', animar && 'animate-draw')}
                style={animar ? ({ animationDelay: `${i * 18}ms` } as CSSProperties) : undefined}
              />
            </div>
          )
        })}
      </div>

      {/* Trilho */}
      <div className="relative flex-1 border-l border-line" style={{ marginTop: 6, height: altura }}>
        {ticks
          .filter((m) => m % 60 === 0)
          .map((m) => (
            <div key={m} className="absolute inset-x-0 h-px bg-line/60" style={{ top: y(m) }} aria-hidden />
          ))}

        {pausa && (
          <div
            className="absolute inset-x-0 flex items-center px-3 text-xs text-faint"
            style={{
              top: y(pausa.inicioMin),
              height: (pausa.fimMin - pausa.inicioMin) * escala,
              backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, rgb(77 62 50 / 0.35) 6px 7px)',
            }}
          >
            Pausa
          </div>
        )}

        {items.map((it, i) => {
          const h = Math.max(it.duracaoMin * escala - 3, 26)
          const compacto = h < 44
          const Tag = it.onClick ? 'button' : 'div'
          return (
            <Tag
              key={it.id}
              type={it.onClick ? 'button' : undefined}
              onClick={it.onClick}
              className={cn(
                'absolute left-2 right-2 flex items-start justify-between gap-3 overflow-hidden rounded-sm border-l-[3px] px-3 text-left transition-colors',
                compacto ? 'items-center py-0' : 'py-1.5',
                tone[it.status],
                it.onClick && 'hover:brightness-125',
                animar && 'animate-settle',
              )}
              style={{ top: y(it.inicioMin) + 1, height: h, ...(animar ? { animationDelay: `${500 + i * 120}ms` } : {}) }}
            >
              <span className={cn('min-w-0', compacto && 'flex items-baseline gap-2')}>
                <span className="block truncate text-sm font-semibold">{it.titulo}</span>
                {it.detalhe && <span className="block truncate text-xs text-muted">{it.detalhe}</span>}
              </span>
              {it.aside}
            </Tag>
          )
        })}

        {agoraMin != null && agoraMin >= inicioMin && agoraMin <= fimMin && (
          <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: y(agoraMin) }}>
            <span className="-ml-[5px] size-2.5 rounded-full bg-primary ring-2 ring-surface" />
            <span className="h-[2px] flex-1 bg-primary" />
            <span className="sr-only">Agora, {fromMin(agoraMin)}</span>
          </div>
        )}
      </div>
    </div>
  )
}
