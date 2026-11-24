import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import mysql from 'mysql2/promise'
import { createUserEntitlementStore } from '../server/user-entitlement-store.mjs'
import { createVirtualPaymentService } from '../server/virtual-payment-service.mjs'
import { createPurchaseController } from '../miniapp-uni/word-app1/common/virtual-payment-purchase.js'
import { formatMembershipDate } from '../miniapp-uni/word-app1/common/user-entitlements-api-client.js'
import { clearAuthSession } from '../miniapp-uni/word-app1/common/auth-store.js'

process.env.TZ = 'Asia/Shanghai'
const require = createRequire(import.meta.url)
const Packet = require(join(dirname(require.resolve('mysql2')), 'lib/packets/packet.js'))
function driverDatetime(value, timezone, writeTimezone = 'Z') {
  const buffer = Buffer.alloc(32)
  new Packet(0, buffer, 0, buffer.length).writeDate(new Date(value), writeTimezone)
  return new Packet(0, buffer, 0, buffer.length).readDateTime(timezone)
}
const start = '2026-11-11T07:07:11.000Z'
const end = '2026-12-11T07:07:11.000Z'
assert.equal(driverDatetime(end, 'local').toISOString(), '2026-12-10T23:07:11.000Z')
const createPool = mysql.createPool
let reads = 0, writeTimezone = 'Z', auditKind = 'grant'
mysql.createPool = (config) => ({
  async getConnection() {
    return {
      release() {},
      async execute(sql) {
        reads++
        assert(sql.includes('user_entitlements'))
        return [[{
          id: '1', user_id: '42', membership_type: 'monthly', membership_status: 'active',
          membership_started_at: driverDatetime(start, config.timezone, writeTimezone),
          membership_expire_at: driverDatetime(end, config.timezone, writeTimezone),
          membership_started_at_text: driverDatetime(start, 'Z', writeTimezone).toISOString().slice(0, 19).replace('T', ' '),
          membership_expire_at_text: driverDatetime(end, 'Z', writeTimezone).toISOString().slice(0, 19).replace('T', ' '),
          membership_time_audit: auditKind === 'none' ? null : JSON.stringify(auditKind === 'revoke' ? { membershipExpireAtAfter: end } : { effectiveEndAt: end })
        }]]
      }
    }
  }
})
try {
  const store = createUserEntitlementStore({ dbUser: 'local-fixture', dbPassword: 'local-fixture' })
  const entitlement = await store.getUserEntitlement('42')
  assert.equal(entitlement.membershipStartedAt, start)
  assert.equal(entitlement.membershipExpireAt, end)
  assert.equal((Date.parse(entitlement.membershipExpireAt) - Date.parse(entitlement.membershipStartedAt)) / 1000, 2592000)
  assert(Date.parse(entitlement.membershipExpireAt) > Date.parse('2026-12-11T01:00:00.000Z'), 'membership stays active during formerly lost eight hours')
  assert.equal(reads, 1, 'existing membership is corrected on read without rewriting a row')
  writeTimezone = 'local'
  for (const kind of ['grant', 'revoke', 'none']) {
    auditKind = kind
    const legacy = await store.getUserEntitlement('42')
    assert.equal(legacy.membershipStartedAt, start, 'preserve local-time book/admin/revoke and unaudited legacy start')
    assert.equal(legacy.membershipExpireAt, end, 'preserve local-time book/admin/revoke and unaudited legacy expiry')
  }
  writeTimezone = 'Z'; auditKind = 'revoke'
  const revokedSnapshot = await store.getUserEntitlement('42')
  assert.equal(revokedSnapshot.membershipExpireAt, end)
} finally {
  mysql.createPool = createPool
}
assert.equal(formatMembershipDate(end), '2026-12-11')
assert.equal(formatMembershipDate('2026-12-10T20:07:11.000Z'), '2026-12-11', 'local display handles crossing UTC midnight')
assert.equal(formatMembershipDate('invalid'), '')
assert.equal(formatMembershipDate(null), '')

const pageUrl = new URL('../miniapp-uni/word-app1/pages/learning-benefits/index.vue', import.meta.url)
const pageSource = await readFile(pageUrl, 'utf8')
const pageScript = pageSource.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import (\w+) from '[^']+\.vue'\r?\n/gm, 'const $1 = {}\n')
  .replace(/from '([^']+)'/g, (_, path) => "from '" + new URL(path, pageUrl).href + "'")
const component = (await import('data:text/javascript,' + encodeURIComponent(pageScript))).default
const mineUrl = new URL('../miniapp-uni/word-app1/pages/mine/index.vue', import.meta.url)
const mineSource = await readFile(mineUrl, 'utf8')
const mineScript = mineSource.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import (\w+) from '[^']+\.vue'\r?\n/gm, 'const $1 = {}\n')
  .replace(/import BottomNav from '[^']+'\r?\n/, '')
  .replace(/components:\s*\{\s*BottomNav\s*\}/, 'components: {}')
  .replace(/from '([^']+)'/g, (_, path) => "from '" + new URL(path, mineUrl).href + "'")
const mine = (await import('data:text/javascript,' + encodeURIComponent(mineScript))).default
assert.equal(component.computed.expiryText.call({ entitlement: { membershipExpireAt: end } }), '2026-12-11')
assert.equal(mine.computed.membershipExpireDateText.call({ entitlement: { membershipExpireAt: end } }), '2026-12-11')
assert.equal(mine.methods.formatBookBenefitDate(end), '2026-12-11')

const realSetTimeout = globalThis.setTimeout
const realClearTimeout = globalThis.clearTimeout
const tasks = new Map()
let clock = Date.parse(start), timerId = 0
globalThis.setTimeout = (callback, delay) => {
  const id = ++timerId
  tasks.set(id, { callback, at: clock + delay })
  return id
}
globalThis.clearTimeout = id => tasks.delete(id)
async function advance(milliseconds) {
  clock += milliseconds
  for (const [id, task] of [...tasks]) {
    if (task.at > clock) continue
    tasks.delete(id)
    task.callback()
    await new Promise(resolve => setImmediate(resolve))
  }
}
const disk = new Map()
globalThis.uni = {
  getStorageSync: key => disk.get(key) || '',
  setStorageSync: (key, value) => disk.set(key, value),
  removeStorageSync: key => disk.delete(key)
}
const orderNo = 'VP' + 'A'.repeat(30)
const requestId = 'purchase-closeout-fixture'
const owner = { userId: '42', token: 'fixture', baseUrl: 'https://fixture.invalid', environment: 'production', wechatEnv: 0 }
const product = { internalSku: 'membership_30d_v2', displayName: '30天学习会员', priceFen: 1200, durationSeconds: 2592000 }
const initialOrder = {
  id: '7', userId: '42', orderNo, version: 1, providerOrderId: 'WXORDER_FIXTURE', providerTransactionId: 'WXPAY_FIXTURE', paidAt: new Date(clock - 2000).toISOString(), internalSku: product.internalSku, productName: product.displayName,
  productId: 'fixture-monthly', quantity: 1, unitPriceFen: 1200, orderAmountFen: 1200, paidAmountFen: 1200,
  currency: 'CNY', environment: 'production', wechatEnv: 0, paymentChannel: 'wechat_virtual_payment', clientPlatform: 'ios',
  paymentStatus: 'paid', entitlementStatus: 'granted', deliveryStatus: 'pending',
  nextRetryAt: new Date(clock + 60000).toISOString()
}
const env = {
  NODE_ENV: 'production', VIRTUAL_PAYMENT_ENABLED: 'true', VIRTUAL_PAYMENT_ENV: 'production',
  WECHAT_VIRTUAL_PAYMENT_PRODUCTION_OFFER_ID: 'fixture-offer',
  WECHAT_VIRTUAL_PAYMENT_PRODUCTION_APP_KEY: 'fixture-key',
  WECHAT_VIRTUAL_PAYMENT_PRODUCTION_PRODUCT_ID: 'fixture-legacy',
  WECHAT_VIRTUAL_PAYMENT_PRODUCTION_MONTHLY_PRODUCT_ID: 'fixture-monthly'
}
let order = { ...initialOrder }, grants = 1, creates = 0, nativeCalls = 0, deliveryCalls = 0, notifyCalls = 0
let failGet = false, failNotify = false, failQuery = false, pendingForever = false
const claims = []
const store = {
  async findByUserAndClientRequestId() { return order },
  async findByUserAndOrderNo() { return order },
  async createOrder() { throw new Error('unexpected create') },
  async markOrderPending() { throw new Error('unexpected mark pending') },
  async claimDeliveryWork() {
    const action = claims.shift()
    assert(action, 'test must specify the persisted work result')
    return { action, order, attempt: { operationId: 'fixture-operation' },
      query: { operationId: 'f'.repeat(64), querySequence: 1, claimedOrderVersion: 1 } }
  },
  async markDeliveryDispatching() {},
  async finishDeliveryNotify(_user, _order, _operation, result) {
    order = { ...order, deliveryStatus: result.kind === 'success' ? 'delivered' : 'confirming', nextRetryAt: null }
    return order
  },
  async applyDeliveryQueryFact() { order = { ...order, deliveryStatus: 'delivered' }; return order }
}
const service = createVirtualPaymentService({
  env, store, now: () => new Date(clock), messagePushEnabled: true,
  identityStore: { async findWechatOpenidByUserIdForPayment() { return 'fixture-openid' } },
  paymentSessionService: { async exchangeAndVerifyPaymentSession() { throw new Error('unexpected session exchange') } },
  signingService: { createPaymentParameters() { throw new Error('unexpected signing') } },
  virtualPaymentClient: {
    async notifyProvideGoods() { notifyCalls++; if (failNotify) throw new Error('fixture timeout'); return { accepted: true } },
    async queryOrder() {
      if (failQuery) throw new Error('fixture timeout')
      return { orderId: orderNo, wechatOrderId: order.providerOrderId, wechatPaymentOrderId: order.providerTransactionId,
        status: 4, orderType: 7, orderFeeFen: 1200, paidFeeFen: 1200, paidAtSeconds: Date.parse(order.paidAt) / 1000,
        providedAtSeconds: Math.floor(clock / 1000), environmentType: 1, environment: 'production' }
    }
  }
})
const storage = {
  get: key => disk.get(key) || '',
  set: (key, value) => disk.set(key, structuredClone(value))
}
function summary() { return { orderNo, product, paymentStatus: 'paid', entitlementStatus: 'granted', deliveryStatus: order.deliveryStatus } }
function page() {
  disk.set('pictographic:purchase:production:https%3A%2F%2Ffixture.invalid:42', [{
    userId: '42', environment: 'production', clientRequestId: requestId, orderNo,
    mayHaveInvoked: true, hint: 'granted', createdAt: clock - 1000, updatedAt: clock - 1000
  }])
  const p = component.data()
  for (const [name, method] of Object.entries(component.methods)) p[name] = method.bind(p)
  p.purchase = createPurchaseController({
    now: () => clock, storage, diagnosticStorage: storage, onChange: () => p.reloadRecords(),
    api: {
      context: () => owner, assertContext: () => owner,
      async get() { if (failGet) throw new Error('fixture get timeout'); return summary() },
      async create() { creates++; throw new Error('unexpected create') },
      async invoke() { nativeCalls++; throw new Error('unexpected native payment') },
      async entitlement() { grants++; throw new Error('unexpected extra grant') },
      async refresh() { return { membershipActive: true, membershipExpireAt: end } },
      async delivery() {
        deliveryCalls++
        if (pendingForever) return { ...summary(), idempotent: true, confirming: false, manualReview: false, retryable: false, retryAfterMs: 100 }
        return service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo })
      }
    }
  })
  component.onLoad.call(p)
  p.reloadRecords()
  return p
}
try {
  const p = page()
  claims.push('wait')
  await p.query(p.records[0])
  assert.equal(deliveryCalls, 1)
  assert.equal(notifyCalls, 0)
  assert.equal(tasks.size, 1)
  await advance(59999)
  assert.equal(deliveryCalls, 1, 'waiting must not advance before the server-provided delay')
  claims.push('notify')
  await advance(1)
  assert.equal(notifyCalls, 1)
  assert.equal(p.records[0].hint, 'delivered')
  assert.equal(tasks.size, 0)
  await p.query(p.records[0])
  assert.equal(grants, 1)
  assert.equal(notifyCalls, 1)
  assert.equal(creates, 0)
  assert.equal(nativeCalls, 0)
  component.onUnload.call(p)

  order = { ...initialOrder, nextRetryAt: new Date(clock + 100).toISOString() }
  const failed = page()
  claims.push('wait')
  await failed.query(failed.records[0])
  failGet = true
  await advance(100)
  assert.equal(tasks.size, 0)
  assert.equal(failed.records[0].hint, 'granted')
  assert(failed.message)
  failGet = false
  claims.push('notify')
  await failed.query(failed.records[0])
  assert.equal(failed.records[0].hint, 'delivered')
  assert.equal(grants, 1)
  component.onUnload.call(failed)

  order = { ...initialOrder, nextRetryAt: new Date(clock + 100).toISOString() }
  const uncertain = page()
  claims.push('notify')
  failNotify = true
  await uncertain.query(uncertain.records[0])
  assert.equal(uncertain.records[0].hint, 'granted', 'HTTP 200 with confirming is not delivered')
  claims.push('query')
  failQuery = true
  await uncertain.query(uncertain.records[0])
  assert.equal(uncertain.records[0].hint, 'granted')
  assert(uncertain.message)
  assert.equal(grants, 1)
  failNotify = false; failQuery = false
  claims.push('query')
  await uncertain.query(uncertain.records[0])
  assert.equal(uncertain.records[0].hint, 'delivered')
  assert.equal(grants, 1)
  component.onUnload.call(uncertain)

  for (const exit of ['hide', 'unload', 'account']) {
    order = { ...initialOrder, nextRetryAt: new Date(clock + 100).toISOString() }
    const hidden = page()
    claims.push('wait')
    await hidden.query(hidden.records[0])
    assert.equal(tasks.size, 1)
    const before = deliveryCalls
    if (exit === 'hide') component.onHide.call(hidden)
    if (exit === 'unload') component.onUnload.call(hidden)
    if (exit === 'account') clearAuthSession()
    await advance(100)
    assert.equal(deliveryCalls, before)
    assert.equal(tasks.size, 0)
    component.onUnload.call(hidden)
  }

  pendingForever = true
  order = { ...initialOrder }
  const bounded = page()
  const before = deliveryCalls
  await bounded.query(bounded.records[0])
  await advance(100)
  await advance(1000)
  assert.equal(deliveryCalls - before, 2, 'at most one automatic foreground continuation')
  assert.equal(tasks.size, 0)
  component.onUnload.call(bounded)
  assert.equal(grants, 1)
  assert.equal(creates, 0)
  assert.equal(nativeCalls, 0)
} finally {
  globalThis.setTimeout = realSetTimeout
  globalThis.clearTimeout = realClearTimeout
  delete globalThis.uni
}
console.log('Payment closeout regressions passed: UTC driver/API/local date, bounded waiting/recovery, retry, lifecycle cancellation, no duplicate grant.')
