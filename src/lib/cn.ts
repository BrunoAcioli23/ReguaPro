import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Ensina ao tailwind-merge as cores e raios do tema, para `cn('bg-raised', 'bg-primary')` ficar só com o último.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      color: ['bg', 'surface', 'raised', 'line', 'line-strong', 'ink', 'muted', 'faint', 'primary', 'primary-hover', 'primary-fg', 'primary-soft', 'info', 'info-fg', 'info-soft', 'chart', 'danger', 'danger-soft'],
      radius: ['sm', 'md', 'lg'],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs))
