import { useEffect } from 'react'
import { recomecar } from './store'

/** Faixa no topo lembrando que nada aqui vai para o Firebase. */
export default function DemoBanner() {
  // A sidebar do painel desconta a altura da faixa para o rodapé dela não ficar escondido.
  useEffect(() => {
    document.documentElement.style.setProperty('--faixa-topo', '2rem')
    return () => {
      document.documentElement.style.removeProperty('--faixa-topo')
    }
  }, [])
  return (
    <div data-demo-banner className="flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-info px-4 py-1.5 text-center text-[0.8rem] font-medium text-white">
      <span className="sm:hidden">Demonstração com dados fictícios.</span>
      <span className="max-sm:hidden">Modo demonstração: dados fictícios, salvos só neste navegador. Nada vai para o Firebase.</span>
      <button onClick={recomecar} className="font-bold underline underline-offset-2 hover:no-underline">
        Recomeçar
      </button>
    </div>
  )
}
