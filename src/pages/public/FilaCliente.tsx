import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { onSnapshot } from 'firebase/firestore'
import { BellRing, MapPin, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { PublicHeader } from '@/components/app/PublicHeader'
import { Avatar, Button, ButtonLink, Empty, Field, FullPageSpinner, Input } from '@/components/ui'
import { entrarNaFila, sairDaFila } from '@/data/fila'
import { shopRef } from '@/data/refs'
import { useFilaPublica } from '@/hooks/useFila'
import { cn } from '@/lib/cn'
import { phoneMask, whatsappLink } from '@/lib/format'
import { esquecerMeuLugar, guardarMeuLugar, lerMeuLugar, type MeuLugar } from '@/lib/meuLugarNaFila'
import { guardarEu, lerEu } from '@/lib/meusAgendamentos'
import { duracaoAprox } from '@/lib/time'
import type { Estabelecimento } from '@/lib/types'

const ordinal = (n: number) => `${n}º`

/** Aviso de "é a sua vez": vibra, faz um bipe e muda o título da aba. */
function avisar(audio: AudioContext | null) {
  navigator.vibrate?.([400, 150, 400, 150, 400])
  document.title = 'É a sua vez! · RéguaPro'
  try {
    if (!audio) return
    for (const [i, f] of [880, 1175].entries()) {
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.25, audio.currentTime + i * 0.25)
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.25 + 0.22)
      o.connect(g).connect(audio.destination)
      o.start(audio.currentTime + i * 0.25)
      o.stop(audio.currentTime + i * 0.25 + 0.25)
    }
  } catch {
    /* navegador sem áudio: a vibração e o título bastam */
  }
}

export default function FilaCliente() {
  const { id = '' } = useParams()
  const [shop, setShop] = useState<Estabelecimento | null | undefined>(undefined)
  const fila = useFilaPublica(shop ? id : null)
  const [lugar, setLugar] = useState<MeuLugar | null>(() => lerMeuLugar(id))
  const eu = lerEu()
  const [nome, setNome] = useState(eu.nome)
  const [tel, setTel] = useState(eu.telefone)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const jaAvisou = useRef(false)

  // Perfil ao vivo: se a barbearia fechar a fila, a tela muda na hora.
  useEffect(
    () =>
      onSnapshot(
        shopRef(id),
        (s) => setShop(s.exists() ? ({ id: s.id, ...s.data() } as Estabelecimento) : null),
        () => setShop(null),
      ),
    [id],
  )

  const meu = lugar ? fila.todos.find((f) => f.id === lugar.id) : undefined
  const posicao = meu?.status === 'aguardando' ? fila.aguardando.findIndex((f) => f.id === meu.id) + 1 : 0
  const tempo = shop?.tempoMedioMin ?? 30
  const chamado = meu?.status === 'chamado'
  // Lugar guardado mas já resolvido (atendido, saiu, ou de outro dia).
  const encerrado = !!lugar && !fila.loading && (!meu || meu.status === 'atendido' || meu.status === 'saiu')

  useEffect(() => {
    if (chamado && !jaAvisou.current) {
      jaAvisou.current = true
      avisar(audio.current)
    }
    if (!chamado) {
      jaAvisou.current = false
      document.title = 'Fila · RéguaPro'
    }
  }, [chamado])

  async function entrar(e: FormEvent) {
    e.preventDefault()
    if (nome.trim().length < 2) return setErro('Escreva seu nome para a barbearia te chamar.')
    setErro(null)
    setEnviando(true)
    // Criado no toque do botão: o navegador só libera som depois de uma ação da pessoa.
    try {
      audio.current ??= new AudioContext()
    } catch {
      /* sem áudio */
    }
    try {
      const r = await entrarNaFila(id, nome, tel)
      const l = { ...r, nome: nome.trim() }
      guardarMeuLugar(id, l)
      guardarEu(nome.trim(), tel)
      setLugar(l)
    } catch (err) {
      console.error(err)
      setErro('Não foi possível entrar na fila. Ela pode ter acabado de fechar.')
    } finally {
      setEnviando(false)
    }
  }

  async function sair() {
    if (!lugar) return
    try {
      await sairDaFila(id, lugar.id, lugar.token)
    } catch {
      // Se a barbearia já chamou ou tirou a pessoa, a atualização na tela resolve. Senão, ela continua na fila.
      toast.error('Não foi possível sair da fila. Confira sua internet e tente de novo.')
      return
    }
    esquecerMeuLugar(id)
    setLugar(null)
    toast.success('Você saiu da fila.')
  }

  function novaVez() {
    esquecerMeuLugar(id)
    setLugar(null)
  }

  if (shop === undefined) return <FullPageSpinner />
  if (shop === null)
    return (
      <div className="min-h-dvh">
        <PublicHeader />
        <Empty title="Barbearia não encontrada" action={<ButtonLink to="/agendar">Procurar barbearia</ButtonLink>}>
          Confira se o link ou QR code está certo.
        </Empty>
      </div>
    )

  const aguardando = fila.aguardando.length

  return (
    <div className={cn('min-h-dvh transition-colors', chamado && 'bg-primary')}>
      {!chamado && <PublicHeader />}
      <main className="mx-auto max-w-md px-5 pb-16 pt-6">
        {!chamado && (
          <div className="flex items-center gap-3">
            <Avatar nome={shop.nome} src={shop.logoUrl} className="size-12" />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold">{shop.nome}</h1>
              {(shop.endereco || shop.cidade) && (
                <p className="flex items-center gap-1 truncate text-sm text-muted">
                  <MapPin className="size-3.5 shrink-0" aria-hidden /> {[shop.endereco, shop.cidade].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
          </div>
        )}

        {chamado ? (
          // A vez chegou: tela inteira vermelha, impossível não ver.
          <div className="flex min-h-[80dvh] flex-col items-center justify-center text-center text-white" role="alert">
            <BellRing className="size-14 animate-bounce" aria-hidden />
            <h2 className="display mt-6 text-5xl">É a sua vez!</h2>
            <p className="mt-4 text-xl text-white/85">{lugar?.nome.split(' ')[0]}, pode ir até a cadeira.</p>
            <p className="mt-10 text-sm text-white/70">{shop.nome}</p>
          </div>
        ) : lugar && meu?.status === 'aguardando' ? (
          <section className="mt-10 text-center" aria-live="polite">
            <p className="text-muted">{lugar.nome.split(' ')[0]}, você é o</p>
            <p className="num display mt-1 text-[7rem] leading-none">{ordinal(posicao)}</p>
            <p className="mt-3 text-lg">{posicao === 1 ? 'Você é o próximo.' : `${posicao - 1} na sua frente.`}</p>
            <p className="mt-1 text-muted">{posicao === 1 ? 'Fique por perto.' : `Espera de uns ${duracaoAprox((posicao - 1) * tempo)}.`}</p>
            <div className="mt-10 rounded-md border border-info/40 bg-info-soft px-4 py-3 text-left text-sm">
              Deixe esta página aberta. Quando chegar sua vez a tela fica vermelha e o celular vibra.
            </div>
            <Button variant="ghost" className="mt-8" onClick={sair}>
              Sair da fila
            </Button>
          </section>
        ) : encerrado ? (
          <section className="mt-12 text-center">
            <h2 className="display text-3xl">{meu?.status === 'atendido' ? 'Atendimento feito.' : 'Você não está mais na fila.'}</h2>
            <p className="mt-3 text-muted">{meu?.status === 'atendido' ? 'Valeu pela visita!' : 'Se quiser, entre de novo.'}</p>
            <Button className="mt-8" onClick={novaVez}>
              Entrar na fila de novo
            </Button>
          </section>
        ) : lugar && fila.loading ? (
          <div className="mt-16 text-center text-muted">Procurando seu lugar na fila…</div>
        ) : (
          <>
            <section className="mt-10 rounded-lg border border-line bg-surface p-6 text-center">
              <p className="num display text-[5.5rem] leading-none">{fila.loading ? '–' : aguardando}</p>
              <p className="mt-2 text-lg">{aguardando === 1 ? 'pessoa aguardando' : 'pessoas aguardando'}</p>
              {!fila.loading && shop.filaAberta && (
                <p className="mt-1 text-muted">{aguardando === 0 ? 'Sem espera agora.' : `Espera de uns ${duracaoAprox(aguardando * tempo)}.`}</p>
              )}
            </section>

            {shop.filaAberta ? (
              <form onSubmit={entrar} className="mt-8 flex flex-col gap-4">
                <Field label="Seu nome">{(fid) => <Input id={fid} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />}</Field>
                <Field label="WhatsApp (opcional)" hint="Se quiser que a barbearia te chame por mensagem.">
                  {(fid) => <Input id={fid} type="tel" inputMode="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(phoneMask(e.target.value))} placeholder="(11) 90000-0000" />}
                </Field>
                {erro && (
                  <p role="alert" className="text-sm text-danger">
                    {erro}
                  </p>
                )}
                <Button type="submit" size="lg" loading={enviando}>
                  Entrar na fila
                </Button>
              </form>
            ) : (
              <div className="mt-8 rounded-md border border-line p-5 text-center">
                <p className="font-semibold">A fila está fechada agora.</p>
                <p className="mt-1 text-sm text-muted">Quando a barbearia abrir, você consegue entrar por esta mesma página.</p>
                {shop.telefone && (
                  <a href={whatsappLink(shop.telefone)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm text-info-fg hover:underline">
                    <MessageCircle className="size-4" /> Falar no WhatsApp
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
