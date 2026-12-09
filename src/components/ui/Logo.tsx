import { useId } from 'react'
import { cn } from '@/lib/cn'

/** Poste de barbeiro: listras vermelho, branco e azul numa cápsula. */
export function Mark({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 14 24" className={cn('h-6 w-auto shrink-0', className)} aria-hidden="true">
      <defs>
        <clipPath id={`${id}-c`}>
          <rect x="1" y="1" width="12" height="22" rx="6" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect width="14" height="24" fill="#f5f5f5" />
        {[-24, -12, 0, 12, 24].map((y) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <path d="M-2 6 L16 -3 L16 0 L-2 9 Z" fill="#d92b34" />
            <path d="M-2 12 L16 3 L16 6 L-2 15 Z" fill="#2563eb" />
          </g>
        ))}
      </g>
      <rect x="1" y="1" width="12" height="22" rx="6" fill="none" stroke="#0a0a0b" strokeOpacity="0.25" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Mark />
      <span className="text-[1.1rem] font-extrabold">RéguaPro</span>
    </span>
  )
}
