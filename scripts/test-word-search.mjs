import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createApiHandler } from '../server/index.mjs'
import { createWordStore } from '../server/word-store.mjs'
import { rankWordSearch, WORD_SEARCH_LIMIT } from '../miniapp-uni/word-app1/common/word-search.js'

// Synthetic records and a unique temporary file only. No production API/data.
const word = (name, extra = {}) => ({ id: `fixture-${name}`, word: name, status: 'published', meaning: '测试释义', ...extra })
const fixtures = [
  word('star'), word('archon'), word('autarchy'), word('archenemy'), word('archaeological'),
  word('ar-', { explanation: 'private full text', parts: [{ text: 'private' }], richTextHtml: '<p>private</p>', examples: [{ en: 'private' }] }),
  word('-ar-', { cardType: '词根' }), word('-ar', { cardType: '后缀' }), word('ar'),
  word('zebra', { basicMeaning: 'ar；斑马', meaning: 'private explanation' }), word('Asia', { meaning: '亚洲' }),
  word('a-r'), word('ar-ray'), word('art', { meaning: '艺术' }),
  word('ar', { id: 'hidden-ar', status: 'draft' })
]
const published = fixtures.filter(item => item.status === 'published')
const names = records => records.map(item => item.word)
const expected = ['ar', '-ar', '-ar-', 'ar-', 'ar-ray', 'archaeological', 'archenemy', 'archon', 'art', 'autarchy', 'star', 'zebra']
for (const query of ['ar', 'AR', '  ar  ']) assert.deepEqual(names(rankWordSearch(published, query)), expected)
assert.equal(rankWordSearch(published, 'ar-')[0].word, 'ar-')
assert.equal(rankWordSearch(published, 'asia')[0].word, 'Asia')
assert.deepEqual(names(rankWordSearch(published, '亚洲')), ['Asia'])
for (const query of ['', '   ', 'no-such-word']) assert.deepEqual(rankWordSearch(published, query), [])
assert.deepEqual(names(rankWordSearch([word('a-r'), word('a--r')], 'ar')), [], 'internal hyphens are significant')
const ties = [word('Archon', { id: 'z' }), word('archon', { id: 'a' })]
assert.deepEqual(rankWordSearch(ties, 'ar').map(item => item.id), ['a', 'z'])
assert.deepEqual(rankWordSearch([...ties].reverse(), 'ar').map(item => item.id), ['a', 'z'])

const overflow = Array.from({ length: 40 }, (_, index) => word(`zstar${String(index).padStart(2, '0')}`))
const data = [...overflow, ...fixtures]
assert.deepEqual(names(rankWordSearch(data.filter(item => item.status === 'published'), 'ar', 20)).slice(0, 9), expected.slice(0, 9))
const tenThousand = Array.from({ length: 9996 }, (_, index) => word(`zstar${index}`))
tenThousand.push(word('ar-'), word('ar'), word('archon'), word('-ar'))
const started = performance.now()
assert.deepEqual(names(rankWordSearch(tenThousand, 'AR', 20)).slice(0, 4), ['ar', '-ar', 'ar-', 'archon'])
console.log(`Shared ranking: 10,000 synthetic summaries, top 20 in ${Math.round(performance.now() - started)} ms`)

const dataUrl = pathToFileURL(join(tmpdir(), `pictographic-search-${process.pid}-${Date.now()}.json`))
const store = createWordStore({ dataPath: dataUrl })
let server
const originalUni = globalThis.uni
try {
  // Write directly to the isolated fixture file to retain raw names/IDs.
  await writeFile(dataUrl, JSON.stringify({ words: data }))
  server = http.createServer(createApiHandler({ store, nodeEnv: 'development' }))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  const get = async query => {
    const response = await fetch(`${base}/api/words?q=${encodeURIComponent(query)}`)
    assert.equal(response.status, 200)
    return response.json()
  }
  const first = await get('ar')
  assert.equal(first.words.length, WORD_SEARCH_LIMIT)
  assert.equal(first.count, first.words.length, 'count describes returned rows, not all matches')
  assert.deepEqual(names(first.words).slice(0, 9), expected.slice(0, 9))
  assert.equal(first.words.some(item => item.id === 'hidden-ar'), false)
  for (const query of ['AR', '  ar  ']) assert.deepEqual((await get(query)).words, first.words)
  assert.equal((await get('ar-')).words[0].id, 'fixture-ar-')
  for (const query of ['Asia', 'asia', '亚洲']) {
    const found = (await get(query)).words[0]
    assert.equal(found.word, 'Asia'); assert.equal(found.id, 'fixture-Asia')
  }
  assert.deepEqual((await get('no-such-word')).words, [])
  const assertBasic = record => {
    assert.equal(record.access.canAccessFull, false)
    assert.equal(record.access.charged, false)
    for (const key of ['parts', 'explanation', 'richTextHtml', 'videoClips', 'examples']) assert.equal(Object.hasOwn(record, key), false, key)
  }
  first.words.forEach(assertBasic)
  assert.deepEqual((await store.listWords({ publishedOnly: false })).map(item => item.id), data.map(item => item.id), 'admin inventory order stays intact')

  let requests = 0
  const storage = new Map()
  globalThis.uni = {
    getStorageSync: key => storage.get(key), setStorageSync: (key, value) => storage.set(key, value), removeStorageSync: key => storage.delete(key),
    request(options) {
      requests++
      const url = new URL(options.url)
      fetch(`${base}${url.pathname}${url.search}`).then(async response => options.success({ statusCode: response.status, data: await response.json() }))
        .catch(error => options.fail({ errMsg: error.message }))
      return { abort() {} }
    }
  }
  const repository = await import('../miniapp-uni/word-app1/common/word-repository.js')
  const remote = await repository.fetchWords('ar')
  assert.deepEqual(remote.map(item => item.id), first.words.map(item => item.id))
  assert.deepEqual(repository.searchWords('AR').filter(item => item.id.startsWith('fixture-')).map(item => item.id), remote.map(item => item.id), 'cache uses identical ranking')
  assert.equal((await repository.fetchWordByWord('ar-')).id, 'fixture-ar-')
  assert.equal((await repository.fetchWords('asia'))[0].word, 'Asia')
  assert.equal(repository.getCachedPublishedRemoteWordById('fixture-Asia').word, 'Asia')
  assert.equal(repository.searchWords('亚洲')[0].word, 'Asia')
  const requestNormally = globalThis.uni.request
  globalThis.uni.request = options => { options.fail({ errMsg: 'isolated failure' }); return { abort() {} } }
  await assert.rejects(repository.fetchWords(' AR '), error => {
    assert.deepEqual(error.fallback.map(item => item.id), repository.searchWords('ar').map(item => item.id))
    error.fallback.forEach(assertBasic)
    return error.remoteFailed === true
  })
  globalThis.uni.request = requestNormally
  const beforeEmpty = requests
  assert.deepEqual(await repository.fetchWords('   '), [])
  assert.equal(requests, beforeEmpty, 'blank input never requests a public inventory')
  remote.forEach(assertBasic)

  const source = await readFile(new URL('../miniapp-uni/word-app1/pages/index/index.vue', import.meta.url), 'utf8')
  const script = source.split('<script>')[1].split('</script>')[0]
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"]\r?\n/gm, '').replace('export default', 'return')
  const pending = []
  const definition = new Function('dependencies', `with(dependencies){${script}}`)({
    ...repository, WORD_SEARCH_LIMIT, getUserState: () => ({}),
    InvitationNotice: {}, BottomNav: {}, BaxiaotaEntry: {},
    fetchWords: query => new Promise((resolve, reject) => pending.push({ query, resolve, reject }))
  })
  const makePage = () => {
    const page = definition.data()
    for (const [key, method] of Object.entries(definition.methods)) page[key] = method.bind(page)
    for (const [key, computed] of Object.entries(definition.computed)) Object.defineProperty(page, key, { get: computed.bind(page) })
    page.opened = []
    page.openDetail = (...args) => page.opened.push(args)
    return page
  }
  assert.match(source, /panel-title">搜索结果/)
  assert.match(source, /@confirm="submitSearch"/)
  assert.match(source, /@tap.stop="submitSearch"/)
  const page = makePage()
  page.handleQueryInput({ detail: { value: 'AR' } }); pending.at(-1).resolve(remote)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(page.results, remote); assert.equal(page.opened.length, 0)
  assert.equal(page.searchResultCountText, '显示前20条')
  page.query = 'ar-'
  const submit = page.submitSearch(); pending.at(-1).resolve([word('ar-')]); await submit
  assert.equal(page.opened.at(-1)[0], 'fixture-ar-')
  for (const query of ['Asia', 'asia']) {
    page.query = query
    const exact = page.submitSearch(); pending.at(-1).resolve([word('Asia')]); await exact
    assert.equal(page.opened.at(-1)[0], 'fixture-Asia')
    assert.equal(page.opened.at(-1)[2].trustedWord.word, 'Asia')
  }
  page.query = 'ar'
  const fuzzy = page.submitSearch(); const calls = pending.length
  pending.at(-1).resolve(remote.filter(item => item.word !== 'ar')); const opened = page.opened.length; await fuzzy
  assert.equal(page.opened.length, opened); assert.equal(page.searchPanelOpen, true)
  assert.equal(pending.length, calls, 'submit performs one search, no second fuzzy request')
  await page.openDetailFromEvent({ currentTarget: { dataset: { id: 'fixture-ar-', countSearch: true } } })
  assert.deepEqual(page.opened.at(-1).slice(0, 2), ['fixture-ar-', true])

  // A -> B -> A, obsolete errors, and submit response after input changes.
  page.query = 'ar'; const older = page.updateSuggestionState('ar'); const old = pending.at(-1)
  page.query = 'asia'; const middle = page.updateSuggestionState('asia'); const mid = pending.at(-1)
  page.query = 'ar'; const latest = page.updateSuggestionState('ar'); const last = pending.at(-1)
  last.resolve(remote); await latest; old.resolve([word('stale')]); mid.reject(new Error('stale failure')); await Promise.all([older, middle])
  assert.deepEqual(page.results, remote); assert.equal(page.searchErrorMessage, '')
  const staleSubmit = page.submitSearch(); const stale = pending.at(-1)
  page.handleQueryInput({ detail: { value: 'asia' } }); const current = pending.at(-1)
  const beforeStale = page.opened.length
  stale.resolve([word('ar')]); await staleSubmit
  assert.equal(page.opened.length, beforeStale); assert.equal(page.searching, true)
  current.resolve([word('Asia')]); await new Promise(resolve => setImmediate(resolve))
  assert.equal(page.results[0].word, 'Asia')
  const clearing = page.updateSuggestionState('asia'); const cleared = pending.at(-1)
  page.handleQueryInput({ detail: { value: ' ' } }); cleared.resolve([word('Asia')]); await clearing
  assert.deepEqual(page.results, []); assert.equal(page.searching, false); assert.equal(page.showRecentPanel, true)
  page.query = 'no-such-word'; const none = page.submitSearch(); pending.at(-1).resolve([]); await none
  assert.equal(page.results.length, 0); assert.match(page.missingDescription, /暂未收录/)
  const failed = page.submitSearch(); pending.at(-1).reject(new Error('fixture failure')); await failed
  assert.match(page.searchErrorMessage, /暂时无法连接/)
  assert.equal(page.searching, false)
  page.query = 'ar'
  const leaving = page.submitSearch(); const left = pending.at(-1)
  const beforeLeaving = page.opened.length
  definition.onHide.call(page); left.resolve([word('ar')]); await leaving
  assert.equal(page.opened.length, beforeLeaving, 'hidden page cannot navigate on a late response')

  // Exercise the real navigation method with spies only for history/storage.
  let route, saved
  globalThis.uni.navigateTo = options => { route = options.url }
  const navigationDefinition = new Function('dependencies', `with(dependencies){${script}}`)({
    ...repository, WORD_SEARCH_LIMIT, getUserState: () => ({}), InvitationNotice: {}, BottomNav: {}, BaxiaotaEntry: {},
    savePendingWordId: id => { saved = id }
  })
  const nav = makePage(); nav.recordRecentWordView = () => {}
  navigationDefinition.methods.openDetail.call(nav, 'fixture-Asia', true, { trustedWord: word('Asia') })
  assert.equal(saved, 'fixture-Asia'); assert.equal(route, '/pages/word-detail/index?id=fixture-Asia')
  console.log('Search: shared/local/cache/HTTP ranking, truncation, basic-only projection, casing, navigation, page actions and async races passed')
} finally {
  globalThis.uni = originalUni
  if (server) await new Promise(resolve => server.close(resolve))
  await unlink(dataUrl).catch(error => { if (error.code !== 'ENOENT') throw error })
}
