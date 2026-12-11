// Testes das regras do Firestore. Rodam no emulador (precisa de Java): npm run test:regras
// No GitHub Actions rodam a cada push (.github/workflows/regras.yml).
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, describe, test } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, collection, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore'

const DIA = 86_400_000
const ADMIN = 'brunoeffore@outlook.com'
let env

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-reguapro', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
after(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const dono = (uid = 'dono', verificado = true) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: verificado }).firestore()
const admin = (verificado = true) => env.authenticatedContext('admin', { email: ADMIN, email_verified: verificado }).firestore()
const anonimo = () => env.unauthenticatedContext().firestore()

const perfil = (extra = {}) => ({
  nome: 'Barbearia', nomeBusca: 'barbearia', proprietario: 'Zé', telefone: '', endereco: '', cidade: '', logoUrl: '',
  plano: 'platinum', agendamentoOnline: false, intervaloMin: 30, filaAberta: true, tempoMedioMin: 30, horarios: {}, ...extra,
})

/** Prepara dados sem passar pelas regras. assinatura: null = barbearia antiga, sem assinatura. */
async function semear({ uid = 'dono', plano = 'platinum', assinatura = { status: 'ativa', dias: 10 }, shop = {} } = {}) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'estabelecimentos', uid), perfil({ plano, ...shop }))
    await setDoc(doc(db, 'estabelecimentos', uid, 'clientes', 'c1'), { nome: 'Cliente' })
    if (assinatura) await setDoc(doc(db, 'assinaturas', uid), { plano, status: assinatura.status, venceEm: Timestamp.fromMillis(Date.now() + assinatura.dias * DIA) })
  })
}

function cadastro(db, uid, { dias = 7, status = 'teste', plano = 'platinum' } = {}) {
  const b = writeBatch(db)
  b.set(doc(db, 'assinaturas', uid), { plano, status, venceEm: Timestamp.fromMillis(Date.now() + dias * DIA - 3_600_000), criadoEm: serverTimestamp() })
  b.set(doc(db, 'estabelecimentos', uid), perfil({ plano, agendamentoOnline: false }))
  return b.commit()
}

describe('cadastro', () => {
  test('com e-mail confirmado cria barbearia e teste de 7 dias', () => assertSucceeds(cadastro(dono('novo'), 'novo')))
  test('sem e-mail confirmado não cria', () => assertFails(cadastro(dono('novo', false), 'novo')))
  test('teste de 30 dias é recusado', () => assertFails(cadastro(dono('novo'), 'novo', { dias: 30 })))
  test('não nasce como assinatura ativa', () => assertFails(cadastro(dono('novo'), 'novo', { status: 'ativa' })))
  test('barbearia sem assinatura junto é recusada', () => assertFails(setDoc(doc(dono('novo'), 'estabelecimentos', 'novo'), perfil())))
  test('não cria barbearia em nome de outra pessoa', () => assertFails(cadastro(dono('intruso'), 'novo')))
})

describe('plano e assinatura', () => {
  test('dono não muda o próprio plano', async () => {
    await semear({ plano: 'inicial' })
    await assertFails(updateDoc(doc(dono(), 'estabelecimentos', 'dono'), { plano: 'empresarial' }))
  })
  test('dono não liga a agenda no plano Inicial', async () => {
    await semear({ plano: 'inicial' })
    await assertFails(updateDoc(doc(dono(), 'estabelecimentos', 'dono'), { agendamentoOnline: true }))
  })
  test('dono edita o perfil', async () => {
    await semear()
    await assertSucceeds(updateDoc(doc(dono(), 'estabelecimentos', 'dono'), { nome: 'Novo nome', nomeBusca: 'novo nome', filaAberta: false }))
  })
  test('dono não inventa campo novo no perfil', async () => {
    await semear()
    await assertFails(updateDoc(doc(dono(), 'estabelecimentos', 'dono'), { vip: true }))
  })
  test('dono lê a própria assinatura, mas não altera', async () => {
    await semear()
    await assertSucceeds(getDoc(doc(dono(), 'assinaturas', 'dono')))
    await assertFails(updateDoc(doc(dono(), 'assinaturas', 'dono'), { venceEm: Timestamp.fromMillis(Date.now() + 999 * DIA) }))
  })
  test('outra barbearia não lê assinatura nem clientes alheios', async () => {
    await semear()
    await assertFails(getDoc(doc(dono('outro'), 'assinaturas', 'dono')))
    await assertFails(getDoc(doc(dono('outro'), 'estabelecimentos', 'dono', 'clientes', 'c1')))
  })
})

describe('vencida ou bloqueada', () => {
  test('vencida: lê, mas não grava', async () => {
    await semear({ assinatura: { status: 'teste', dias: -1 } })
    await assertSucceeds(getDoc(doc(dono(), 'estabelecimentos', 'dono', 'clientes', 'c1')))
    await assertFails(setDoc(doc(dono(), 'estabelecimentos', 'dono', 'clientes', 'c2'), { nome: 'X' }))
  })
  test('bloqueada: não grava mesmo dentro do prazo', async () => {
    await semear({ assinatura: { status: 'bloqueada', dias: 10 } })
    await assertFails(setDoc(doc(dono(), 'estabelecimentos', 'dono', 'clientes', 'c2'), { nome: 'X' }))
  })
  test('em dia: grava', async () => {
    await semear()
    await assertSucceeds(setDoc(doc(dono(), 'estabelecimentos', 'dono', 'clientes', 'c2'), { nome: 'X' }))
  })
  test('barbearia antiga, sem assinatura: grava', async () => {
    await semear({ assinatura: null })
    await assertSucceeds(setDoc(doc(dono(), 'estabelecimentos', 'dono', 'clientes', 'c2'), { nome: 'X' }))
  })
})

describe('fila pública', () => {
  const entrar = (db) => {
    const b = writeBatch(db)
    b.set(doc(db, 'estabelecimentos', 'dono', 'fila', 'f1'), { nome: 'Lucas', telefone: '', token: 'x'.repeat(24), entrouEm: serverTimestamp() })
    b.set(doc(db, 'estabelecimentos', 'dono', 'filaPublica', 'f1'), { status: 'aguardando', entrouEm: serverTimestamp() })
    return b.commit()
  }
  test('cliente entra quando a barbearia está em dia', async () => {
    await semear()
    await assertSucceeds(entrar(anonimo()))
  })
  test('cliente não entra quando a barbearia venceu', async () => {
    await semear({ assinatura: { status: 'ativa', dias: -2 } })
    await assertFails(entrar(anonimo()))
  })
  test('cliente não lê nome e telefone da fila', async () => {
    await semear()
    await assertFails(getDoc(doc(anonimo(), 'estabelecimentos', 'dono', 'fila', 'f1')))
  })
})

describe('administrador', () => {
  test('lista e altera assinaturas', async () => {
    await semear()
    await assertSucceeds(getDocs(collection(admin(), 'assinaturas')))
    await assertSucceeds(updateDoc(doc(admin(), 'assinaturas', 'dono'), { status: 'bloqueada' }))
    await assertSucceeds(updateDoc(doc(admin(), 'estabelecimentos', 'dono'), { plano: 'empresarial' }))
  })
  test('com e-mail não confirmado não é administrador', async () => {
    await semear()
    await assertFails(getDocs(collection(admin(false), 'assinaturas')))
  })
  test('não lê os clientes das barbearias', async () => {
    await semear()
    await assertFails(getDoc(doc(admin(), 'estabelecimentos', 'dono', 'clientes', 'c1')))
  })
  test('dono comum não lista assinaturas', async () => {
    await semear()
    await assertFails(getDocs(collection(dono(), 'assinaturas')))
  })
})
