import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { createUserEntitlementStore } from '../server/user-entitlement-store.mjs'

process.env.TZ = 'Asia/Shanghai'
assert.equal(process.env.VIRTUAL_PAYMENT_TEST_DB_HOST, '127.0.0.1')
assert.equal(process.env.VIRTUAL_PAYMENT_TEST_DB_PORT, '3308')
assert.equal(process.env.VIRTUAL_PAYMENT_TEST_ALLOW_DESTRUCTIVE, 'local-docker-virtual-payment-only')
const config = {
  host: '127.0.0.1', port: 3308, user: process.env.VIRTUAL_PAYMENT_TEST_DB_USER,
  password: process.env.VIRTUAL_PAYMENT_TEST_DB_PASSWORD
}
assert(config.user && config.password)
const database = 'virtual_payment_closeout_test_' + crypto.randomBytes(6).toString('hex')
assert.match(database, /^virtual_payment_closeout_test_[a-f0-9]{12}$/)
const quotedDatabase = String.fromCharCode(96) + database + String.fromCharCode(96)
const start = new Date('2026-11-11T07:07:11.000Z')
const end = new Date('2026-12-11T07:07:11.000Z')
let root, local, utc, pool, created = false, readSql
try {
  root = await mysql.createConnection(config)
  await root.query('CREATE DATABASE ' + quotedDatabase)
  created = true
  local = await mysql.createConnection({ ...config, database })
  utc = await mysql.createConnection({ ...config, database, timezone: 'Z' })
  for (const name of ['004_create_user_entitlements.sql', '005_create_entitlement_transactions.sql']) {
    const sql = await readFile(new URL('../database/migrations/' + name, import.meta.url), 'utf8')
    const create = sql.match(/^CREATE TABLE IF NOT EXISTS[\s\S]*?;/m)
    assert(create)
    await local.query(create[0])
  }
  pool = mysql.createPool({ ...config, database, connectionLimit: 2 })
  const recordingPool = {
    async getConnection() {
      const connection = await pool.getConnection()
      return {
        async execute(sql, params) { readSql = sql; return connection.execute(sql, params) },
        release() { connection.release() }
      }
    }
  }
  const store = createUserEntitlementStore({ pool: recordingPool })
  const cases = [
    { name: 'payment UTC', writer: utc, source: 'wechat_order' },
    { name: 'book local', writer: local, source: 'redemption_code' },
    { name: 'admin local', writer: local, source: 'admin_gift' },
    { name: 'revoke local', writer: local, source: 'membership_grant_revoke', revoke: true },
    { name: 'legacy unaudited local', writer: local, noAudit: true },
    { name: 'quota after payment', writer: utc, source: 'wechat_order', quotaAfter: true },
    { name: 'future ledger cannot change old snapshot', writer: utc, source: 'wechat_order', futureLedger: true },
    { name: 'unmatched audit preserves local value', writer: local, source: 'admin_gift', unmatched: true }
  ]
  for (const [index, fixture] of cases.entries()) {
    const userId = index + 1
    let lastTransactionId = null
    const insertLedger = async (type, metadata) => {
      const unique = 'closeout-' + crypto.randomUUID()
      const [result] = await fixture.writer.execute(
        'INSERT INTO entitlement_transactions (transaction_id, user_id, transaction_type, amount, balance_after, source, source_id, idempotency_key, metadata_json) VALUES (?, ?, ?, 0, 0, ?, ?, ?, ?)',
        [unique, userId, type, fixture.source || 'legacy', fixture.name, unique, JSON.stringify(metadata)])
      return result.insertId
    }
    if (!fixture.noAudit) {
      const auditEnd = fixture.unmatched ? '2027-01-01T00:00:00.000Z' : end.toISOString()
      lastTransactionId = await insertLedger(fixture.revoke ? 'MEMBERSHIP_REVOKE' : 'MEMBERSHIP_GRANT',
        fixture.revoke ? { membershipExpireAtAfter: auditEnd } : { effectiveStartAt: start.toISOString(), effectiveEndAt: auditEnd })
      if (fixture.quotaAfter) lastTransactionId = await insertLedger('REGISTER_BONUS', {})
    }
    await fixture.writer.execute(
      'INSERT INTO user_entitlements (user_id, membership_type, membership_status, membership_started_at, membership_expire_at, last_transaction_id) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, 'monthly', 'active', start, end, lastTransactionId])
    if (fixture.futureLedger) await insertLedger('MEMBERSHIP_GRANT', { effectiveEndAt: '2027-01-01T00:00:00.000Z' })
    const before = (await local.execute('SELECT CAST(membership_started_at AS CHAR) AS start_text, CAST(membership_expire_at AS CHAR) AS end_text FROM user_entitlements WHERE user_id = ?', [userId]))[0]
    const actual = await store.getUserEntitlement(String(userId))
    assert.equal(actual.membershipStartedAt, start.toISOString(), fixture.name)
    assert.equal(actual.membershipExpireAt, end.toISOString(), fixture.name)
    assert.equal(Date.parse(actual.membershipExpireAt) - Date.parse(actual.membershipStartedAt), 2592000000)
    const after = (await local.execute('SELECT CAST(membership_started_at AS CHAR) AS start_text, CAST(membership_expire_at AS CHAR) AS end_text FROM user_entitlements WHERE user_id = ?', [userId]))[0]
    assert.deepEqual(after, before, 'reads must not rewrite existing membership data')
    console.log('PASS ' + fixture.name)
  }
  assert(readSql.includes('membership_time_audit'))
  const lockingSql = readSql.replace('DESC LIMIT 1)', 'DESC LIMIT 1 FOR UPDATE)') + ' FOR UPDATE'
  await local.beginTransaction()
  await local.execute(lockingSql, [1])
  await local.rollback()
  console.log('PASS locking read SQL')
} finally {
  if (pool) await pool.end()
  if (local) await local.end()
  if (utc) await utc.end()
  if (root) {
    try {
      if (created) await root.query('DROP DATABASE ' + quotedDatabase)
      const [remaining] = await root.execute('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?', [database])
      assert.equal(remaining.length, 0, 'isolated database must be removed')
    } finally { await root.end() }
  }
}
console.log('Payment closeout isolated MySQL read compatibility passed with no database residue.')
