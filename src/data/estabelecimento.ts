import { serverTimestamp, setDoc, updateDoc, writeBatch, doc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { normalize } from '@/lib/format'
import { horariosPadrao } from '@/lib/time'
import type { Estabelecimento, PlanoId } from '@/lib/types'
import { shopRef, sub } from './refs'

const SERVICOS_INICIAIS = [
  { nome: 'Corte', preco: 40, duracaoMin: 30 },
  { nome: 'Barba', preco: 30, duracaoMin: 30 },
  { nome: 'Corte e barba', preco: 65, duracaoMin: 60 },
  { nome: 'Pezinho', preco: 15, duracaoMin: 15 },
]

export async function criarEstabelecimento(uid: string, dados: { nome: string; proprietario: string; plano: PlanoId }) {
  await setDoc(shopRef(uid), {
    nome: dados.nome.trim(),
    nomeBusca: normalize(dados.nome),
    proprietario: dados.proprietario.trim(),
    telefone: '',
    endereco: '',
    cidade: '',
    logoUrl: '',
    plano: dados.plano,
    agendamentoOnline: false,
    intervaloMin: 30,
    filaAberta: false,
    tempoMedioMin: 30,
    horarios: horariosPadrao(),
    criadoEm: serverTimestamp(),
  })
  const batch = writeBatch(db)
  for (const s of SERVICOS_INICIAIS) batch.set(doc(sub(uid, 'servicos')), s)
  await batch.commit()
}

export async function atualizarEstabelecimento(uid: string, patch: Partial<Omit<Estabelecimento, 'id'>>) {
  const data: Record<string, unknown> = { ...patch }
  if (patch.nome !== undefined) data.nomeBusca = normalize(patch.nome)
  if (patch.plano === 'inicial') data.agendamentoOnline = false
  await updateDoc(shopRef(uid), data)
}

/**
 * O logo fica no próprio documento da barbearia, como imagem pequena (256 px, uns 10 a 40 KB).
 * Assim o projeto não precisa do Firebase Storage, que exige o plano pago em projetos novos.
 */
export async function enviarLogo(uid: string, file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (JPG ou PNG).')
  if (file.size > 15 * 1024 * 1024) throw new Error('A imagem passa de 15 MB. Use uma menor.')
  const logo = await reduzirLogo(file)
  await updateDoc(shopRef(uid), { logoUrl: logo })
  return logo
}

const LADO = 256
const MAX_CHARS = 150_000 // as regras do Firestore recusam acima de 200 mil

/** Encaixa a imagem num quadrado de 256 px sem cortar (sobra margem transparente) e devolve um data URL. */
async function reduzirLogo(file: File) {
  let img: ImageBitmap
  try {
    img = await createImageBitmap(file)
  } catch {
    throw new Error('Não foi possível abrir essa imagem. Tente um JPG ou PNG.')
  }
  const escala = Math.min(LADO / img.width, LADO / img.height, 1)
  const w = Math.round(img.width * escala)
  const h = Math.round(img.height * escala)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.max(w, h)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const desenhar = () => ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
  desenhar()

  // WebP mantém a transparência e é pequeno. Navegadores sem WebP devolvem PNG.
  let url = canvas.toDataURL('image/webp', 0.85)
  if (url.length > MAX_CHARS || !url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png')
  if (url.length > MAX_CHARS) {
    // Último recurso: JPEG com o fundo escuro do app no lugar da transparência.
    ctx.fillStyle = '#1c1c1f'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    desenhar()
    url = canvas.toDataURL('image/jpeg', 0.8)
  }
  img.close()
  if (url.length > MAX_CHARS) throw new Error('Não foi possível reduzir essa imagem. Tente outra.')
  return url
}
