import { serverTimestamp, setDoc, updateDoc, writeBatch, doc } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '@/lib/firebase'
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

export async function enviarLogo(uid: string, file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (JPG ou PNG).')
  if (file.size > 2 * 1024 * 1024) throw new Error('A imagem passa de 2 MB. Use uma menor.')
  const r = ref(storage, `logos/${uid}/logo`)
  await uploadBytes(r, file, { contentType: file.type, cacheControl: 'public,max-age=3600' })
  const url = await getDownloadURL(r)
  await updateDoc(shopRef(uid), { logoUrl: url })
  return url
}
