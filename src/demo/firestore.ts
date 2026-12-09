// Substituto de 'firebase/firestore' no modo demonstração.
// Implementa só o que o RéguaPro usa, com o mesmo comportamento observável.

import { seed } from './seed'
import { carregar, db, latencia, salvar, Timestamp, type Data } from './store'

export { Timestamp }

carregar(seed)

// ---------- Referências ----------

const DB = { __db: true }

interface DocRef {
  type: 'document'
  path: string
  id: string
}
interface ColRef {
  type: 'collection'
  path: string
  id: string
}
type Op = '==' | '<' | '<=' | '>' | '>='
type Constraint = { kind: 'where'; field: string; op: Op; value: unknown } | { kind: 'orderBy'; field: string; dir: 'asc' | 'desc' } | { kind: 'limit'; n: number }
interface Query {
  type: 'query'
  path: string
  constraints: Constraint[]
}

export type DocumentData = Data
export type QueryDocumentSnapshot = ReturnType<typeof docSnap>
export type { Query, DocRef as DocumentReference, ColRef as CollectionReference }

export const initializeFirestore = () => DB
export const getFirestore = () => DB
export const persistentLocalCache = () => ({})
export const persistentMultipleTabManager = () => ({})

const autoId = () => Array.from({ length: 20 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 62)]).join('')
const lastSeg = (p: string) => p.slice(p.lastIndexOf('/') + 1)

export function collection(parent: unknown, ...segs: string[]): ColRef {
  const base = parent === DB ? '' : (parent as DocRef).path + '/'
  const path = base + segs.join('/')
  return { type: 'collection', path, id: lastSeg(path) }
}

export function doc(parent: unknown, ...segs: string[]): DocRef {
  if (parent === DB) {
    const path = segs.join('/')
    return { type: 'document', path, id: lastSeg(path) }
  }
  const col = parent as ColRef
  const path = col.path + '/' + (segs.length ? segs.join('/') : autoId())
  return { type: 'document', path, id: lastSeg(path) }
}

export const where = (field: string, op: Op, value: unknown): Constraint => ({ kind: 'where', field, op, value })
export const orderBy = (field: string, dir: 'asc' | 'desc' = 'asc'): Constraint => ({ kind: 'orderBy', field, dir })
export const limit = (n: number): Constraint => ({ kind: 'limit', n })
export const query = (ref: ColRef | Query, ...c: Constraint[]): Query => ({
  type: 'query',
  path: ref.path,
  constraints: [...(ref.type === 'query' ? ref.constraints : []), ...c],
})

// ---------- Leitura ----------

function docSnap(path: string) {
  const data = db.get(path)
  return {
    id: lastSeg(path),
    ref: { type: 'document', path, id: lastSeg(path) } as DocRef,
    exists: () => data !== undefined,
    data: (_opcoes?: unknown) => (data ? structuredCloneTs(data) : undefined) as Data,
  }
}

// structuredClone perde a classe Timestamp; copia preservando.
function structuredCloneTs<T>(v: T): T {
  if (v instanceof Timestamp) return v
  if (Array.isArray(v)) return v.map(structuredCloneTs) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, structuredCloneTs(x)])) as T
  return v
}

const cmp = (a: unknown, b: unknown) => {
  const x = a instanceof Timestamp ? a.toMillis() : a
  const y = b instanceof Timestamp ? b.toMillis() : b
  return (x as number) < (y as number) ? -1 : (x as number) > (y as number) ? 1 : 0
}

function runQuery(q: Query | ColRef) {
  const cons = q.type === 'query' ? q.constraints : []
  const prefix = q.path + '/'
  let paths = [...db.keys()].filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/'))
  for (const c of cons) {
    if (c.kind !== 'where') continue
    paths = paths.filter((p) => {
      const v = db.get(p)![c.field]
      if (v === undefined) return false
      const r = cmp(v, c.value)
      return c.op === '==' ? r === 0 : c.op === '<' ? r < 0 : c.op === '<=' ? r <= 0 : c.op === '>' ? r > 0 : r >= 0
    })
  }
  for (const c of [...cons].reverse()) {
    if (c.kind === 'orderBy') paths.sort((a, b) => cmp(db.get(a)![c.field], db.get(b)![c.field]) * (c.dir === 'desc' ? -1 : 1))
  }
  const lim = cons.find((c) => c.kind === 'limit') as { n: number } | undefined
  if (lim) paths = paths.slice(0, lim.n)
  const docs = paths.map(docSnap)
  return { docs, size: docs.length, empty: docs.length === 0 }
}

export async function getDoc(ref: DocRef) {
  await latencia(60)
  return docSnap(ref.path)
}

export async function getDocs(q: Query | ColRef) {
  await latencia()
  return runQuery(q)
}

type Listener = { target: DocRef | Query | ColRef; next: (s: unknown) => void }
const listeners = new Set<Listener>()

function emit(l: Listener) {
  l.next(l.target.type === 'document' ? docSnap(l.target.path) : runQuery(l.target))
}

export function onSnapshot(target: DocRef | Query | ColRef, next: (s: never) => void, _error?: (e: Error) => void) {
  const l: Listener = { target, next: next as (s: unknown) => void }
  listeners.add(l)
  setTimeout(() => listeners.has(l) && emit(l), 90)
  return () => {
    listeners.delete(l)
  }
}

// ---------- Escrita ----------

const SERVER_TS = { __sentinel: 'serverTimestamp' }
export const serverTimestamp = () => SERVER_TS
export const increment = (n: number) => ({ __sentinel: 'increment', n })

function resolve(novo: Data, antigo?: Data): Data {
  const out: Data = {}
  for (const [k, v] of Object.entries(novo)) {
    const s = v as { __sentinel?: string; n?: number }
    if (s?.__sentinel === 'serverTimestamp') out[k] = Timestamp.now()
    else if (s?.__sentinel === 'increment') out[k] = ((antigo?.[k] as number) ?? 0) + s.n!
    else out[k] = v
  }
  return out
}

type BatchOp = { kind: 'set'; ref: DocRef; data: Data } | { kind: 'update'; ref: DocRef; data: Data } | { kind: 'delete'; ref: DocRef }

function erro(code: string, message: string) {
  return Object.assign(new Error(message), { code })
}

function aplicar(ops: BatchOp[]) {
  const stage = new Map(db)
  for (const op of ops) {
    const atual = stage.get(op.ref.path)
    if (op.kind === 'set') {
      // Imita a regra do Firestore: um horário ocupado só pode ser criado uma vez.
      if (atual && op.ref.path.includes('/ocupados/')) throw erro('permission-denied', 'Missing or insufficient permissions.')
      stage.set(op.ref.path, resolve(op.data))
    } else if (op.kind === 'update') {
      if (!atual) throw erro('not-found', `No document to update: ${op.ref.path}`)
      stage.set(op.ref.path, { ...atual, ...resolve(op.data, atual) })
    } else {
      stage.delete(op.ref.path)
    }
  }
  db.clear()
  for (const [k, v] of stage) db.set(k, v)
  salvar()
  setTimeout(() => listeners.forEach(emit), 30)
}

export function writeBatch(_db?: unknown) {
  const ops: BatchOp[] = []
  return {
    set(ref: DocRef, data: Data) {
      ops.push({ kind: 'set', ref, data })
      return this
    },
    update(ref: DocRef, data: Data) {
      ops.push({ kind: 'update', ref, data })
      return this
    },
    delete(ref: DocRef) {
      ops.push({ kind: 'delete', ref })
      return this
    },
    async commit() {
      await latencia(180)
      aplicar(ops)
    },
  }
}

export async function setDoc(ref: DocRef, data: Data) {
  await writeBatch().set(ref, data).commit()
}
export async function updateDoc(ref: DocRef, data: Data) {
  await writeBatch().update(ref, data).commit()
}
export async function deleteDoc(ref: DocRef) {
  await writeBatch().delete(ref).commit()
}
export async function addDoc(col: ColRef, data: Data) {
  const ref = doc(col)
  await setDoc(ref, data)
  return ref
}
