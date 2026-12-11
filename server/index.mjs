// Servidor de pagamentos do RéguaPro (Asaas). Roda na VPS, atrás de um proxy com HTTPS.
//
//   POST /assinar          a barbearia logada pede a assinatura de um plano; devolve o link da cobrança
//   POST /asaas/webhook    o Asaas avisa pagamentos; libera, atrasa ou cancela a assinatura no Firestore
//   GET  /saude            para monitorar
//
// Configuração por variáveis de ambiente (ver .env.exemplo). A chave do Asaas e a conta de serviço do
// Firebase só existem aqui: o navegador nunca as vê.

import http from 'node:http'
import { timingSafeEqual } from 'node:crypto'
import { initializeApp, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore'

const env = process.env
const PORT = Number(env.PORT ?? 8787)
const ASAAS_URL = (env.ASAAS_URL ?? 'https://api-sandbox.asaas.com/v3').replace(/\/$/, '')
const ASAAS_API_KEY = env.ASAAS_API_KEY ?? ''
const ASAAS_WEBHOOK_TOKEN = env.ASAAS_WEBHOOK_TOKEN ?? ''
const ORIGENS = (env.ALLOWED_ORIGINS ?? 'https://reguapro.efforedevelopment.com.br').split(',').map((s) => s.trim())
/** Dias depois do vencimento em que o painel ainda fica liberado (tempo para o Pix ou boleto compensar). */
const TOLERANCIA_DIAS = Number(env.TOLERANCIA_DIAS ?? 3)
/** Grupo de clientes no Asaas: separa o RéguaPro dos outros projetos da mesma conta (filtro "grupo" nas cobranças). */
const GRUPO = env.ASAAS_GRUPO ?? 'RéguaPro'

for (const [k, v] of Object.entries({ ASAAS_API_KEY, ASAAS_WEBHOOK_TOKEN })) if (!v) throw new Error(`Falta a variável ${k}`)

// Preços valem daqui, não do navegador. Mesmos de src/lib/plans.ts.
const PLANOS = {
  inicial: { nome: 'Inicial', preco: 34.9 },
  platinum: { nome: 'Platinum', preco: 69.9 },
  empresarial: { nome: 'Empresarial', preco: 139.9 },
}

initializeApp({ credential: applicationDefault() })
const db = getFirestore()
const authAdmin = getAuth()

// ---------- utilidades ----------

const log = (...a) => console.log(new Date().toISOString(), ...a)

class Erro extends Error {
  constructor(status, mensagem) {
    super(mensagem)
    this.status = status
  }
}

async function asaas(metodo, caminho, corpo) {
  const r = await fetch(`${ASAAS_URL}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'ReguaPro', access_token: ASAAS_API_KEY },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) {
    const desc = json?.errors?.map((e) => e.description).join(' ') || `Asaas respondeu ${r.status}`
    log('asaas erro', metodo, caminho, r.status, desc)
    throw new Erro(r.status === 400 ? 400 : 502, desc)
  }
  return json
}

/** Data de hoje em São Paulo, no formato do Asaas (AAAA-MM-DD). */
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())

/** Fim do dia AAAA-MM-DD em São Paulo. */
const fimDoDia = (iso) => new Date(`${iso}T23:59:59-03:00`)

function somarMeses(d, n) {
  const r = new Date(d)
  const dia = r.getUTCDate()
  r.setUTCMonth(r.getUTCMonth() + n)
  if (r.getUTCDate() < dia) r.setUTCDate(0)
  return r
}

const planoPorValor = (valor) => Object.entries(PLANOS).find(([, p]) => Math.abs(p.preco - Number(valor)) < 0.01)?.[0]

function lerCorpo(req, limite = 256 * 1024) {
  return new Promise((ok, falha) => {
    let tam = 0
    const partes = []
    req.on('data', (c) => {
      tam += c.length
      if (tam > limite) {
        falha(new Erro(413, 'Corpo grande demais'))
        req.destroy()
      } else partes.push(c)
    })
    req.on('end', () => {
      try {
        ok(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}'))
      } catch {
        falha(new Erro(400, 'JSON inválido'))
      }
    })
    req.on('error', falha)
  })
}

function iguais(a, b) {
  const x = Buffer.from(String(a ?? ''))
  const y = Buffer.from(String(b ?? ''))
  return x.length === y.length && timingSafeEqual(x, y)
}

// Limite simples por usuário em /assinar: 10 pedidos a cada 10 minutos.
const tentativas = new Map()
function limitar(uid) {
  const agora = Date.now()
  const lista = (tentativas.get(uid) ?? []).filter((t) => agora - t < 600_000)
  if (lista.length >= 10) throw new Erro(429, 'Muitas tentativas. Espere alguns minutos.')
  lista.push(agora)
  tentativas.set(uid, lista)
}

// ---------- POST /assinar ----------

async function assinar(req) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  if (!token) throw new Erro(401, 'Entre na sua conta de novo.')
  const quem = await authAdmin.verifyIdToken(token).catch(() => null)
  if (!quem) throw new Erro(401, 'Sessão expirada. Entre de novo.')
  limitar(quem.uid)

  const { plano, cpfCnpj, nome } = await lerCorpo(req)
  if (!PLANOS[plano]) throw new Erro(400, 'Plano inválido.')
  const doc = String(cpfCnpj ?? '').replace(/\D/g, '')
  if (doc.length !== 11 && doc.length !== 14) throw new Erro(400, 'CPF ou CNPJ inválido.')
  const nomeOk = String(nome ?? '').trim().slice(0, 100)
  if (nomeOk.length < 3) throw new Erro(400, 'Escreva o nome completo ou a razão social.')

  const uid = quem.uid
  const [shopSnap, assSnap] = await Promise.all([db.doc(`estabelecimentos/${uid}`).get(), db.doc(`assinaturas/${uid}`).get()])
  if (!shopSnap.exists) throw new Erro(404, 'Barbearia não encontrada.')
  const shop = shopSnap.data()
  const a = assSnap.exists ? assSnap.data() : null
  if (a?.status === 'bloqueada') throw new Erro(403, 'Conta bloqueada. Fale com a gente pelo WhatsApp.')
  if (a?.status === 'cortesia') throw new Erro(400, 'Sua conta é cortesia: não há o que pagar.')
  const p = PLANOS[plano]

  // Cliente no Asaas (um por barbearia)
  let customerId = a?.asaasCustomerId
  if (customerId) await asaas('PUT', `/customers/${customerId}`, { name: nomeOk, cpfCnpj: doc, groupName: GRUPO })
  else {
    const c = await asaas('POST', '/customers', {
      name: nomeOk,
      cpfCnpj: doc,
      email: quem.email,
      externalReference: uid,
      groupName: GRUPO,
      company: shop.nome,
      mobilePhone: (shop.telefone ?? '').replace(/\D/g, '') || undefined,
    })
    customerId = c.id
  }

  // Assinatura já ativa no Asaas: só troca o valor (vale a partir da próxima cobrança em aberto).
  if (a?.asaasSubscriptionId) {
    const sub = await asaas('GET', `/subscriptions/${a.asaasSubscriptionId}`).catch(() => null)
    if (sub && sub.status === 'ACTIVE' && !sub.deleted) {
      await asaas('PUT', `/subscriptions/${sub.id}`, { value: p.preco, description: `RéguaPro: plano ${p.nome}`, updatePendingPayments: true })
      const pend = await asaas('GET', `/payments?subscription=${sub.id}&status=PENDING&limit=1`)
      const vencida = await asaas('GET', `/payments?subscription=${sub.id}&status=OVERDUE&limit=1`)
      const aberta = vencida.data?.[0] ?? pend.data?.[0]
      await db.doc(`assinaturas/${uid}`).set(
        { asaasCustomerId: customerId, planoSolicitado: plano, linkPagamento: aberta?.invoiceUrl ?? FieldValue.delete(), atualizadoEm: FieldValue.serverTimestamp() },
        { merge: true },
      )
      log('assinar: troca de plano', uid, plano)
      if (aberta?.invoiceUrl) return { url: aberta.invoiceUrl }
      return { url: null, mensagem: `Plano ${p.nome} pedido. O novo valor vale a partir da próxima cobrança.` }
    }
  }

  // Assinatura nova. Se ainda há dias de teste, a primeira cobrança vence no fim do teste (dá para pagar antes).
  const hoje = hojeSP()
  const fimTeste = a?.status === 'teste' && a.venceEm ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(a.venceEm.toDate()) : hoje
  const sub = await asaas('POST', '/subscriptions', {
    customer: customerId,
    billingType: 'UNDEFINED', // a pessoa escolhe Pix, boleto ou cartão na página do Asaas
    value: p.preco,
    nextDueDate: fimTeste > hoje ? fimTeste : hoje,
    cycle: 'MONTHLY',
    description: `RéguaPro: plano ${p.nome}`,
    externalReference: uid,
  })
  const pagamentos = await asaas('GET', `/subscriptions/${sub.id}/payments`)
  const primeira = pagamentos.data?.[0]
  if (!primeira?.invoiceUrl) throw new Erro(502, 'O Asaas não devolveu o link da cobrança. Tente de novo.')

  await db.doc(`assinaturas/${uid}`).set(
    {
      asaasCustomerId: customerId,
      asaasSubscriptionId: sub.id,
      planoSolicitado: plano,
      linkPagamento: primeira.invoiceUrl,
      atualizadoEm: FieldValue.serverTimestamp(),
      // Barbearia de antes das assinaturas: passa a ter uma
      ...(a ? {} : { plano: shop.plano ?? plano, status: 'ativa', venceEm: Timestamp.fromDate(somarMeses(new Date(), 1)), criadoEm: FieldValue.serverTimestamp() }),
    },
    { merge: true },
  )
  log('assinar: nova assinatura', uid, plano, sub.id)
  return { url: primeira.invoiceUrl }
}

// ---------- POST /asaas/webhook ----------

/**
 * A conta do Asaas também atende outros sistemas, e o webhook avisa todos os pagamentos dela.
 * Só interessa o que for de uma assinatura criada por este servidor: as que estão salvas em
 * assinaturas/{uid}.asaasSubscriptionId, ou (logo depois de criar, antes de salvar) as que o próprio
 * Asaas diz serem do RéguaPro e apontam para uma barbearia que existe.
 */
async function barbeariaDaAssinatura(subscriptionId) {
  if (!subscriptionId) return null
  const q = await db.collection('assinaturas').where('asaasSubscriptionId', '==', subscriptionId).limit(1).get()
  if (!q.empty) return q.docs[0].id
  const sub = await asaas('GET', `/subscriptions/${subscriptionId}`).catch(() => null)
  const uid = sub?.externalReference
  if (!uid || !String(sub.description ?? '').startsWith('RéguaPro') || uid.includes('/')) return null
  return (await db.doc(`estabelecimentos/${uid}`).get()).exists ? uid : null
}

async function webhook(req) {
  if (!iguais(req.headers['asaas-access-token'], ASAAS_WEBHOOK_TOKEN)) throw new Erro(401, 'Token inválido')
  const ev = await lerCorpo(req, 1024 * 1024)
  const tipo = String(ev.event ?? '')
  const payment = ev.payment
  const subscription = ev.subscription

  const cancelamento = !!subscription && (tipo === 'SUBSCRIPTION_DELETED' || tipo === 'SUBSCRIPTION_INACTIVATED')
  const subId = cancelamento ? subscription.id : payment?.subscription
  const uid = await barbeariaDaAssinatura(subId)
  if (!uid) return { ok: true, ignorado: 'não é do RéguaPro' } // pagamento de outro sistema ou avulso

  // O Asaas reenvia eventos: cada um é processado uma vez só.
  const idEvento = String(ev.id ?? `${tipo}_${payment?.id ?? subscription?.id ?? ''}`)
  const marca = db.doc(`webhooksAsaas/${idEvento.replace(/\//g, '_')}`)
  try {
    await marca.create({ tipo, uid, recebidoEm: FieldValue.serverTimestamp() })
  } catch (e) {
    if (e.code === 6) return { ok: true, repetido: true } // ALREADY_EXISTS
    throw e
  }

  try {
    if (cancelamento) {
      await db.doc(`assinaturas/${uid}`).set({ status: 'cancelada', asaasSubscriptionId: FieldValue.delete(), linkPagamento: FieldValue.delete(), atualizadoEm: FieldValue.serverTimestamp() }, { merge: true })
      log('webhook: assinatura cancelada', uid)
      return { ok: true }
    }
    if (!payment) return { ok: true, ignorado: tipo }
    const ref = db.doc(`assinaturas/${uid}`)

    switch (tipo) {
      case 'PAYMENT_CONFIRMED':
      case 'PAYMENT_RECEIVED': {
        await db.runTransaction(async (t) => {
          const snap = await t.get(ref)
          const a = snap.exists ? snap.data() : {}
          const plano = planoPorValor(payment.value) ?? a.planoSolicitado ?? a.plano ?? 'platinum'
          // Pago o mês que vence em dueDate: libera até um mês depois, com tolerância. Nunca encurta.
          const novo = somarMeses(fimDoDia(payment.dueDate), 1).getTime() + TOLERANCIA_DIAS * 86_400_000
          const atual = a.venceEm?.toMillis?.() ?? 0
          t.set(
            ref,
            {
              status: 'ativa',
              plano,
              venceEm: Timestamp.fromMillis(Math.max(novo, atual)),
              planoSolicitado: FieldValue.delete(),
              linkPagamento: FieldValue.delete(),
              atualizadoEm: FieldValue.serverTimestamp(),
            },
            { merge: true },
          )
          t.update(db.doc(`estabelecimentos/${uid}`), plano === 'inicial' ? { plano, agendamentoOnline: false } : { plano })
        })
        log('webhook: pago', uid, payment.id, payment.value)
        break
      }
      case 'PAYMENT_CREATED':
        if (payment.invoiceUrl) await ref.set({ linkPagamento: payment.invoiceUrl, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true })
        break
      case 'PAYMENT_OVERDUE':
        await ref.set({ status: 'atrasada', linkPagamento: payment.invoiceUrl ?? FieldValue.delete(), atualizadoEm: FieldValue.serverTimestamp() }, { merge: true })
        log('webhook: atrasado', uid, payment.id)
        break
      case 'PAYMENT_REFUNDED':
      case 'PAYMENT_CHARGEBACK_REQUESTED':
        // Estorno: não mexe sozinho no acesso. Fica no log para o administrador decidir.
        log('webhook: ATENÇÃO estorno/chargeback', uid, payment.id, tipo)
        break
      default:
        break
    }
    return { ok: true }
  } catch (e) {
    await marca.delete().catch(() => {}) // deixa o Asaas reenviar
    throw e
  }
}

// ---------- HTTP ----------

const servidor = http.createServer(async (req, res) => {
  const origem = req.headers.origin
  if (origem && ORIGENS.includes(origem)) {
    res.setHeader('Access-Control-Allow-Origin', origem)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
  }
  const responder = (status, corpo) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(corpo))
  }
  const url = new URL(req.url ?? '/', 'http://x')
  try {
    if (req.method === 'OPTIONS') return res.writeHead(204).end()
    if (req.method === 'GET' && url.pathname === '/saude') return responder(200, { ok: true })
    if (req.method === 'POST' && url.pathname === '/assinar') return responder(200, await assinar(req))
    if (req.method === 'POST' && url.pathname === '/asaas/webhook') return responder(200, await webhook(req))
    responder(404, { erro: 'Não encontrado' })
  } catch (e) {
    const status = e instanceof Erro ? e.status : 500
    if (status >= 500) log('erro', req.method, url.pathname, e)
    responder(status, { erro: e instanceof Erro ? e.message : 'Erro interno. Tente de novo em instantes.' })
  }
})

servidor.listen(PORT, '127.0.0.1', () => log(`RéguaPro pagamentos ouvindo em 127.0.0.1:${PORT} · Asaas ${ASAAS_URL}`))
