import { useEffect, useRef, useState } from 'react'
import { money, moneyCompact } from '@/lib/format'

export interface Bucket {
  key: string
  label: string // rótulo do eixo
  detalhe: string // rótulo do tooltip
  valor: number
  qtd: number
}

const H = 220
const PAD = { top: 12, right: 8, bottom: 26, left: 52 }

function niceMax(v: number) {
  if (v <= 0) return 100
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return nice * exp
}

/** Barras de faturamento: uma série, uma cor. Passe o mouse ou o foco numa coluna para ver o valor. */
export function RevenueBars({ data, titulo }: { data: Bucket[]; titulo: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  const [tabela, setTabela] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e!.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const max = niceMax(Math.max(...data.map((d) => d.valor), 0))
  const ticks = [0, max / 2, max]
  const innerW = w - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const band = innerW / Math.max(data.length, 1)
  const barW = Math.min(24, Math.max(3, band - 2))
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH
  // Rótulos do eixo X sem colidir: mostra um a cada N.
  const step = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 44)))
  const melhor = data.reduce((m, d, i) => (d.valor > (data[m]?.valor ?? 0) ? i : m), 0)

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 className="text-sm font-medium text-muted">{titulo}</h3>
        <button type="button" onClick={() => setTabela((t) => !t)} className="text-xs text-faint underline-offset-2 hover:text-ink hover:underline">
          {tabela ? 'Ver gráfico' : 'Ver como tabela'}
        </button>
      </div>

      {tabela ? (
        <div className="max-h-[220px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface text-left text-xs text-faint">
              <tr>
                <th className="py-1.5 font-medium">Período</th>
                <th className="py-1.5 text-right font-medium">Atendimentos</th>
                <th className="py-1.5 text-right font-medium">Faturamento</th>
              </tr>
            </thead>
            <tbody className="num divide-y divide-line">
              {data.map((d) => (
                <tr key={d.key}>
                  <td className="py-1.5 text-muted">{d.detalhe}</td>
                  <td className="py-1.5 text-right">{d.qtd}</td>
                  <td className="py-1.5 text-right">{money(d.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
          <svg width={w} height={H} role="img" aria-label={`${titulo}. Maior valor: ${data[melhor]?.detalhe}, ${money(data[melhor]?.valor ?? 0)}.`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeWidth={1} />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-faint text-[11px]">
                  {moneyCompact(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = PAD.left + band * i + band / 2
              const top = y(d.valor)
              const h = PAD.top + innerH - top
              const r = Math.min(4, h, barW / 2)
              const x0 = cx - barW / 2
              const base = PAD.top + innerH
              return (
                <g key={d.key}>
                  {d.valor > 0 && (
                    <path
                      d={`M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${base} Z`}
                      fill="var(--color-chart)"
                      opacity={hover === null || hover === i ? 1 : 0.45}
                    />
                  )}
                  {i % step === 0 && (
                    <text x={cx} y={H - 8} textAnchor="middle" className="fill-faint text-[11px]">
                      {d.label}
                    </text>
                  )}
                  {/* Área de toque maior que a barra */}
                  <rect
                    x={PAD.left + band * i}
                    y={PAD.top}
                    width={band}
                    height={innerH}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${d.detalhe}: ${money(d.valor)}, ${d.qtd} atendimentos`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="outline-none"
                  />
                </g>
              )
            })}
          </svg>
          {hover !== null && data[hover] && (
            <div
              className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 rounded-sm border border-line-strong bg-raised px-3 py-2 text-sm shadow-xl"
              style={{
                left: Math.min(Math.max(PAD.left + band * hover + band / 2, 80), w - 80),
                top: Math.max(0, y(data[hover].valor) - 64),
              }}
            >
              <p className="text-xs text-muted">{data[hover].detalhe}</p>
              <p className="num font-semibold">{money(data[hover].valor)}</p>
              <p className="num text-xs text-faint">{data[hover].qtd} atendimentos</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
