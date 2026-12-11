import { cn } from '@/lib/cn'

/** Desenho da marca em 100x100: a maquininha de contorno com o R dentro, sem o fundo. */
export const MARCA_SVG = `<g transform="rotate(-14 50 54)">
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${(31.6 + i * 5.4).toFixed(1)}" y="13" width="3" height="8" rx=".8" fill="#f5f5f5"/>`).join('')}
  <rect x="31.75" y="21.75" width="36.5" height="9" rx="2" fill="none" stroke="#f5f5f5" stroke-width="3.5"/>
  <rect x="30" y="30" width="40" height="4.4" fill="#d92b34"/>
  <path d="M32.9,34.4 H67.1 L61.8,83.6 Q61,89.2 55.4,89.2 H44.6 Q39,89.2 38.2,83.6 Z" fill="none" stroke="#f5f5f5" stroke-width="3.5"/>
  <path fill="#f5f5f5" d="M41.39 74V52.17H50.79Q53.22 52.17 55.05 53.06Q56.87 53.95 57.89 55.61Q58.91 57.27 58.91 59.59Q58.91 61.93 57.87 63.54Q56.83 65.15 54.95 65.97Q53.08 66.79 50.59 66.79H44.96V62.19H49.38Q50.44 62.19 51.19 61.93Q51.93 61.67 52.33 61.09Q52.72 60.52 52.72 59.59Q52.72 58.65 52.33 58.06Q51.93 57.48 51.19 57.2Q50.44 56.92 49.38 56.92H47.3V74ZM53.19 74 47.86 63.98H54.16L59.64 74Z"/>
</g>`

/** Ícone do RéguaPro: a maquininha com o R, num quadrado escuro de cantos arredondados. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn('size-6 shrink-0', className)}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<rect width="100" height="100" rx="24" fill="#0a0a0b"/>${MARCA_SVG}` }}
    />
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Mark className="size-7" />
      <span className="text-[1.1rem] font-extrabold">RéguaPro</span>
    </span>
  )
}
