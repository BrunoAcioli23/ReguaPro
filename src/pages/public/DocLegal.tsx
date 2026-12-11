import type { ReactNode } from 'react'
import { PublicHeader } from '@/components/app/PublicHeader'
import { contatoLink } from '@/lib/config'

/** Moldura das páginas de termos e privacidade. */
export function DocLegal({ titulo, atualizado, children }: { titulo: string; atualizado: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <PublicHeader minimal />
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-10 sm:px-8">
        <h1 className="display text-3xl sm:text-4xl">{titulo}</h1>
        <p className="mt-2 text-sm text-faint">Atualizado em {atualizado}</p>
        <div className="mt-10 space-y-8 leading-relaxed text-muted [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3 [&_strong]:text-ink [&_ul]:mt-2 [&_ul]:space-y-1">
          {children}
        </div>
      </main>
    </div>
  )
}

export function Contato({ children = 'pelo WhatsApp' }: { children?: ReactNode }) {
  return (
    <a href={contatoLink('Olá! Tenho uma dúvida sobre os termos ou a privacidade do RéguaPro.')} target="_blank" rel="noreferrer" className="text-ink underline">
      {children}
    </a>
  )
}
