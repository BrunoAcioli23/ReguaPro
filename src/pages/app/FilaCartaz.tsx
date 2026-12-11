import { useMemo } from 'react'
import { renderSVG } from 'uqr'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui'
import { Mark } from '@/components/ui/Logo'
import { useShop } from '@/hooks/auth'
import { linkDaFila } from './Fila'

/** Folha A4 para deixar no balcão. Fundo branco: sai bem em qualquer impressora. */
export default function FilaCartaz() {
  const shop = useShop()
  const link = linkDaFila(shop.id)
  const qr = useMemo(() => renderSVG(link, { border: 0 }), [link])

  return (
    <div className="min-h-dvh bg-white text-black print:min-h-0">
      <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-3 print:hidden">
        <p className="text-sm text-neutral-600">Confira e imprima. No celular, use "Compartilhar" e depois "Imprimir".</p>
        <Button onClick={() => window.print()}>
          <Printer className="size-4" /> Imprimir
        </Button>
      </div>
      <main className="mx-auto flex max-w-[680px] flex-col items-center px-8 py-16 text-center print:py-8">
        <div className="listras h-3 w-full rounded-full" aria-hidden />
        <p className="mt-12 text-2xl font-semibold text-neutral-600">{shop.nome}</p>
        <h1 className="display mt-3 text-6xl">Entre na fila pelo celular</h1>
        <p className="mt-5 max-w-md text-xl text-neutral-600">Aponte a câmera para o código. Você vê quantas pessoas estão na sua frente e é avisado quando chegar a sua vez.</p>
        <div className="mt-12 w-80" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR code da fila" />
        <p className="mt-8 text-lg font-medium text-neutral-700">{link.replace(/^https?:\/\//, '')}</p>
        <div className="mt-14 flex items-center gap-2 text-neutral-500">
          <Mark className="size-5" /> <span className="font-semibold">RéguaPro</span>
        </div>
      </main>
    </div>
  )
}
