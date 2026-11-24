import { MEMBERSHIP_PLANS } from '../miniapp-uni/word-app1/common/membership-products.js'
import assert from 'node:assert/strict'
import { appleQueryResult } from './fixtures/virtual-payment-apple.mjs'

import { normalizeVerifiedWechatDeliveryQueryFact } from '../server/virtual-payment-delivery.mjs'
import { createVirtualPaymentService } from '../server/virtual-payment-service.mjs'
import { createVirtualPaymentClient } from '../server/virtual-payment-client.mjs'

const ORDER_NO = 'VPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
const NOW = new Date('2026-09-02T00:00:00.000Z')
const env = {
  VIRTUAL_PAYMENT_ENABLED: 'true',
  VIRTUAL_PAYMENT_ENV: 'sandbox',
  VIRTUAL_PAYMENT_SANDBOX_USER_IDS: '42',
  WECHAT_VIRTUAL_PAYMENT_SANDBOX_OFFER_ID: 'sandbox.offer-001',
  WECHAT_VIRTUAL_PAYMENT_SANDBOX_PRODUCT_ID: 'sandbox-product',
  WECHAT_VIRTUAL_PAYMENT_SANDBOX_APP_KEY: 'sandbox-key'
}
const order = Object.freeze({
  id: '7', orderNo: ORDER_NO, userId: '42', providerOrderId: 'WXORDER1',
  productId: 'sandbox-product',
  providerTransactionId: 'WXPAY1', paymentStatus: 'paid', entitlementStatus: 'granted',
  deliveryStatus: 'confirming', internalSku: 'membership_30d', productName: '30天学习会员',
  quantity: 1, unitPriceFen: 3000, orderAmountFen: 3000, currency: 'CNY',
  environment: 'sandbox', wechatEnv: 1, paymentChannel: 'wechat_virtual_payment', clientPlatform: 'android',
  paidAt: new Date(NOW.getTime() - 3600_000).toISOString(), version: 9
})
const query4 = Object.freeze({
  orderId: ORDER_NO, wechatOrderId: 'WXORDER1', wechatPaymentOrderId: 'WXPAY1',
  status: 4, orderType: 0, orderFeeFen: 3000, paidFeeFen: 3000,
  paidAtSeconds: Math.floor(NOW.getTime() / 1000) - 3600,
  providedAtSeconds: Math.floor(NOW.getTime() / 1000) - 600,
  environmentType: 2, environment: 'sandbox'
})
const sandboxTestOrder = Object.freeze({ ...order, productId: 'sandbox-test-product', unitPriceFen: 100, orderAmountFen: 100 })
const sandboxTestQuery = Object.freeze({ ...query4, orderFeeFen: 100, paidFeeFen: 100 })
const sandboxTestFact = normalizeVerifiedWechatDeliveryQueryFact(sandboxTestQuery, sandboxTestOrder, {
  queryOperationId: 'f'.repeat(64), querySequence: 1, claimedOrderVersion: order.version, now: NOW.getTime()
})
assert.equal(sandboxTestFact.orderAmountFen, 100)
assert.equal(sandboxTestFact.paidAmountFen, 100)
assert.throws(() => normalizeVerifiedWechatDeliveryQueryFact(query4, sandboxTestOrder, {
  queryOperationId: 'f'.repeat(64), querySequence: 1, claimedOrderVersion: order.version, now: NOW.getTime()
}), (error) => error.code === 'PAYMENT_DELIVERY_QUERY_INVALID')

const productionOrder = Object.freeze({ ...order, environment: 'production', wechatEnv: 0, productId: 'production-product' })
const productionQuery = Object.freeze({ ...query4, environment: 'production', environmentType: 1 })
const productionFact = normalizeVerifiedWechatDeliveryQueryFact(productionQuery, productionOrder, {
  queryOperationId: 'd'.repeat(64), querySequence: 1, claimedOrderVersion: order.version, now: NOW.getTime()
})
assert.equal(productionFact.environment, 'production')
assert.equal(productionFact.wechatEnv, 0)
assert.equal(productionFact.environmentType, 1)
assert.throws(() => normalizeVerifiedWechatDeliveryQueryFact(query4, productionOrder, {
  queryOperationId: 'd'.repeat(64), querySequence: 1, claimedOrderVersion: order.version, now: NOW.getTime()
}), (error) => error.code === 'PAYMENT_DELIVERY_QUERY_INVALID')

function baseStore(overrides = {}) {
  return {
    async findByUserAndClientRequestId() { return null },
    async findByUserAndOrderNo() { return order },
    async createOrder() { throw new Error('not used') },
    async markOrderPending() { throw new Error('not used') },
    ...overrides
  }
}

function serviceWith({ store, client, identityStore, messagePushEnabled = false } = {}) {
  return createVirtualPaymentService({
    env,
    now: () => new Date(NOW),
    store,
    messagePushEnabled,
    virtualPaymentClient: client,
    identityStore: identityStore || { async findWechatOpenidByUserIdForPayment() { return 'openid-42' } },
    paymentSessionService: { async exchangeAndVerifyPaymentSession() { throw new Error('not used') } },
    signingService: { createPaymentParameters() { throw new Error('not used') } }
  })
}

{
  let claimContext = null
  let notifyCalls = 0
  const store = baseStore({
    async claimDeliveryWork(_userId, _orderNo, context) {
      claimContext = context
      return { action: 'wait', order: { ...order, deliveryStatus: 'pending' } }
    },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact() { throw new Error('must not run') }
  })
  const service = serviceWith({
    store, messagePushEnabled: true,
    client: {
      async notifyProvideGoods() { notifyCalls += 1 },
      async queryOrder() { throw new Error('must not run') }
    }
  })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(claimContext.messagePushEnabled, true)
  assert.equal(result.deliveryStatus, 'pending')
  assert.equal(notifyCalls, 0)
}

function queryWork(operationId) {
  return {
    action: 'query', order, attempt: { operationId },
    query: { operationId, querySequence: 1, claimedOrderVersion: order.version }
  }
}

for (const historicalEnv of [
  env,
  {
    ...env,
    VIRTUAL_PAYMENT_SANDBOX_TEST_PRODUCT_ENABLED: 'true',
    WECHAT_VIRTUAL_PAYMENT_SANDBOX_TEST_PRODUCT_ID: 'rotated-sandbox-test-product'
  }
]) {
  const historicalOrder = Object.freeze({
    ...sandboxTestOrder,
    productId: 'retired-sandbox-test-product'
  })
  let appliedContext
  const store = baseStore({
    async findByUserAndOrderNo() { return historicalOrder },
    async claimDeliveryWork() {
      return {
        action: 'query', order: historicalOrder, attempt: { operationId: '8'.repeat(64) },
        query: { operationId: '8'.repeat(64), querySequence: 1, claimedOrderVersion: historicalOrder.version }
      }
    },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact(userId, orderNo, fact, context) {
      appliedContext = context
      assert.equal(fact.orderAmountFen, 100)
      return { action: 'wait', deliveryStatus: 'confirming', idempotent: false }
    }
  })
  const service = createVirtualPaymentService({
    env: historicalEnv,
    now: () => new Date(NOW),
    store,
    virtualPaymentClient: {
      async notifyProvideGoods() { throw new Error('must not notify') },
      async queryOrder() { return { ...sandboxTestQuery, status: 3, providedAtSeconds: 0 } }
    },
    identityStore: { async findWechatOpenidByUserIdForPayment() { return 'openid-42' } },
    paymentSessionService: { async exchangeAndVerifyPaymentSession() { throw new Error('not used') } },
    signingService: { createPaymentParameters() { throw new Error('not used') } }
  })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(result.deliveryStatus, 'confirming')
  assert.equal(appliedContext.expectedProductId, 'retired-sandbox-test-product')
  assert.equal(appliedContext.expectedPriceFen, 100)
}

{
  const calls = []
  const store = baseStore({
    async claimDeliveryWork() { calls.push('claim'); return { action: 'notify', attempt: { operationId: 'a'.repeat(64) } } },
    async markDeliveryDispatching() { calls.push('dispatch') },
    async finishDeliveryNotify(userId, orderNo, operationId, result) {
      calls.push(`finish:${result.kind}`); return { deliveryStatus: 'delivered' }
    },
    async applyDeliveryQueryFact() { throw new Error('not used') }
  })
  const service = serviceWith({
    store,
    client: {
      async notifyProvideGoods(input) { calls.push(`http:${input.orderNo}`); return { accepted: true } },
      async queryOrder() { throw new Error('not used') }
    }
  })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.deepEqual(calls, ['claim', 'dispatch', `http:${ORDER_NO}`, 'finish:success'])
  assert.equal(result.deliveryStatus, 'delivered')
}

{
  let notifyCalls = 0
  const store = baseStore({
    async claimDeliveryWork() { return { action: 'delivered', order: { ...order, deliveryStatus: 'delivered' } } },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact() { throw new Error('must not run') }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() { notifyCalls += 1 }, async queryOrder() { throw new Error('must not run') }
  } })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(result.idempotent, true)
  assert.equal(notifyCalls, 0)
}

{
  const store = baseStore({
    async claimDeliveryWork() { return queryWork('9'.repeat(64)) },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact() { throw new Error('must not apply mismatched paid time') }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() { throw new Error('must not notify') },
    async queryOrder() { return { ...query4, paidAtSeconds: query4.paidAtSeconds + 1 } }
  } })
  await assert.rejects(
    service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO }),
    (error) => error.code === 'PAYMENT_DELIVERY_QUERY_INVALID'
  )
}

for (const [status, expectedDeliveryStatus] of [[3, 'confirming'], [6, 'manual_review']]) {
  let notifyCalls = 0
  let observedStatus = null
  const store = baseStore({
    async claimDeliveryWork() { return queryWork('e'.repeat(64)) },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact(userId, orderNo, fact) {
      observedStatus = fact.wechatStatus
      return {
        action: expectedDeliveryStatus === 'manual_review' ? 'manual_review' : 'wait',
        deliveryStatus: expectedDeliveryStatus,
        idempotent: false
      }
    }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() { notifyCalls += 1 },
    async queryOrder() {
      return { ...query4, status, providedAtSeconds: 0 }
    }
  } })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(observedStatus, status)
  assert.equal(result.deliveryStatus, expectedDeliveryStatus)
  assert.equal(notifyCalls, 0)
}

const safeDeliveryNotifyCodes = [
  'VIRTUAL_PAYMENT_CLIENT_TIMEOUT',
  'VIRTUAL_PAYMENT_CLIENT_UNAVAILABLE',
  'VIRTUAL_PAYMENT_HTTP_ERROR',
  'VIRTUAL_PAYMENT_WECHAT_ERROR',
  'VIRTUAL_PAYMENT_RESPONSE_INVALID',
  'VIRTUAL_PAYMENT_RESPONSE_TOO_LARGE',
  'VIRTUAL_PAYMENT_UNEXPECTED_RESPONSE'
]
const deliveryNotifyErrorCases = [
  ...safeDeliveryNotifyCodes.map((code) => ({ label: code, hasCode: true, code, expectedCode: code })),
  { label: 'missing code', hasCode: false },
  { label: 'number code', hasCode: true, code: 503 },
  { label: 'object code', hasCode: true, code: { fixture: true } },
  { label: 'control-character code', hasCode: true, code: 'BAD\u0000CODE\n' },
  { label: 'URL and token-shaped code', hasCode: true, code: 'https://invalid.example/test?access_token=FAKE_TEST_TOKEN' },
  { label: 'overlong code', hasCode: true, code: 'X'.repeat(65) },
  { label: 'unknown string code', hasCode: true, code: 'SENSITIVE_INTERNAL_FAILURE' }
]

for (const { label, hasCode, code, expectedCode = 'DELIVERY_NOTIFY_UNCERTAIN' } of deliveryNotifyErrorCases) {
  const results = []
  let claimCalls = 0
  let notifyCalls = 0
  let queryCalls = 0
  const store = baseStore({
    async claimDeliveryWork() {
      claimCalls += 1
      return claimCalls === 1
        ? { action: 'notify', attempt: { operationId: 'b'.repeat(64) } }
        : queryWork('f'.repeat(64))
    },
    async markDeliveryDispatching() {},
    async finishDeliveryNotify(userId, orderNo, operationId, result) {
      results.push(result)
      return { deliveryStatus: result.kind === 'uncertain' ? 'confirming' : 'retryable_failed' }
    },
    async applyDeliveryQueryFact(userId, orderNo, fact) {
      assert.equal(fact.wechatStatus, 2)
      return { action: 'wait', deliveryStatus: 'confirming', idempotent: false }
    }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() {
      notifyCalls += 1
      const error = new Error('fixture message with https://invalid.example and access_token=FAKE_TEST_TOKEN')
      if (hasCode) error.code = code
      throw error
    },
    async queryOrder() {
      queryCalls += 1
      return { ...query4, status: 2, providedAtSeconds: 0 }
    }
  } })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(result.deliveryStatus, 'confirming', label)
  assert.deepEqual(results, [{
    kind: 'uncertain',
    errorCode: expectedCode,
    now: NOW
  }], label)
  assert.equal(notifyCalls, 1, label)
  assert.equal(queryCalls, 0, label)
  const afterQuery = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(afterQuery.deliveryStatus, 'confirming', label)
  assert.equal(claimCalls, 2, label)
  assert.equal(notifyCalls, 1, label)
  assert.equal(queryCalls, 1, label)
}

{
  let notifyCalls = 0
  let queryCalls = 0
  const store = baseStore({
    async claimDeliveryWork() { return queryWork('c'.repeat(64)) },
    async markDeliveryDispatching() { throw new Error('must not run') },
    async finishDeliveryNotify() { throw new Error('must not run') },
    async applyDeliveryQueryFact(userId, orderNo, fact) {
      assert.equal(fact.wechatStatus, 4)
      assert.equal(fact.providedAt.toISOString(), new Date(query4.providedAtSeconds * 1000).toISOString())
      return { action: 'delivered', deliveryStatus: 'delivered', idempotent: false }
    }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() { notifyCalls += 1 },
    async queryOrder(input) { queryCalls += 1; assert.deepEqual(input, { openid: 'openid-42', orderNo: ORDER_NO }); return query4 }
  } })
  const result = await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })
  assert.equal(result.deliveryStatus, 'delivered')
  assert.equal(queryCalls, 1)
  assert.equal(notifyCalls, 0)
}

{
  let notifyCalls = 0
  const store = baseStore({
    async claimDeliveryWork() { return { action: 'notify', attempt: { operationId: 'd'.repeat(64) } } },
    async markDeliveryDispatching() {},
    async finishDeliveryNotify() { throw new Error('database update failed') },
    async applyDeliveryQueryFact() { throw new Error('not used') }
  })
  const service = serviceWith({ store, client: {
    async notifyProvideGoods() { notifyCalls += 1; return { accepted: true } },
    async queryOrder() { throw new Error('not used') }
  } })
  await assert.rejects(service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO }))
  assert.equal(notifyCalls, 1)
}

for (const invalid of [
  {}, { authenticatedUserId: '42' }, { authenticatedUserId: '42', orderNo: ORDER_NO, operationId: 'x' },
  { authenticatedUserId: '42', orderNo: 'bad' }
]) {
  const service = serviceWith({ store: baseStore(), client: { notifyProvideGoods() {}, queryOrder() {} } })
  await assert.rejects(service.deliverOwnedOrder(invalid), (error) => error.code === 'PAYMENT_REQUEST_INVALID')
}

console.log('virtual payment delivery service tests passed')

// Drive the real HTTP client through the existing service. Explicit API errors,
// invalid JSON and unknown JSON must all query before any further dispatch.
for (const notifyReply of ['{"errcode":40001,"errmsg":"invalid"}', '{', '{"unknown":true}', '{"errcode":0,"errmsg":"ok"}']) {
  const calls = []
  let claims = 0
  let storedOutcome
  const client = createVirtualPaymentClient({ env,
    accessTokenProvider: { async getAccessToken() { return 'local-fake-token' } },
    async fetch(url, options) {
      const path = new URL(url).pathname
      calls.push(path)
      if (path === '/xpay/notify_provide_goods') {
        assert.deepEqual(JSON.parse(options.body), { order_id: ORDER_NO, env: 1 })
        return new Response(notifyReply, { status: 200 })
      }
      assert.equal(path, '/xpay/query_order')
      return new Response(JSON.stringify({ errcode: 0, order: {
        order_id: ORDER_NO, wx_order_id: 'WXORDER1', wxpay_order_id: 'WXPAY1',
        status: 2, order_type: 0, order_fee: 3000, paid_fee: 3000,
        paid_time: query4.paidAtSeconds, provide_time: 0, env_type: 2
      } }), { status: 200 })
    }
  })
  const store = baseStore({
    async claimDeliveryWork() { return ++claims === 1
      ? { action: 'notify', attempt: { operationId: 'b'.repeat(64) } }
      : queryWork('f'.repeat(64)) },
    async markDeliveryDispatching() {},
    async finishDeliveryNotify(_user, _order, _operation, outcome) {
      storedOutcome = outcome
      return { deliveryStatus: 'confirming' }
    },
    async applyDeliveryQueryFact(_user, _order, fact) {
      assert.equal(fact.wechatStatus, 2)
      return { action: 'wait', deliveryStatus: 'confirming', idempotent: false }
    },
    async grantTrustedPaidOrderEntitlement() { assert.fail('delivery recovery must not grant membership') }
  })
  const service = serviceWith({ store, client })
  assert.equal((await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })).deliveryStatus, 'confirming')
  assert.equal(storedOutcome.kind, 'uncertain')
  assert.equal((await service.deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })).deliveryStatus, 'confirming')
  assert.deepEqual(calls, ['/xpay/notify_provide_goods', '/xpay/query_order'])
}

// An order already in confirming/uncertain (including the production incident)
// starts with query arbitration. Unknown/undelivered evidence never authorizes resend.
for (const [status, outcome] of [[2, 'confirming'], [3, 'manual_review'], [4, 'delivered']]) {
  const calls = []
  let queries = 0
  const store = baseStore({
    async claimDeliveryWork() { return queryWork('c'.repeat(64)) },
    async markDeliveryDispatching() { assert.fail('must not redispatch uncertain order') },
    async finishDeliveryNotify() { assert.fail('no new delivery attempt allowed') },
    async grantTrustedPaidOrderEntitlement() { assert.fail('membership must remain unchanged') },
    async applyDeliveryQueryFact(_user, _order, fact) {
      assert.equal(fact.wechatStatus, status)
      calls.push('apply')
      return { action: outcome === 'confirming' ? 'wait' : outcome, deliveryStatus: outcome, idempotent: false }
    }
  })
  const client = {
    async notifyProvideGoods() { assert.fail('query evidence must not be bypassed') },
    async queryOrder() {
      ++queries; calls.push('query')
      return { ...query4, status, providedAtSeconds: status === 4 ? query4.providedAtSeconds : 0 }
    }
  }
  assert.equal((await serviceWith({ store, client }).deliverOwnedOrder({ authenticatedUserId: '42', orderNo: ORDER_NO })).deliveryStatus, outcome)
  assert.equal(queries, 1)
  assert.deepEqual(calls, ['query', 'apply'])
}
console.log('notify contract and existing uncertain recovery regression tests passed')

for (const product of MEMBERSHIP_PLANS) for (const environment of ['sandbox', 'production']) {
  const snapshot = { ...order, internalSku: product.internalSku, productName: product.displayName,
    unitPriceFen: product.priceFen, orderAmountFen: product.priceFen,
    environment, wechatEnv: environment === 'production' ? 0 : 1 }
  const query = { ...query4, orderFeeFen: product.priceFen, paidFeeFen: product.priceFen,
    environment, environmentType: environment === 'production' ? 1 : 2 }
  const options = { queryOperationId: 'e'.repeat(64), querySequence: 1, claimedOrderVersion: snapshot.version, now: NOW.getTime() }
  assert.equal(normalizeVerifiedWechatDeliveryQueryFact(query, snapshot, options).orderAmountFen, product.priceFen)
  assert.throws(() => normalizeVerifiedWechatDeliveryQueryFact({ ...query, orderFeeFen: product.priceFen + 1 }, snapshot, options))
}
console.log('Monthly/yearly delivery query validation passed.')

for (const product of MEMBERSHIP_PLANS) {
  const snapshot = { ...order, clientPlatform: 'ios', environment: 'production', wechatEnv: 0,
    internalSku: product.internalSku, productName: product.displayName, unitPriceFen: product.priceFen, orderAmountFen: product.priceFen }
  const query = appleQueryResult(snapshot, NOW, { wechatOrderId: snapshot.providerOrderId,
    wechatPaymentOrderId: snapshot.providerTransactionId, paidAtSeconds: Date.parse(snapshot.paidAt) / 1000 })
  const options = { queryOperationId: 'e'.repeat(64), querySequence: 1, claimedOrderVersion: snapshot.version, now: NOW.getTime() }
  const fact = normalizeVerifiedWechatDeliveryQueryFact(query, snapshot, options)
  assert.equal(fact.orderType, 7)
  for (const orderType of [0, 1, 8]) assert.throws(() => normalizeVerifiedWechatDeliveryQueryFact({ ...query, orderType }, snapshot, options))
  for (const invalidOrder of [{ ...snapshot, clientPlatform: 'android' }, { ...snapshot, environment: 'sandbox', wechatEnv: 1 }]) {
    assert.throws(() => normalizeVerifiedWechatDeliveryQueryFact(query, invalidOrder, options))
  }
}
console.log('Apple delivery query: type 7 preserved for both plans, refund/platform/environment mismatches rejected.')
