import assert from 'node:assert/strict'
import { createPurchaseController, EXTRA_PURCHASE_WARNING, purchaseConfirmation, recordMessage } from '../miniapp-uni/word-app1/common/virtual-payment-purchase.js'

assert.equal(purchaseConfirmation('¥1.00'), '购买30天会员，¥1.00，一次性购买，非自动续费。有效会员购买后顺延30天。是否继续？')

const clone = (x) => JSON.parse(JSON.stringify(x))
const paymentParams = (orderNo, priceFen = 1200) => ({ mode: 'short_series_goods', signData: JSON.stringify({ env: 1, buyQuantity: 1, currencyType: 'CNY', goodsPrice: priceFen, outTradeNo: orderNo }, null, 2), paySig: 'a'.repeat(64), signature: 'b'.repeat(64) })
function harness(overrides = {}) {
  const disk = new Map(), calls = [], confirmations = [], createdOrders = new Map()
  let current = { userId: '42', token: 'jwt', baseUrl: 'https://sandbox.test', environment: 'sandbox' }
  let count = 0, writes = 0, failNextRead = false
  const order = (n, paymentStatus = 'pending', entitlementStatus = 'not_ready', deliveryStatus = 'not_ready') => ({ orderNo: n, paymentStatus, entitlementStatus, deliveryStatus })
  const api = {
    product: () => ({ priceFen: overrides.priceFen || 1200, priceText: overrides.priceFen === 100 ? '¥1.00' : '¥12.00' }),
    context: () => ({ ...current }),
    assertContext(owner) { assert.deepEqual(owner, current) },
    async prepare() { calls.push('code'); return 'secret-code' },
    async create(owner, id) { calls.push(['create', id]); if (overrides.createFailure) throw new Error('network'); if (!createdOrders.has(id)) createdOrders.set(id, 'VP' + (++count).toString(16).toUpperCase().padStart(30, '0')); return { ...order(createdOrders.get(id)), paymentParams: paymentParams(createdOrders.get(id), overrides.priceFen || 1200) } },
    async invoke(owner, params) {
      calls.push('invoke')
      const rows = [...disk.values()].flat()
      assert(rows.some((r) => r.orderNo && r.mayHaveInvoked), 'persist possible invocation BEFORE native call')
      assert.equal(params.signData, paymentParams(JSON.parse(params.signData).outTradeNo, overrides.priceFen || 1200).signData)
      if (overrides.crashAtInvoke) throw new Error('simulated crash after durable marker')
      return overrides.cancel ? 'cancelled' : 'unknown'
    },
    async get(owner, n) { calls.push('get'); if (overrides.pauseAtGet) controller.pause(); return overrides.getOrder ? overrides.getOrder(n) : order(n) },
    async reconcile(owner, n) { calls.push('reconcile'); return overrides.unpaid ? order(n, 'confirming') : order(n, 'paid') },
    async entitlement(owner, n) { calls.push('entitlement'); if (overrides.grantInterrupted) throw new Error('grant response lost'); return { orderNo: n, paymentStatus: 'paid', entitlementStatus: 'granted', membershipStartedAt: '2026-09-01T00:00:00.000Z', membershipExpiresAt: '2026-10-01T00:00:00.000Z', idempotent: false } },
    async refresh() { calls.push('refresh'); return { membershipActive: true } },
    async delivery(owner, n) { calls.push('delivery'); const status = overrides.delivery || 'confirming'; return { ...order(n, 'paid', 'granted', status), idempotent: false, confirming: status === 'confirming', manualReview: status === 'manual_review', retryable: status === 'retryable_failed' } }
  }
  const storage = { get(key) { if (failNextRead) { failNextRead = false; throw new Error('readback failed') } return disk.has(key) ? clone(disk.get(key)) : '' }, set(key, value) { writes++; if (overrides.failWrite === writes || overrides.failWrites) throw new Error('disk full'); disk.set(key, clone(value)); if (overrides.failReadbackOnce) { failNextRead = true; overrides.failReadbackOnce = false } } }
  const controller = createPurchaseController({ api, storage, confirm: async (text) => { confirmations.push(text); return overrides.rejectConfirmation !== true },
    onEntitlement: value => { calls.push('display-granted'); overrides.onEntitlement?.(value) } })
  return { controller, api, calls, confirmations, disk, overrides, order, reopen: () => createPurchaseController({ api, storage, confirm: async () => true }), setOwner: (value) => { current = { ...current, ...value } } }
}
{
  const h = harness({ priceFen: 100 })
  await h.controller.buy()
  assert.equal(h.confirmations[0], purchaseConfirmation('¥1.00'))
  assert.equal(JSON.parse(paymentParams(h.controller.list()[0].orderNo, 100).signData).goodsPrice, 100)
  assert.equal(h.calls.filter((value) => value === 'invoke').length, 1)
}
// Endpoint contract matrix. Mutations stop at the response boundary: no later calls.
const remove = (field) => (value) => { delete value[field] }
const assign = (field, value) => (response) => { response[field] = value }
const states = ['orderNo', 'paymentStatus', 'entitlementStatus', 'deliveryStatus']
const summaryMutations = states.flatMap((field) => [remove(field), assign(field, null), assign(field, 2), assign(field, 'unknown')])
summaryMutations.push(assign('entitlementStatus', 'granted'), assign('deliveryStatus', 'delivered'))
const entitlementMutations = ['orderNo', 'paymentStatus', 'entitlementStatus', 'membershipStartedAt', 'membershipExpiresAt', 'idempotent'].map(remove)
for (const field of ['membershipStartedAt', 'membershipExpiresAt']) {
  for (const value of [null, 0, {}, '2026-09-01', '2026-09-01T00:00:00Z', '2026-02-30T00:00:00.000Z', 'invalid']) entitlementMutations.push(assign(field, value))
}
entitlementMutations.push(assign('membershipStartedAt', '2026-10-01T00:00:00.000Z'), assign('membershipStartedAt', '2026-10-02T00:00:00.000Z'), assign('paymentStatus', 'pending'), assign('entitlementStatus', 'not_ready'))
for (const value of ['true', 'false', 0, 1, null]) entitlementMutations.push(assign('idempotent', value))
const deliveryMutations = ['orderNo', 'paymentStatus', 'entitlementStatus', 'deliveryStatus'].map(remove)
for (const field of ['idempotent', 'confirming', 'manualReview', 'retryable']) {
  deliveryMutations.push(remove(field))
  for (const value of ['true', 'false', 0, 1, null]) deliveryMutations.push(assign(field, value))
}
deliveryMutations.push(assign('deliveryStatus', 'unknown'), assign('paymentStatus', 'pending'), assign('entitlementStatus', 'not_ready'))
for (const status of ['not_ready', 'pending', 'confirming', 'manual_review', 'retryable_failed', 'delivered']) {
  for (const flag of ['confirming', 'manualReview', 'retryable']) deliveryMutations.push((value) => {
    value.deliveryStatus = status
    value.confirming = status === 'confirming'; value.manualReview = status === 'manual_review'; value.retryable = status === 'retryable_failed'
    value[flag] = !value[flag]
  })
}
const createMutations = [...summaryMutations, remove('paymentParams')]
for (const field of ['mode', 'signData', 'paySig', 'signature']) {
  createMutations.push((value) => { delete value.paymentParams[field] })
  for (const invalid of [null, 1, {}, [], '']) createMutations.push((value) => { value.paymentParams[field] = invalid })
}
const expectedCounts = { create: [0, 0, 0, 0, 0], get: [1, 0, 0, 0, 0], reconcile: [1, 1, 0, 0, 0], entitlement: [1, 1, 1, 0, 0], delivery: [1, 1, 1, 1, 1] }
for (const [endpoint, mutations] of Object.entries({ create: createMutations, get: summaryMutations, reconcile: summaryMutations, entitlement: entitlementMutations, delivery: deliveryMutations })) {
  for (const mutate of mutations) {
    const h = harness({ unpaid: endpoint === 'reconcile' }), original = h.api[endpoint]
    let boundary
    h.api[endpoint] = async (...args) => { const value = await original(...args); mutate(value); boundary = h.calls.slice(); return value }
    await assert.rejects(h.controller.buy(), { code: 'PAYMENT_RESPONSE_INVALID' })
    assert.deepEqual(h.calls, boundary, `${endpoint}: no calls after rejected response`)
    assert.deepEqual(['invoke', 'reconcile', 'entitlement', 'refresh', 'delivery'].map((name) => h.calls.filter((c) => c === name).length), expectedCounts[endpoint])
    const record = h.controller.list()[0]
    if (endpoint === 'create') assert.equal(record.mayHaveInvoked, false)
    if (endpoint !== 'delivery') assert(!['granted', 'delivered', 'manual_review'].includes(record.hint))
    else assert.equal(record.hint, 'granted', 'bad delivery must not undo a previously verified grant or manufacture delivery success')
  }
  console.log(`${endpoint}: ${mutations.length} invalid contracts rejected; invoke/reconcile/entitlement/refresh/delivery=${expectedCounts[endpoint].join('/')}; subsequent calls=0`)
}
for (const delivery of ['delivered', 'confirming', 'manual_review', 'retryable_failed']) {
  const h = harness({ delivery })
  await h.controller.buy()
  assert.equal(h.controller.list()[0].hint, ['delivered', 'manual_review'].includes(delivery) ? delivery : 'granted')
}
{
  const h = harness()
  const first = h.controller.buy(), second = h.controller.buy()
  assert.equal(first, second, 'double click must share exactly one Promise')
  await first
  assert.deepEqual(h.calls.filter((c) => typeof c === 'string'), ['code', 'invoke', 'get', 'reconcile', 'entitlement', 'refresh', 'display-granted', 'delivery'])
  assert.equal(h.controller.list()[0].hint, 'granted')
  assert.equal(recordMessage(h.controller.list()[0]), '会员已到账，订单确认中')
  const serialized = JSON.stringify([...h.disk.values()])
  for (const secret of ['secret-code', 'secret-sign-data', 'secret-pay-sig', 'jwt', 'loginCode', 'paymentParams', 'signature', 'openid', 'provider']) assert(!serialized.includes(secret))
  h.overrides.getOrder = (n) => h.order(n, 'paid', 'granted', 'confirming')
  h.calls.length = 0
  await h.controller.query(h.controller.list()[0].clientRequestId)
  assert.deepEqual(h.calls, ['get', 'refresh', 'display-granted', 'delivery'])
  await h.controller.buy()
  assert.equal(h.controller.list().length, 2, 'granted/confirming does not block renewal')
}
{
  const h = harness({ cancel: true, unpaid: true })
  await h.controller.buy()
  const old = h.controller.list()[0]
  assert(old.mayHaveInvoked)
  assert(!['failed', 'closed', 'paid', 'granted'].includes(old.hint))
  const before = clone(old)
  h.calls.length = 0
  await h.controller.buy(old.clientRequestId)
  assert.deepEqual(h.calls, ['get', 'reconcile'], 'possible invocation can ONLY query, never native retry')
  h.overrides.rejectConfirmation = true
  await h.controller.buy()
  assert.equal(h.confirmations.at(-1), EXTRA_PURCHASE_WARNING)
  assert.equal(h.controller.list().length, 1)
  assert(!h.calls.some((c) => Array.isArray(c)))
  h.overrides.rejectConfirmation = false
  await h.controller.buy()
  const rows = h.controller.list()
  assert.equal(rows.length, 2)
  assert.notEqual(rows[0].clientRequestId, old.clientRequestId)
  assert.notEqual(rows[0].orderNo, old.orderNo)
  assert.equal(rows[1].orderNo, before.orderNo)
  assert.equal(rows[1].hint, before.hint)
}
{
  const h = harness({ createFailure: true })
  await assert.rejects(h.controller.buy())
  const original = h.controller.list()[0]
  assert.equal(original.mayHaveInvoked, false)
  h.overrides.createFailure = false
  await h.controller.buy(original.clientRequestId)
  assert.deepEqual(h.calls.filter(Array.isArray).map((c) => c[1]), [original.clientRequestId, original.clientRequestId])
}
for (const failWrite of [1, 2, 3]) {
  const h = harness({ failWrite })
  await assert.rejects(h.controller.buy())
  assert(!h.calls.includes('invoke'), `storage write ${failWrite} failure cannot reach native payment`)
}
{
  const h = harness({ pauseAtGet: true })
  await h.controller.buy()
  assert(!h.calls.includes('reconcile'))
  assert(!h.calls.includes('entitlement'))
  h.controller.resume()
  const id = h.controller.list()[0].clientRequestId
  h.setOwner({ userId: '43' })
  assert.deepEqual(h.controller.list(), [])
  await assert.rejects(h.controller.query(id))
  h.setOwner({ userId: '42', baseUrl: 'https://another-sandbox.test' })
  assert.deepEqual(h.controller.list(), [])
}
for (const status of ['delivered', 'manual_review']) {
  const h = harness({ getOrder: (n) => ({ orderNo: n, paymentStatus: 'paid', entitlementStatus: 'granted', deliveryStatus: status }) })
  await h.controller.buy()
  assert(!h.calls.includes('entitlement') && !h.calls.includes('reconcile') && !h.calls.includes('delivery'))
  assert.equal(h.controller.list()[0].hint, status)
  await h.controller.buy()
  assert.equal(h.controller.list().length, 2)
}
for (const invalid of [2, 3]) {
  const h = harness({ getOrder: (n) => ({ orderNo: n, paymentStatus: invalid, entitlementStatus: 'not_ready', deliveryStatus: 'not_ready' }) })
  await assert.rejects(h.controller.buy())
  assert(!h.calls.includes('entitlement') && !h.calls.includes('delivery'))
}
{
  const h = harness()
  await h.controller.buy()
  assert.equal(h.controller.list().length, 1)
  h.setOwner({ environment: 'production', baseUrl: 'https://baxiaota.com' })
  assert.deepEqual(h.controller.list(), [], 'production recovery must not read sandbox records')
  h.setOwner({ environment: 'sandbox', baseUrl: 'https://sandbox.test' })
  assert.equal(h.controller.list().length, 1, 'sandbox records remain isolated and recoverable')
}
{
  const h = harness({ rejectConfirmation: true })
  await h.controller.buy()
  assert.deepEqual(h.calls, [])
  assert.equal(h.disk.size, 0)
}
{
  const h = harness({ crashAtInvoke: true })
  await assert.rejects(h.controller.buy())
  const record = h.controller.list()[0]
  assert.equal(record.mayHaveInvoked, true)
  h.overrides.crashAtInvoke = false
  h.calls.length = 0
  await h.reopen().buy(record.clientRequestId)
  assert(!h.calls.includes('invoke') && !h.calls.some(Array.isArray))
  assert(h.calls.includes('get'))
}
{
  const h = harness({ grantInterrupted: true })
  await assert.rejects(h.controller.buy())
  assert.equal(h.controller.list()[0].hint, 'paid')
  h.overrides.getOrder = (n) => h.order(n, 'paid', 'granted', 'not_ready')
  h.calls.length = 0
  await h.reopen().query(h.controller.list()[0].clientRequestId)
  assert.deepEqual(h.calls, ['get', 'refresh', 'delivery'])
}
{
  const h = harness({ grantInterrupted: true })
  await assert.rejects(h.controller.buy())
  h.overrides.getOrder = (n) => h.order(n, 'paid')
  h.overrides.grantInterrupted = false
  h.calls.length = 0
  await h.controller.query(h.controller.list()[0].clientRequestId)
  assert.deepEqual(h.calls, ['get', 'entitlement', 'refresh', 'display-granted', 'delivery'])
}
console.log('Batch8 purchase, cancellation, explicit additional orders, persistence, resume, grant and lifecycle tests passed.')

// Original review attack: true/false duplicates must never buy the same order twice.
for (const flags of [[false, true], [true, false], [false, true, false]]) {
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const original = h.controller.list()[0], key = [...h.disk.keys()][0]
  h.disk.set(key, flags.map((mayHaveInvoked, index) => ({ ...original, mayHaveInvoked,
    createdAt: original.createdAt - index, updatedAt: original.updatedAt + index })))
  await h.controller.buy(original.clientRequestId)
  const rows = h.controller.list()
  assert.equal(rows.length, 1)
  assert.equal(rows[0].mayHaveInvoked, true)
  assert.equal(rows[0].createdAt, original.createdAt - flags.length + 1)
  assert.equal(h.calls.filter((c) => c === 'invoke').length, 1)
  console.log(`Duplicate ${flags.join('+')}: total native calls=1`)
}
for (const mutation of [
  (r) => ({ ...r, orderNo: 'VP' + 'F'.repeat(30) }),
  (r) => ({ ...r, clientRequestId: 'different-intent' }),
  (r) => ({ ...r, userId: 'other-user' }),
  (r) => ({ ...r, environment: 'production' }),
  (r) => ({ ...r, baseUrl: 'https://other.test' }),
  (r) => ({ ...r, mayHaveInvoked: 'false' })
]) {
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const record = h.controller.list()[0], key = [...h.disk.keys()][0]
  h.disk.set(key, [record, mutation(record)])
  const before = JSON.stringify([...h.disk])
  h.calls.length = 0
  await assert.rejects(h.controller.buy(), { code: 'PAYMENT_RECORDS_INVALID' })
  assert.deepEqual(h.calls, [])
  assert.equal(JSON.stringify([...h.disk]), before)
}
{
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const record = h.controller.list()[0], key = [...h.disk.keys()][0]
  h.disk.set(key, [{ ...record, mayHaveInvoked: false }, record])
  h.overrides.failWrites = true
  h.calls.length = 0
  await assert.rejects(h.controller.buy(record.clientRequestId), { code: 'PAYMENT_STORAGE_FAILED' })
  assert.deepEqual(h.calls, [])
  assert.equal(h.disk.get(key).length, 2)
}
for (const invalid of [undefined, null, 2, 'unknown', {}, 'pending']) {
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const record = h.controller.list()[0]
  // pending delivery with ungranted entitlement is also contradictory.
  h.overrides.getOrder = (n) => ({ orderNo: n, paymentStatus: 'paid',
    entitlementStatus: invalid === 'pending' ? 'not_ready' : 'granted', deliveryStatus: invalid })
  h.calls.length = 0
  await assert.rejects(h.controller.query(record.clientRequestId), { code: 'PAYMENT_RESPONSE_INVALID' })
  assert.deepEqual(h.calls, ['get'], 'bad GET: reconcile/entitlement/refresh/delivery all zero')
  assert.equal(h.controller.list()[0].hint, record.hint)
}
for (const endpoint of ['create', 'reconcile', 'entitlement', 'delivery']) {
  const h = harness()
  const original = h.api[endpoint]
  h.api[endpoint] = async (...args) => {
    const response = await original(...args)
    delete response[endpoint === 'entitlement' ? 'entitlementStatus' : 'deliveryStatus']
    return response
  }
  await assert.rejects(h.controller.buy(), { code: 'PAYMENT_RESPONSE_INVALID' })
  if (endpoint === 'create') assert(!h.calls.includes('invoke'))
  if (endpoint === 'reconcile') assert(!h.calls.includes('entitlement'))
  if (endpoint === 'entitlement') assert(!h.calls.includes('refresh') && !h.calls.includes('delivery'))
}
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b }); return { promise, resolve, reject } }
{
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const record = h.controller.list()[0], oldGet = deferred(), newGet = deferred()
  h.calls.length = 0
  h.overrides.getOrder = () => oldGet.promise
  const old = h.controller.query(record.clientRequestId)
  await Promise.resolve()
  h.controller.pause()
  h.controller.resume()
  h.overrides.getOrder = () => newGet.promise
  const current = h.controller.query(record.clientRequestId)
  await Promise.resolve()
  oldGet.resolve(h.order(record.orderNo))
  await old
  assert.deepEqual(h.calls, ['get', 'get'], 'old GET cannot reconcile after resume')
  assert.equal(h.controller.query(record.clientRequestId), current, 'old finally cannot release new lock')
  newGet.resolve(h.order(record.orderNo))
  await current
  assert.deepEqual(h.calls, ['get', 'get', 'reconcile'])
  const late = deferred()
  h.overrides.getOrder = () => late.promise
  const pending = h.controller.query(record.clientRequestId)
  await Promise.resolve()
  h.controller.dispose()
  h.controller.resume()
  const disk = JSON.stringify([...h.disk])
  late.resolve(h.order(record.orderNo, 'paid', 'granted', 'delivered'))
  await pending
  assert.equal(JSON.stringify([...h.disk]), disk)
  const count = h.calls.length
  await h.controller.query(record.clientRequestId)
  assert.equal(h.calls.length, count, 'disposed controller cannot resume')
}
for (const result of ['unknown', 'cancelled']) {
  const h = harness(), late = deferred()
  h.api.invoke = async () => { h.calls.push('invoke'); return late.promise }
  const purchase = h.controller.buy()
  while (!h.calls.includes('invoke')) await Promise.resolve()
  h.controller.pause(); h.controller.resume()
  const before = JSON.stringify([...h.disk])
  late.resolve(result)
  await purchase
  assert(!h.calls.includes('get'))
  assert.equal(JSON.stringify([...h.disk]), before)
  assert.equal(h.controller.list()[0].mayHaveInvoked, true)
}
console.log('Review fixtures: duplicates/conflicts, per-endpoint states, missing deliveryStatus (all downstream=0), epochs and late callbacks passed.')

const recoveryRow = (n = 1, state = {}) => ({ orderNo: `VP${n.toString(16).toUpperCase().padStart(30, '0')}`, clientRequestId: `recovery-intent-${n}`, paymentStatus: 'pending', entitlementStatus: 'not_ready', deliveryStatus: 'not_ready', createdAt: '2026-09-04T00:00:00.000Z', updatedAt: '2026-09-04T00:00:01.000Z', ...state })
const recoveryPage = (orders, nextCursor = null) => ({ ok: true, orders, nextCursor })
for (const state of [{}, { paymentStatus: 'paid' }, { paymentStatus: 'paid', entitlementStatus: 'granted', deliveryStatus: 'confirming' }, { paymentStatus: 'paid', entitlementStatus: 'granted', deliveryStatus: 'manual_review' }]) {
  const h = harness(), found = recoveryRow(100, state)
  h.api.discover = async () => { h.calls.push('discover'); return recoveryPage([found]) }
  await h.controller.discover()
  assert.deepEqual(h.calls, ['discover'], 'discovery itself never starts single-order recovery')
  assert.equal(h.controller.list()[0].mayHaveInvoked, true)
  h.overrides.getOrder = () => found
  await h.controller.query(found.clientRequestId)
  await h.reopen().query(found.clientRequestId)
  assert.equal(h.calls.filter((c) => c === 'invoke').length, 0)
  console.log(`Empty storage ${found.paymentStatus}/${found.entitlementStatus}/${found.deliveryStatus}: native payment calls=0`)
}
{
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const old = h.controller.list()[0], key = [...h.disk.keys()][0]
  h.disk.set(key, [{ ...old, mayHaveInvoked: false }])
  const found = recoveryRow(1, { clientRequestId: old.clientRequestId, orderNo: old.orderNo })
  h.api.discover = async () => recoveryPage([found, recoveryRow(100)])
  await h.controller.discover()
  assert.equal(h.controller.list().length, 2)
  assert(h.controller.list().every((r) => r.mayHaveInvoked))
  const before = JSON.stringify([...h.disk])
  for (const rows of [[{ ...found, orderNo: recoveryRow(2).orderNo }], [{ ...found, clientRequestId: 'different-intent' }]]) {
    h.api.discover = async () => recoveryPage(rows)
    await assert.rejects(h.controller.discover(), { code: 'PAYMENT_RECORDS_INVALID' })
    assert.equal(JSON.stringify([...h.disk]), before)
  }
  h.api.discover = async () => recoveryPage([])
  await h.controller.discover()
  assert.equal(JSON.stringify([...h.disk]), before)
  h.api.discover = async () => { throw new Error('network') }
  await assert.rejects(h.controller.discover())
  assert.equal(JSON.stringify([...h.disk]), before)
  h.overrides.rejectConfirmation = true
  await h.controller.buy()
  assert.equal(h.confirmations.at(-1), EXTRA_PURCHASE_WARNING)
  h.api.discover = async () => recoveryPage([recoveryRow(200)])
  h.overrides.failWrites = true
  await assert.rejects(h.controller.discover(), { code: 'PAYMENT_STORAGE_FAILED' })
  assert.equal(JSON.stringify([...h.disk]), before)
  h.overrides.failWrites = false
  h.overrides.failReadbackOnce = true
  await assert.rejects(h.controller.discover(), { code: 'PAYMENT_STORAGE_FAILED' })
  assert.equal(JSON.stringify([...h.disk]), before, 'readback failure restores the original records')
}
{
  const h = harness(), first = Array.from({ length: 20 }, (_, i) => recoveryRow(i + 1))
  const cursors = []
  h.api.discover = async (_, cursor) => { cursors.push(cursor); return cursor === null ? recoveryPage(first, first[19].orderNo) : recoveryPage([recoveryRow(21)]) }
  const page = await h.controller.discover()
  assert.equal(cursors.length, 1)
  await h.controller.discover(page.nextCursor)
  assert.equal(h.controller.list().length, 21)
  assert.deepEqual(cursors, [null, first[19].orderNo])
}
for (const change of ['pause', 'dispose', 'user', 'backend', 'token', 'environment']) {
  const h = harness(), late = deferred()
  h.api.discover = () => late.promise
  const old = h.controller.discover()
  await Promise.resolve()
  assert.equal(h.controller.buy(), old, 'discovery and purchase share operation identity')
  if (change === 'pause') { h.controller.pause(); h.controller.resume() }
  else if (change === 'dispose') h.controller.dispose()
  else h.setOwner(change === 'user' ? { userId: '43' } : change === 'backend' ? { baseUrl: 'https://other.test' } : change === 'token' ? { token: 'other' } : { environment: 'production' })
  late.resolve(recoveryPage([recoveryRow()]))
  if (['pause', 'dispose'].includes(change)) await old
  else await assert.rejects(old)
  assert.equal(h.disk.size, 0)
  assert.deepEqual(h.calls, [])
}
console.log('Recovery controller: cross-device, merge, conflicts, empty/failure preservation, paging, epoch and shared lock passed.')

{
  const h = harness(), late = deferred(), newer = deferred()
  h.api.discover = () => late.promise
  const old = h.controller.discover()
  await Promise.resolve()
  h.controller.pause(); h.controller.resume()
  h.api.discover = () => newer.promise
  const current = h.controller.discover()
  await Promise.resolve()
  late.resolve(recoveryPage([recoveryRow(100)])); await old
  assert.equal(h.controller.buy(), current, 'old discovery finally cannot unlock the newer discovery')
  assert.equal(h.disk.size, 0)
  newer.resolve(recoveryPage([recoveryRow(101)])); await current
  assert.equal(h.controller.list()[0].orderNo, recoveryRow(101).orderNo)
  const recoveredId = h.controller.list()[0].clientRequestId
  await h.controller.buy()
  assert.equal(h.confirmations.at(-1), EXTRA_PURCHASE_WARNING)
  assert.equal(h.controller.list().length, 2)
  assert.notEqual(h.controller.list()[0].clientRequestId, recoveredId)
  assert.equal(h.calls.filter((c) => c === 'invoke').length, 1, 'only the explicitly confirmed NEW order invokes payment')
}

{
  const h = harness({ unpaid: true })
  await h.controller.buy()
  const record = h.controller.list()[0], key = [...h.disk.keys()][0]
  h.disk.set(key, [{ ...record, orderNo: '', mayHaveInvoked: false }, record])
  assert.equal(h.controller.list()[0].orderNo, record.orderNo)
  assert.equal(h.controller.list()[0].mayHaveInvoked, true)
  await h.controller.buy(record.clientRequestId)
  assert.equal(h.calls.filter((c) => c === 'invoke').length, 1)
}
for (const endpoint of ['prepare', 'create', 'entitlement', 'refresh', 'delivery']) {
  const h = harness(), late = deferred(), original = h.api[endpoint]
  let response, waiting = false
  h.api[endpoint] = async (...args) => { response = await original(...args); waiting = true; return late.promise }
  const operation = h.controller.buy()
  while (!waiting) await Promise.resolve()
  h.controller.pause(); h.controller.resume()
  const snapshot = JSON.stringify([...h.disk]), count = h.calls.length
  late.resolve(response)
  await operation
  assert.equal(h.calls.length, count, `${endpoint}: no downstream action from old epoch`)
  assert.equal(JSON.stringify([...h.disk]), snapshot, `${endpoint}: no stale persistence`)
}

{
  const h = harness({ priceFen: 9800, unpaid: true })
  await h.controller.buy(undefined, 'membership_365d')
  const record = h.controller.list()[0]
  assert.equal(record.sku, 'membership_365d')
  assert.equal(record.priceFen, 9800)
  assert(h.confirmations[0].includes('365天') && h.confirmations[0].includes('¥98.00'))
  h.api.product = () => ({ priceFen: 1200 })
  const before = h.calls.filter(c => Array.isArray(c) && c[0] === 'create').length
  await h.controller.buy(record.clientRequestId, 'membership_30d_v2')
  assert.equal(h.controller.list()[0].priceFen, 9800)
  assert.equal(h.calls.filter(c => Array.isArray(c) && c[0] === 'create').length, before)
}
{
  const h = harness({ createFailure: true })
  await assert.rejects(h.controller.buy())
  const key = [...h.disk.keys()][0], old = h.disk.get(key)[0]
  delete old.sku; delete old.priceFen
  old.orderNo = 'VP' + 'A'.repeat(30)
  h.disk.set(key, [old])
  const legacy = { internalSku: 'membership_30d', priceFen: 3000, displayName: '30天学习会员', durationSeconds: 30 * 86400 }
  h.api.get = async () => ({ ...h.order(old.orderNo), product: legacy })
  h.api.create = async (_owner, id, _code, _run, sku) => {
    assert.equal(sku, legacy.internalSku)
    return { ...h.order(old.orderNo), product: legacy, paymentParams: paymentParams(old.orderNo, legacy.priceFen) }
  }
  h.api.invoke = async (_owner, params, _no, _run, product) => {
    assert.equal(JSON.parse(params.signData).goodsPrice, 3000)
    assert.equal(product.durationSeconds, 30 * 86400)
    return 'unknown'
  }
  await h.controller.buy(old.clientRequestId, 'membership_365d')
  assert(h.confirmations.at(-1).includes('¥30.00'))
  assert.equal(h.controller.list()[0].priceFen, 3000)
}
console.log('Yearly purchase and legacy cache recovery keep the saved product.')

// Callback commits after the first GET but before payment reconciliation.
// A 409 is never success by itself; exactly one fresh same-order GET decides.
for (const scenario of ['completed', 'pending', 'granted-only', 'wrong-order', 'other-conflict', 'wrong-http', 'read-failed', 'hidden']) {
  const h = harness()
  const conflict = Object.assign(new Error('conflict'), { code: scenario === 'other-conflict' ? 'PAYMENT_ORDER_CONFLICT' : 'PAYMENT_ORDER_NOT_RECONCILABLE' })
  let gets = 0
  h.api.get = async (_owner, n) => {
    h.calls.push('get'); ++gets
    if (gets === 1) return h.order(n)
    if (scenario === 'read-failed') throw Object.assign(new Error('network'), { code: 'PAYMENT_NETWORK_UNKNOWN' })
    if (scenario === 'hidden') h.controller.pause()
    if (scenario === 'pending') return h.order(n)
    if (scenario === 'granted-only') return h.order(n, 'paid', 'granted', 'pending')
    return h.order(scenario === 'wrong-order' ? 'VP' + 'F'.repeat(30) : n, 'paid', 'granted', 'delivered')
  }
  h.api.reconcile = async (_owner, _n, _run, report) => {
    h.calls.push('reconcile')
    report({ httpStatus: scenario === 'wrong-http' ? 503 : 409, code: conflict.code })
    throw conflict
  }
  h.api.entitlement = async () => assert.fail('callback already grants membership; never regrant')
  h.api.delivery = async () => assert.fail('do not dispatch on reconciliation conflict')
  let refreshed = 0
  const expiry = '2027-01-10T07:07:11.000Z'
  h.api.refresh = async () => { ++refreshed; h.calls.push('refresh'); return { membershipActive: true, membershipExpireAt: expiry } }
  let failure
  try { await h.controller.buy() } catch (error) { failure = error }
  const record = h.controller.list()[0]
  if (scenario === 'completed') {
    assert.equal(failure, undefined)
    assert.equal(record.hint, 'delivered')
    assert.equal(refreshed, 1)
    assert(h.calls.includes('display-granted'))
    assert.equal(recordMessage(record), '会员已到账')
  } else {
    assert.notEqual(record.hint, 'delivered', scenario)
    assert.equal(refreshed, 0, scenario)
  }
  assert.equal(gets, ['other-conflict', 'wrong-http'].includes(scenario) ? 1 : 2, scenario)
}
console.log('Reconcile callback-race regression tests passed')

// Execute the real Vue page methods/computed values with the real controller.
const { readFile } = await import('node:fs/promises')
const pageUrl = new URL('../miniapp-uni/word-app1/pages/learning-benefits/index.vue', import.meta.url)
const pageSource = await readFile(pageUrl, 'utf8')
const pageScript = pageSource.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import (\w+) from '[^']+\.vue'\r?\n/gm, 'const $1 = {}\n').replace(/from '([^']+)'/g, (_, path) => `from '${new URL(path, pageUrl).href}'`)
const pageComponent = (await import(`data:text/javascript,${encodeURIComponent(pageScript)}`)).default
const actualPage = pageComponent.data()
for (const [name, fn] of Object.entries(pageComponent.methods)) actualPage[name] = fn.bind(actualPage)
for (const [name, fn] of Object.entries(pageComponent.computed)) Object.defineProperty(actualPage, name, { get: () => fn.call(actualPage) })
const pageHarness = harness({ onEntitlement: value => { actualPage.entitlement = value } })
let pageGets = 0
pageHarness.api.get = async (_owner, n) => ++pageGets === 1 ? pageHarness.order(n) : pageHarness.order(n, 'paid', 'granted', 'delivered')
pageHarness.api.reconcile = async (_owner, _n, _run, report) => {
  report({ httpStatus: 409, code: 'PAYMENT_ORDER_NOT_RECONCILABLE' })
  throw Object.assign(new Error('callback won'), { code: 'PAYMENT_ORDER_NOT_RECONCILABLE' })
}
pageHarness.api.entitlement = async () => assert.fail('must not grant again')
pageHarness.api.delivery = async () => assert.fail('must not send delivery')
pageHarness.api.refresh = async () => ({ membershipActive: true, membershipExpireAt: '2027-01-10T07:07:11.000Z' })
actualPage.purchase = pageHarness.controller
actualPage.pageVisible = true; actualPage.pageDisposed = false
actualPage.message = '支付结果尚未确认'
await actualPage.run(() => pageHarness.controller.buy())
assert.equal(pageGets, 2)
assert.equal(actualPage.message, '')
assert.equal(actualPage.pendingRecord, null)
assert.equal(actualPage.records[0].hint, 'delivered')
assert.equal(actualPage.statusText(actualPage.records[0]), '会员已到账')
assert.equal(actualPage.isFinished(actualPage.records[0]), true)
assert.equal(actualPage.expiryText, '2027-01-10')
console.log('Actual Vue page clears pending notice and refreshes expiry after callback/409 race')
