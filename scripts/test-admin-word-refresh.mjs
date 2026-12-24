import * as review from '../admin-portal/pictographic-admin/common/import-review.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createWordStore } from '../server/word-store.mjs'
import { toBasicWord, toFeaturedDetailWord, toFeaturedTextWord } from '../server/word-access-policy.mjs'

import { normalizeWordRecord, validateWordRecord } from '../miniapp-uni/word-app1/common/content-schema.js'

const ADMIN_PAGE_PATH = new URL('../admin-portal/pictographic-admin/pages/index/index.vue', import.meta.url)

function loadVueComponent(globals = {}) {
  const source = fs.readFileSync(ADMIN_PAGE_PATH, 'utf8')
  const scriptMatch = source.match(/<script>\s*([\s\S]*?)<\/script>/)
  assert(scriptMatch, 'Admin page must contain a script block')
  const script = scriptMatch[1]
    .replace(/import\s+[\s\S]*?\s+from\s+['"][^'"]+['"]\s*/g, '')
    .replace('export default', 'globalThis.__component =')
  const context = vm.createContext({
    console,
    Date,
    Math,
    Promise,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout,
    ...globals
  })
  new vm.Script(script, { filename: ADMIN_PAGE_PATH.pathname }).runInContext(context)
  return context.__component
}

function createHarness(options = {}) {
  const storage = { ...(options.storage || {}) }
  const modals = []
  const toasts = []
  const saveCalls = []
  let listCalls = 0
  let writeCalls = 0
  const uni = {
    getStorageSync(key) { return storage[key] },
    setStorageSync(key, value) {
      writeCalls += 1
      if (typeof options.failStorageWrite === 'function' && options.failStorageWrite({ key, value, writeCalls })) {
        throw new Error('Simulated storage write failure')
      }
      storage[key] = JSON.parse(JSON.stringify(value))
    },
    removeStorageSync(key) { delete storage[key] },
    showToast(config) { toasts.push(config) },
    showModal(config) {
      modals.push(config)
      const confirm = typeof options.confirmModal === 'function' ? options.confirmModal(config) : true
      if (config.success) config.success({ confirm, cancel: !confirm })
    },
    navigateTo() {}
  }
  const globals = {
    review, uni,
    checkAdminAuth: async () => ({}),
    deductAdminUserQuota: async () => ({}),
    getAdminApiToken: () => 'ADMIN_TOKEN',
    getBookBenefitCampaign: async () => ({}),
    getBookBenefitIssueStatus: async () => ({}),
    getAdminHomepageFeatured: async () => ({}),
    getAdminUserEntitlement: async () => ({}),
    grantAdminUserMembership: async () => ({}),
    grantAdminUserQuota: async () => ({}),
    issueBookBenefitCode: async () => ({}),
    listAdminWordsForReview: async () => {
      const words = plain(options.serverWords || [])
      return { ok: true, scope: 'review', count: words.length, words }
    },
    listPublishedAdminWords: async () => {
      listCalls += 1
      if (options.listError) throw options.listError
      if (Object.hasOwn(options, 'listResult')) return JSON.parse(JSON.stringify(options.listResult))
      return { ok: true, words: JSON.parse(JSON.stringify(options.serverWords || [])) }
    },
    listAdminUserEntitlementTransactions: async () => ({ transactions: [] }),
    getPublicWordFromServer: async (id) => options.publicWordForId ? options.publicWordForId(id) : null,
    saveAdminApiToken: (value) => value,
    saveAdminHomepageFeatured: async () => ({}),
    saveAdminWordToServer: async (word) => {
      saveCalls.push(JSON.parse(JSON.stringify(word)))
      if (options.store) return options.store.saveWord(plain(word))
      if (options.saveError) throw options.saveError
      return { ok: true, word: plain(options.saveResultWord || word) }
    },
    searchAdminEntitlementUsers: async () => ({ users: [] }),
    searchPublicWordsFromServer: async () => plain(options.publicWords || []),
    replaceBookBenefitCode: async () => ({})
  }
  const component = loadVueComponent(globals)
  const page = component.data.call({})
  for (const [name, method] of Object.entries(component.methods || {})) page[name] = method
  for (const [name, getter] of Object.entries(component.computed || {})) {
    Object.defineProperty(page, name, { configurable: true, get: () => getter.call(page) })
  }
  page.$set = (target, key, value) => { target[key] = value }
  page.$nextTick = (callback) => { if (callback) callback() }
  page.$refs = {}
  page.syncVideoUploadStateFromForm = () => {}
  page.adminUnlocked = true
  page.adminApiTokenDraft = 'ADMIN_TOKEN'
  page.loadDraft()
  return {
    page,
    storage,
    modals,
    toasts,
    saveCalls,
    get listCalls() { return listCalls },
    get writeCalls() { return writeCalls }
  }
}

// These existing media round trips exercise an explicit decision to accept the
// provided fields. Default and partial decisions are tested separately below.
async function acceptIncoming(page) {
  assert.ok(page.importReview, page.importResult)
  for (const row of page.importReview.rows) {
    if (row.action !== 'wait' && !row.queued) continue
    row.action = row.base ? 'merge' : 'separate'
    if (row.base) row.edit = plain(row.candidate)
  }
  await page.applyImportReview()
  assert.equal(page.importReview, null, page.importReview?.error)
}

function publishedWord(id, overrides = {}) {
  return {
    id,
    word: id,
    status: 'published',
    meaning: `${id} meaning`,
    explanation: `${id} explanation`,
    ...overrides
  }
}

function plain(value) {
  return JSON.parse(JSON.stringify(value))
}

function contentSnapshot(harness) {
  return plain({
    words: harness.page.words,
    form: harness.page.form,
    pendingWords: harness.page.pendingWords,
    storage: harness.storage,
    selectedSource: harness.page.selectedSource,
    selectedId: harness.page.selectedId,
    activeBucket: harness.page.activeBucket
  })
}

async function testSeedAndPublishedRefresh() {
  const harness = createHarness({
    storage: {
      'pictographic-admin:pending-imports': [{ id: 'pending-one', word: 'pending', status: 'pending', meaning: 'pending' }]
    },
    serverWords: [
      publishedWord('study', { explanation: 'latest study' }),
      publishedWord('transport', { explanation: 'server transport' }),
      publishedWord('servernew', { explanation: 'new from server' })
    ]
  })
  const pendingBefore = JSON.parse(JSON.stringify(harness.page.pendingWords))
  const serverMissingBefore = JSON.parse(JSON.stringify(harness.page.words.find((item) => item.id === 'tud')))
  await harness.page.refreshPublishedWordsFromServer()
  assert.equal(harness.listCalls, 1)
  assert.equal(harness.page.words.find((item) => item.id === 'study').explanation, 'latest study')
  assert.equal(harness.page.words.find((item) => item.id === 'transport').status, 'published', 'default seed draft must not block the server version')
  assert.equal(harness.page.words.find((item) => item.id === 'servernew').explanation, 'new from server')
  assert.deepEqual(
    JSON.parse(JSON.stringify(harness.page.pendingWords)),
    pendingBefore,
    'pendingWords must stay local unchanged'
  )
  assert.equal(harness.page.form.explanation, 'latest study', 'selected form must refresh with the latest server content')
  assert.deepEqual(
    JSON.parse(JSON.stringify(harness.page.words.find((item) => item.id === 'tud'))),
    serverMissingBefore,
    'local records missing from the server list must keep their content and status unchanged'
  )
}

async function testRealDraftWins() {
  const localDraft = publishedWord('study', { status: 'draft', explanation: 'local draft work' })
  const harness = createHarness({
    storage: { 'pictographic-admin:words-draft': [localDraft] },
    serverWords: [publishedWord('study', { explanation: 'server latest' })]
  })
  await harness.page.refreshPublishedWordsFromServer()
  assert.equal(harness.page.words[0].status, 'draft')
  assert.equal(harness.page.words[0].explanation, 'local draft work')
  assert.match(harness.modals.at(-1).content, /未覆盖本地草稿：study/)
}

async function testUnsafeSessionEditsBlockRefresh() {
  const local = publishedWord('study', { explanation: 'stored copy' })
  const harness = createHarness({
    storage: { 'pictographic-admin:words-draft': [local] },
    serverWords: [publishedWord('study', { explanation: 'server latest' })]
  })
  harness.page.form.explanation = 'unsaved form edit'
  await harness.page.refreshPublishedWordsFromServer()
  assert.equal(harness.listCalls, 0, 'dirty current form must block the server read')
  assert.match(harness.modals.at(-1).title, /请先保存本机编辑/)

  harness.page.form = JSON.parse(JSON.stringify(harness.page.words[0]))
  harness.page.words[0].explanation = 'switched in-memory edit'
  harness.page.form = JSON.parse(JSON.stringify(harness.page.words[0]))
  await harness.page.refreshPublishedWordsFromServer()
  assert.equal(harness.listCalls, 0, 'in-memory edits left by switching words must block refresh')
}

async function testPublishedCacheConfirmation() {
  const local = publishedWord('study', { explanation: 'possibly local unpublished work' })
  const cancelled = createHarness({
    storage: { 'pictographic-admin:words-draft': [local] },
    serverWords: [publishedWord('study', { explanation: 'server latest' })],
    confirmModal: (modal) => !/已发布缓存差异/.test(modal.title)
  })
  const cancelledBefore = contentSnapshot(cancelled)
  await cancelled.page.refreshPublishedWordsFromServer()
  assert.deepEqual(contentSnapshot(cancelled), cancelledBefore, 'cancelled refresh must keep every local content snapshot unchanged')
  assert.equal(cancelled.writeCalls, 0, 'cancelled conflict confirmation must not rewrite local storage')

  const accepted = createHarness({
    storage: { 'pictographic-admin:words-draft': [local] },
    serverWords: [publishedWord('study', { explanation: 'server latest' })]
  })
  await accepted.page.refreshPublishedWordsFromServer()
  assert.equal(accepted.page.words[0].explanation, 'server latest')
  assert(accepted.writeCalls > 0)
}

async function testPendingSelectionStaysUntouched() {
  const harness = createHarness({
    storage: {
      'pictographic-admin:pending-imports': [publishedWord('pending-one', {
        status: 'pending',
        explanation: 'stored pending content'
      })]
    },
    serverWords: [publishedWord('study', { explanation: 'server study' })]
  })
  harness.page.applySelectedEntry(harness.page.pendingWords[0], 'pending')
  harness.page.form.explanation = 'unsaved pending form content'
  const formBefore = plain(harness.page.form)
  const pendingBefore = plain(harness.page.pendingWords)

  await harness.page.refreshPublishedWordsFromServer()

  assert.deepEqual(plain(harness.page.form), formBefore, 'the selected pending form must stay unchanged')
  assert.deepEqual(plain(harness.page.pendingWords), pendingBefore, 'pendingWords must stay unchanged')
  assert.equal(harness.page.selectedSource, 'pending')
  assert.equal(harness.saveCalls.length, 0, 'refresh must not publish pending content')
}

async function testArchivedConflictAcceptAndCancel() {
  const archived = publishedWord('study', { status: 'archived', explanation: 'local archived content' })
  const cancelled = createHarness({
    storage: { 'pictographic-admin:words-draft': [archived] },
    serverWords: [publishedWord('study', { explanation: 'server published content' })],
    confirmModal: (modal) => !/已发布缓存差异/.test(modal.title)
  })
  const cancelledBefore = contentSnapshot(cancelled)
  await cancelled.page.refreshPublishedWordsFromServer()
  assert.deepEqual(contentSnapshot(cancelled), cancelledBefore, 'cancelling an archived conflict must preserve the archived record')

  const accepted = createHarness({
    storage: { 'pictographic-admin:words-draft': [archived] },
    serverWords: [publishedWord('study', { explanation: 'server published content' })]
  })
  await accepted.page.refreshPublishedWordsFromServer()
  assert.equal(accepted.page.words[0].status, 'published')
  assert.equal(accepted.page.words[0].explanation, 'server published content')
}

async function testRefreshFailuresKeepSnapshots() {
  const local = publishedWord('study', { explanation: 'local content' })
  for (const options of [
    { listError: new Error('simulated read failure') },
    { listResult: { ok: true, words: null } }
  ]) {
    const harness = createHarness({
      storage: {
        'pictographic-admin:words-draft': [local],
        'pictographic-admin:pending-imports': [publishedWord('pending-one', { status: 'pending' })]
      },
      ...options
    })
    const before = contentSnapshot(harness)
    await harness.page.refreshPublishedWordsFromServer()
    assert.deepEqual(contentSnapshot(harness), before, 'failed or invalid refresh must preserve all local content')
    assert.equal(harness.saveCalls.length, 0)
    assert.match(harness.modals.at(-1).title, /刷新失败/)
  }
}

async function testRefreshStorageFailureRollsBackWithoutSuccess() {
  const harness = createHarness({
    storage: {
      'pictographic-admin:words-draft': [publishedWord('study', { explanation: 'local content' })],
      'pictographic-admin:pending-imports': [publishedWord('pending-one', { status: 'pending' })]
    },
    serverWords: [publishedWord('study', { explanation: 'server content' })],
    failStorageWrite: () => true
  })
  const before = contentSnapshot(harness)
  await harness.page.refreshPublishedWordsFromServer()
  assert.deepEqual(contentSnapshot(harness), before, 'storage failure must restore memory while leaving storage unchanged')
  assert(!harness.modals.some((modal) => modal.title === '从服务器刷新完成'), 'storage failure must not show refresh success')
  assert(!harness.toasts.some((toast) => /成功|完成/.test(String(toast.title || ''))), 'storage failure must not show a success toast')
  assert.match(harness.modals.at(-1).title, /刷新失败/)
}

async function testActualPublishPreservesNodeAndPrimaryVideoEdits() {
  const serverWord = publishedWord('complete', {
    parts: [{
      text: 'canonical text', label: 'stale label', meaning: 'canonical meaning', title: 'stale title',
      color: '#123456', bgColor: '#abcdef', borderColor: '#654321', customPartField: 'keep-part'
    }],
    video: {
      clipId: 'stale-main', videoUrl: 'https://cdn.baxiaota.com/video/stale-main.mp4',
      segmentTitle: 'stale main title', startSec: 0, endSec: 99
    },
    videoClips: [{
      clipId: 'clip-1', videoUrl: 'https://cdn.baxiaota.com/video/one.mp4',
      segmentTitle: 'first title', startSec: 1, endSec: 6, customClipField: 'keep-first'
    }, {
      clipId: 'clip-2', videoUrl: 'https://cdn.baxiaota.com/video/two.mp4',
      segmentTitle: 'second title', startSec: 8, endSec: 14, customClipField: 'keep-second'
    }]
  })
  const harness = createHarness({ serverWords: [serverWord] })
  await harness.page.refreshPublishedWordsFromServer()
  const refreshed = harness.page.words.find((item) => item.id === 'complete')
  harness.page.applySelectedEntry(refreshed, 'uploaded')
  assert.equal(harness.page.form.parts[0].label, 'canonical text', 'server text must beat a stale label')
  assert.equal(harness.page.form.parts[0].title, 'canonical meaning', 'server meaning must beat a stale title')
  assert.equal(harness.page.form.video.clipId, 'clip-1', 'canonical first clip must beat stale server main video')

  harness.page.form.parts[0].label = 'edited label'
  harness.page.form.parts[0].title = 'edited meaning'
  harness.page.form.video.url = 'https://cdn.baxiaota.com/video/edited-main.mp4'
  harness.page.form.video.title = 'edited main title'
  harness.page.form.video.endSec = 17
  await harness.page.publishCurrent()

  const editedPayload = harness.saveCalls.at(-1)
  assert.equal(editedPayload.parts[0].label, 'edited label')
  assert.equal(editedPayload.parts[0].text, 'edited label')
  assert.equal(editedPayload.parts[0].title, 'edited meaning')
  assert.equal(editedPayload.parts[0].meaning, 'edited meaning')
  assert.equal(editedPayload.parts[0].color, '#123456')
  assert.equal(editedPayload.parts[0].customPartField, 'keep-part')
  assert.equal(editedPayload.videoClips[0].videoUrl, 'https://cdn.baxiaota.com/video/edited-main.mp4')
  assert.equal(editedPayload.videoClips[0].segmentTitle, 'edited main title')
  assert.equal(editedPayload.videoClips[0].endSec, 17)
  assert.equal(editedPayload.videoClips[1].clipId, 'clip-2')

  harness.page.form.parts[0].label = ''
  harness.page.form.parts[0].title = ''
  harness.page.form.video.title = ''
  await harness.page.publishCurrent()
  const clearedPayload = harness.saveCalls.at(-1)
  assert.equal(clearedPayload.parts[0].label, '')
  assert.equal(clearedPayload.parts[0].text, '')
  assert.equal(clearedPayload.parts[0].title, '')
  assert.equal(clearedPayload.parts[0].meaning, '')
  assert.equal(clearedPayload.videoClips[0].title, '')
  assert.equal(clearedPayload.videoClips[0].segmentTitle, '')
}

async function testActualSecondaryClipEditingAndInvalidClear() {
  const local = publishedWord('study', {
    videoClips: [{
      clipId: 'clip-1', url: 'https://cdn.baxiaota.com/video/one.mp4', title: 'first title', startSec: 1, endSec: 6
    }, {
      clipId: 'clip-2', url: 'https://cdn.baxiaota.com/video/two.mp4', title: 'second title', startSec: 8, endSec: 14
    }]
  })
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [local] } })
  harness.page.loadVideoClipForEditing(1)
  harness.page.form.video.url = 'https://cdn.baxiaota.com/video/edited-two.mp4'
  harness.page.form.video.title = 'edited second title'
  harness.page.form.video.endSec = 18
  await harness.page.publishCurrent()

  const editedPayload = harness.saveCalls.at(-1)
  assert.deepEqual(editedPayload.videoClips.map((clip) => clip.clipId), ['clip-1', 'clip-2'])
  assert.equal(editedPayload.videoClips[0].videoUrl, 'https://cdn.baxiaota.com/video/one.mp4')
  assert.equal(editedPayload.videoClips[0].segmentTitle, 'first title')
  assert.equal(editedPayload.videoClips[1].videoUrl, 'https://cdn.baxiaota.com/video/edited-two.mp4')
  assert.equal(editedPayload.videoClips[1].segmentTitle, 'edited second title')
  assert.equal(editedPayload.videoClips[1].endSec, 18)

  harness.page.loadVideoClipForEditing(1)
  harness.page.form.video.title = ''
  await harness.page.publishCurrent()
  const titleClearedPayload = harness.saveCalls.at(-1)
  assert.equal(titleClearedPayload.videoClips[1].title, '')
  assert.equal(titleClearedPayload.videoClips[1].segmentTitle, '')
  assert.equal(titleClearedPayload.videoClips[0].segmentTitle, 'first title')

  const callsBeforeInvalidClear = harness.saveCalls.length
  harness.page.loadVideoClipForEditing(1)
  harness.page.form.video.url = ''
  await harness.page.publishCurrent()
  assert.equal(harness.saveCalls.length, callsBeforeInvalidClear, 'an invalid empty secondary video URL must not publish')
  assert.match(harness.toasts.at(-1).title, /请选择视频|播放地址/)
}

async function testFullFieldRoundTrip() {
  const serverWord = publishedWord('complete', {
    kind: 'root',
    entryType: '',
    cardType: '词根卡',
    tip: 'hidden tip',
    pictograph: 'hidden pictograph',
    richTextHtml: '<p>hidden rich text</p>',
    siblingIds: ['sibling-a'],
    examples: [{ english: 'Complete it.', chinese: '完成它。', customExampleField: 'keep-example' }],
    parts: [{
      text: 'com', label: 'stale-label', meaning: 'together', title: 'stale-title', targetId: 'com',
      color: '#112233', bgColor: '#ddeeff', borderColor: '#445566', customPartField: 'keep-part'
    }],
    illustrationImage: {
      url: 'https://cdn.baxiaota.com/images/complete.png', title: 'image', alt: 'alt',
      provider: 'cos', assetId: 'image-complete', uploadStatus: 'ready', uploadedAt: '2026-10-01T00:00:00.000Z'
    },
    pronunciationAudio: {
      url: 'https://cdn.baxiaota.com/audio/complete.mp3', assetId: 'audio-complete',
      storagePath: 'audio/complete.mp3', customAudioField: 'keep-audio', localPreviewUrl: 'blob:local-audio'
    },
    videoClips: [{
      clipId: 'clip-2', videoUrl: 'https://cdn.baxiaota.com/video/two.mp4', url: 'https://cdn.baxiaota.com/video/stale-two.mp4',
      segmentTitle: 'canonical title', title: 'stale title', startSec: 8, endSec: 14, targetPart: 'plete',
      customClipField: 'keep-two', localPreviewUrl: 'blob:local-video'
    }, {
      clipId: 'clip-1', videoUrl: 'https://cdn.baxiaota.com/video/one.mp4', startSec: 1, endSec: 6, targetPart: 'com', customClipField: 'keep-one'
    }]
  })
  const harness = createHarness({ serverWords: [serverWord] })
  await harness.page.refreshPublishedWordsFromServer()
  const refreshed = harness.page.words.find((item) => item.id === 'complete')
  assert.equal(refreshed.parts[0].label, 'com', 'canonical server text must win over a stale label alias')
  assert.equal(refreshed.parts[0].title, 'together', 'canonical server meaning must win over a stale title alias')
  assert.equal(refreshed.videoClips[0].url, 'https://cdn.baxiaota.com/video/two.mp4', 'canonical videoUrl must win on read')
  assert.equal(refreshed.videoClips[0].title, 'canonical title', 'canonical segmentTitle must win on read')
  const republished = normalizeWordRecord(harness.page.buildServerWordPayload(refreshed))
  assert.equal(republished.parts[0].label, 'com')
  assert.equal(republished.parts[0].text, 'com')
  assert.equal(republished.parts[0].title, 'together')
  assert.equal(republished.parts[0].meaning, 'together')
  assert.equal(republished.parts[0].color, '#112233')
  assert.equal(republished.parts[0].bgColor, '#ddeeff')
  assert.equal(republished.parts[0].borderColor, '#445566')
  assert.equal(republished.parts[0].customPartField, 'keep-part')
  assert.deepEqual(republished.videoClips.map((clip) => clip.clipId), ['clip-2', 'clip-1'])
  assert.equal(republished.videoClips[0].videoUrl, 'https://cdn.baxiaota.com/video/two.mp4')
  assert.equal(republished.videoClips[0].segmentTitle, 'canonical title')
  assert.equal(republished.videoClips[0].startSec, 8)
  assert.equal(republished.videoClips[0].endSec, 14)
  assert.equal(republished.videoClips[0].targetPart, 'plete')
  assert.equal(republished.videoClips[0].customClipField, 'keep-two')
  assert.equal(Object.hasOwn(republished.videoClips[0], 'localPreviewUrl'), false)
  assert.equal(republished.pronunciationAudio.customAudioField, 'keep-audio')
  assert.equal(Object.hasOwn(republished.pronunciationAudio, 'localPreviewUrl'), false)
  assert.equal(republished.illustrationImage.assetId, 'image-complete')
  assert.equal(republished.examples[0].customExampleField, 'keep-example')
  assert.equal(republished.tip, 'hidden tip')
  assert.equal(republished.pictograph, 'hidden pictograph')
  assert.equal(republished.richTextHtml, '<p>hidden rich text</p>')
  assert.deepEqual(republished.siblingIds, ['sibling-a'])
  assert.equal(republished.kind, 'root')

  refreshed.videoClips.splice(0, 1, harness.page.normalizeVideoClip({
    ...refreshed.videoClips[0],
    url: 'https://cdn.baxiaota.com/video/edited-two.mp4',
    title: 'edited title'
  }, 0))
  refreshed.video = { ...refreshed.videoClips[0] }
  const republishedAfterEdit = normalizeWordRecord(harness.page.buildServerWordPayload(refreshed))
  assert.equal(republishedAfterEdit.videoClips[0].videoUrl, 'https://cdn.baxiaota.com/video/edited-two.mp4')
  assert.equal(republishedAfterEdit.videoClips[0].segmentTitle, 'edited title')
  assert.equal(republishedAfterEdit.videoClips[0].endSec, 14)
}

async function testFailedRenameDoesNotCreateDuplicateOnDraftSave() {
  const harness = createHarness({
    storage: { 'pictographic-admin:words-draft': [publishedWord('original')] },
    saveError: new Error('network failure')
  })
  harness.page.form.id = 'renamed'
  await harness.page.publishCurrent()
  assert.equal(harness.page.selectedId, 'original', 'failed publish must restore the selected source ID')
  harness.page.saveCurrentAsDraft()
  assert.equal(harness.page.words.length, 1, 'retrying a draft save must replace the original record')
  assert.equal(harness.page.words[0].id, 'renamed')
  assert.equal(harness.storage['pictographic-admin:words-draft'].length, 1)
}

async function testDuplicateIdsCannotDriveAmbiguousActions() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [
    publishedWord('A', { status: 'draft', phonetic: '/ə/' }),
    publishedWord('A', { status: 'draft', phonetic: '/eɪ/' }),
    publishedWord('acr-')
  ] } })
  harness.page.activeBucket = 'draft'
  harness.page.selectedId = 'A'
  harness.page.form = plain(harness.page.words[0])
  const before = contentSnapshot(harness)
  harness.page.toggleWordSelection(harness.page.words[0])
  assert.equal(harness.page.currentBatchSelectedIds.length, 0)
  assert.equal(harness.page.isWordSelected(harness.page.words[1]), false)
  harness.page.draftSelectedIds = ['A']
  assert.equal(harness.page.isWordSelected(harness.page.words[0]), false)
  assert.equal(harness.page.getSelectedWordsForActiveBucket().length, 0)
  assert.equal(harness.page.visibleSelectableWords.length, 0)
  harness.page.selectEntry('A')
  assert.deepEqual(contentSnapshot(harness), before, 'ambiguous selection must preserve every version')
  assert.equal(harness.page.validateStatusActionTarget(), false)
  assert.equal(harness.saveCalls.length, 0)
}

function testCurrentDraftSaveIsAtomicAndScoped() {
  const words = [publishedWord('acr-'), publishedWord('other'), publishedWord('other')]
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': words } })
  harness.page.form.meaning = 'new meaning'
  harness.page.saveCurrentAsDraft()
  assert.equal(harness.storage['pictographic-admin:words-draft'][0].meaning, 'new meaning')
  assert.equal(harness.page.words.length, 3)
  const failed = createHarness({
    storage: { 'pictographic-admin:words-draft': [publishedWord('original')] },
    failStorageWrite: () => true
  })
  failed.page.form.id = 'renamed'
  const before = contentSnapshot(failed)
  assert.doesNotThrow(() => failed.page.saveCurrentAsDraft())
  assert.deepEqual(contentSnapshot(failed), before, 'failed storage must restore list, form and selection')
  assert.doesNotMatch(failed.toasts.at(-1)?.title || '', /已保存/)

  const stale = createHarness({ storage: { 'pictographic-admin:words-draft': [publishedWord('original')] } })
  stale.page.selectedId = 'missing'
  stale.page.form.id = 'new-id'
  const staleBefore = contentSnapshot(stale)
  stale.page.saveCurrentAsDraft()
  assert.deepEqual(contentSnapshot(stale), staleBefore, 'stale selection must not insert a new record')
  assert.equal(stale.page.persistFormToList(), false)
  assert.equal(stale.page.words.length, 1)
}

async function testSinglePublishValidationScope() {
  const acr = publishedWord('acr-', { entryType: 'root' })
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [
    acr, publishedWord('other'), publishedWord('other')
  ] } })
  harness.page.form.meaning = 'updated acr meaning'
  await harness.page.publishCurrent()
  assert.equal(harness.saveCalls.length, 1, 'unrelated duplicate IDs must not block a single update')
  assert.equal(harness.saveCalls[0].id, 'acr-')
  assert.equal(harness.saveCalls[0].meaning, 'updated acr meaning')
  assert.equal(harness.page.words.length, 3, 'single update must not insert a new local record')
  assert.equal(harness.page.validateAllWords(), false, 'whole-list operations must still reject actual duplicates')
  assert.match(harness.toasts.at(-1).title, /other/)

  const conflict = createHarness({ storage: { 'pictographic-admin:words-draft': [acr, publishedWord('occupied')] } })
  conflict.page.form.id = 'occupied'
  await conflict.page.publishCurrent()
  assert.equal(conflict.saveCalls.length, 0, 'renaming onto another entry must still be rejected')

  const sameId = createHarness({ storage: { 'pictographic-admin:words-draft': [acr, acr] } })
  await sameId.page.publishCurrent()
  assert.equal(sameId.saveCalls.length, 0, 'another record with the current ID is a real conflict')
}

async function testBatchPublishValidatesOnlyItsDrafts() {
  const brokenAthens = publishedWord('Athens', { videoClips: [{
    url: 'https://cdn.baxiaota.com/athens.mp4', startSec: 30, endSec: 20
  }] })
  const draft = publishedWord('archer', { status: 'draft' })
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [draft, brokenAthens] } })
  harness.page.applySelectedEntry(harness.page.words[0], 'uploaded')
  const publishedBefore = plain(harness.page.words[1])
  await harness.page.publishAllDrafts()
  assert.equal(harness.saveCalls.length, 1, 'published Athens must not block unrelated draft publication')
  assert.equal(harness.saveCalls[0].id, 'archer')
  assert.deepEqual(plain(harness.page.words[1]), publishedBefore, 'published record must remain unchanged')

  const invalid = createHarness({ storage: { 'pictographic-admin:words-draft': [
    draft, { ...brokenAthens, status: 'draft' }
  ] } })
  await invalid.page.publishAllDrafts()
  assert.equal(invalid.saveCalls.length, 0, 'invalid draft video must still block the batch')
  assert.match(invalid.toasts.at(-1).title, /Athens.*结束秒必须大于开始秒/)

  const duplicate = createHarness({ storage: { 'pictographic-admin:words-draft': [
    draft, publishedWord('collision', { status: 'draft' }), publishedWord('collision')
  ] } })
  duplicate.page.applySelectedEntry(duplicate.page.words[0], 'uploaded')
  await duplicate.page.publishAllDrafts()
  assert.equal(duplicate.saveCalls.length, 0, 'draft colliding with a published ID must not be sent')
}

async function testEmptyVideoPlaceholderIsNotAClip() {
  const placeholder = publishedWord('Athens', {
    status: 'draft', videoClips: [],
    video: { url: '', title: 'Athens讲解', targetPart: 'Athens', startSec: 0, endSec: 0 }
  })
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [placeholder] } })
  assert.equal(harness.page.validateVideoTime(harness.page.form, 'Athens').ok, true,
    'empty zero-time video placeholder with no associated clips is not a video')
  await harness.page.publishAllDrafts()
  assert.equal(harness.saveCalls.length, 1, 'a word with no video must be publishable')
  assert.equal(harness.saveCalls[0].videoClips.length, 0)
  assert.equal(harness.page.validateVideoTime({ video: { url: 'https://cdn.baxiaota.com/v.mp4', startSec: 0, endSec: 0 } }, 1).ok, false)
  assert.equal(harness.page.validateVideoTime({ videoClips: [{ url: '', startSec: 0, endSec: 0 }] }, 1).ok, false,
    'an explicit invalid segment must retain its validation')
  assert.equal(harness.page.validateVideoTime({ video: { url: '', startSec: 20, endSec: 0 } }, 1).ok, false)
  assert.equal(harness.page.validateVideoTime({ video: { url: '', fileName: 'pending.mp4', startSec: 0, endSec: 0 } }, 1).ok, false)
}

function testPrototypeNamesAreValidWordIds() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [
    publishedWord('constructor'), publishedWord('toString')
  ] } })
  assert.equal(harness.page.validateAllWords(), true, 'object prototype names are valid unique word IDs')
}

async function testCaseDistinctPublishKeepsBothEntries() {
  for (const ids of [['August', 'august'], ['august', 'August']]) {
    const words = ids.map((id) => publishedWord(id, {
      status: 'draft', meaning: id === 'August' ? 'n.八月。' : 'adj.至高无上的；威严的。'
    }))
    const harness = createHarness({ storage: { 'pictographic-admin:words-draft': words } })
    harness.page.applySelectedEntry(harness.page.words[1], 'uploaded')
    await harness.page.publishAllDrafts()
    assert.deepEqual(harness.saveCalls.map(word => word.id), ids)
    assert.deepEqual(plain(harness.page.words.map(word => word.id)), ids,
      'publishing August and august must never rename the other row')
    assert(harness.page.words.every(word => word.status === 'published'), 'both drafts must become published')
    assert.equal(harness.page.selectedId, ids[1], 'batch selection must stay on the exact original ID')
    assert.equal(harness.page.form.meaning, words[1].meaning)
    assert.equal(harness.page.hasDuplicateLocalId('august'), false)
    assert.equal(harness.page.hasDuplicateLocalId('August'), false)
    assert.deepEqual(harness.storage['pictographic-admin:words-draft'].map(word => word.id), ids)
  }
}

async function testSingleCaseDistinctPublishAndSelection() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [
    publishedWord('August', { meaning: 'n.八月。' }),
    publishedWord('august', { status: 'draft', meaning: 'adj.威严的。' })
  ] } })
  const monthBefore = plain(harness.page.words[0])
  harness.page.applySelectedEntry(harness.page.words[1], 'uploaded')
  harness.page.syncSelectedWordFromLocalList()
  assert.equal(harness.page.selectedId, 'august', 'selection sync must distinguish case')
  harness.page.form.explanation = 'edited adjective'
  await harness.page.publishCurrent()
  assert.equal(harness.saveCalls.length, 1)
  assert.equal(harness.saveCalls[0].id, 'august')
  assert.deepEqual(plain(harness.page.words[0]), monthBefore, 'publishing the adjective must preserve the month')
  assert.equal(harness.page.words[1].status, 'published')
  assert.equal(harness.page.words[1].explanation, 'edited adjective')
}

async function testFailedPublishRejectsDifferentServerId() {
  const local = publishedWord('august', { status: 'draft', meaning: 'adj.威严的。' })
  const month = publishedWord('August', { meaning: 'n.八月。' })
  for (const publicWord of [month, publishedWord('another-id', { word: 'august' })]) {
    const harness = createHarness({
      storage: { 'pictographic-admin:words-draft': [local] },
      saveError: new Error('network failure'),
      publicWordForId: () => publicWord,
      publicWords: [publicWord]
    })
    const before = contentSnapshot(harness)
    await harness.page.publishCurrent()
    assert.deepEqual(contentSnapshot(harness), before,
      'a differently cased ID or a matching display name must not turn a failed publish into success')
    assert.equal(harness.modals.at(-1).title, '发布失败')
  }
  const exact = createHarness({
    storage: { 'pictographic-admin:words-draft': [local] },
    saveError: new Error('response lost after save'),
    publicWordForId: () => month,
    publicWords: [month, publishedWord('august')]
  })
  await exact.page.publishCurrent()
  assert.equal(exact.page.words[0].id, 'august')
  assert.equal(exact.page.words[0].status, 'published', 'exact-ID search verification must still work')
}

async function testWriteIdentityCannotFallBackToNamesOrAliases() {
  const month = publishedWord('August', { meaning: 'n.八月。' })
  const adjective = publishedWord('august', { status: 'draft', meaning: 'adj.威严的。' })
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [month, adjective] } })
  const before = contentSnapshot(harness)
  assert.equal(harness.page.findLocalWordIndexByIdentity({ id: 'august' }), 1)
  assert.equal(harness.page.findLocalWordIndexByIdentity({ id: 'AUGUST', word: 'August' }, month), -1)
  assert.throws(() => harness.page.markLocalWordPublished(adjective, month), /ID.*不一致/)
  assert.deepEqual(contentSnapshot(harness), before, 'a wrong server ID must not mutate any row')

  const mismatchedResponse = createHarness({
    storage: { 'pictographic-admin:words-draft': [adjective] }, saveResultWord: month
  })
  const responseBefore = contentSnapshot(mismatchedResponse)
  await mismatchedResponse.page.publishCurrent()
  assert.deepEqual(contentSnapshot(mismatchedResponse), responseBefore,
    'a successful response for another ID must not mark this draft published')
  assert.equal(mismatchedResponse.modals.at(-1).title, '发布失败')

  const duplicate = createHarness({ storage: { 'pictographic-admin:words-draft': [adjective, adjective] } })
  const duplicateBefore = contentSnapshot(duplicate)
  assert.throws(() => duplicate.page.markLocalWordPublished(adjective, adjective), /重复 ID/)
  assert.deepEqual(contentSnapshot(duplicate), duplicateBefore, 'existing duplicates must all be preserved')
}

function asiaVideoWord() {
  return publishedWord('Asia', { videoClips: [{
    clipId: 'asia-main', url: 'https://cdn.baxiaota.com/old.mp4',
    videoUrl: 'https://cdn.baxiaota.com/old.mp4', fileName: 'old_stock.mp4',
    title: 'Asia讲解', targetPart: 'Asia', startSec: 176, endSec: 195,
    assetId: 'old-asset', provider: 'old-provider', storagePath: 'old/path.mp4',
    mimeType: 'video/mp4', size: 1234, uploadStatus: 'uploaded',
    uploadedAt: '2026-12-01T00:00:00Z', localPreviewUrl: 'blob:old-video'
  }, {
    clipId: 'asia-second', url: 'https://cdn.baxiaota.com/second.mp4',
    title: 'second', startSec: 2, endSec: 10, fileName: 'second.mp4'
  }] })
}

async function testManualVideoUrlUpdatesSourceAndSavedClip() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [asiaVideoWord()] } })
  const page = harness.page
  assert.equal(page.getPlayableClipUrl(page.form.video), 'https://cdn.baxiaota.com/old.mp4',
    'a saved HTTPS source must not preview a different cached local file')
  assert.equal(page.currentVideoRemoteUrl, 'https://cdn.baxiaota.com/old.mp4')
  assert.match(page.videoUploadStatusText, /无需上传/,
    'existing HTTPS sources must not be labelled as waiting for upload')
  assert.equal(page.videoPreviewSource, 'https://cdn.baxiaota.com/old.mp4',
    'the actual URL must win over a stale local preview')
  assert.equal(page.getClipSourceText(page.form.videoClips[0]), '播放地址：https://cdn.baxiaota.com/old.mp4',
    'the clip list must display the playback URL even if an old filename is present')
  page.loadVideoClipForEditing(0)
  page.videoUpload.previewUrl = 'blob:old-video'
  page.videoUpload.fileName = 'old_stock.mp4'
  page.videoUploadJob = { formRef: page.form }
  const clipsBefore = plain(page.form.videoClips)
  page.handleVideoUrlInput({ detail: { value: 'https://cdn.baxiaota.com/correct.mp4' } })
  assert.equal(page.form.video.url, 'https://cdn.baxiaota.com/correct.mp4')
  assert.equal(page.form.video.videoUrl, page.form.video.url)
  assert.equal(page.videoPreviewSource, page.form.video.url)
  for (const field of ['fileName', 'assetId', 'provider', 'storagePath', 'localPreviewUrl', 'mimeType', 'size', 'uploadStatus', 'uploadedAt']) {
    assert.equal(page.form.video[field], '', `${field} from the old video must not follow the replacement URL`)
  }
  assert.equal(page.videoUploadJob, null, 'a pending upload simulation must not overwrite a manually supplied URL')
  assert.deepEqual(plain(page.form.videoClips), clipsBefore, 'typing must leave saved clips intact until saved')
  assert.equal(page.commitCurrentVideoClip(), true)
  assert.equal(page.form.videoClips.length, 2, 'editing must replace the existing clip')
  assert.equal(page.form.videoClips[0].clipId, 'asia-main')
  assert.equal(page.form.videoClips[0].url, 'https://cdn.baxiaota.com/correct.mp4')
  assert.equal(page.form.videoClips[0].localPreviewUrl, '', 'saving must not reattach the old preview')
  assert.equal(page.form.videoClips[0].startSec, 176)
  assert.equal(page.form.videoClips[0].endSec, 195)
  assert.equal(page.form.videoClips[0].title, 'Asia讲解')
  assert.deepEqual(plain(page.form.videoClips[1]), clipsBefore[1])
  await page.publishCurrent()
  const payload = harness.saveCalls.at(-1)
  assert.equal(payload.videoClips[0].videoUrl, 'https://cdn.baxiaota.com/correct.mp4')
  assert.equal(payload.videoClips[0].fileName, '')
  assert.equal(payload.videoClips[0].assetId, '')
  assert.equal(payload.videoClips[0].startSec, 176)
  assert.equal(payload.videoClips[0].endSec, 195)
  assert.equal(payload.videoClips[1].videoUrl, clipsBefore[1].url)
}

async function testManualVideoUrlCancelAndDirectPublish() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [asiaVideoWord()] } })
  const page = harness.page
  page.loadVideoClipForEditing(0)
  const before = plain(page.form.videoClips)
  page.handleVideoUrlInput({ detail: { value: 'https://cdn.baxiaota.com/cancelled.mp4' } })
  page.cancelVideoClipEditing()
  assert.deepEqual(plain(page.form.videoClips), before)
  assert.equal(page.form.video.url, before[0].url)
  assert.equal(page.videoPreviewSource, before[0].url)
  page.loadVideoClipForEditing(1)
  page.handleVideoUrlInput({ detail: { value: 'https://cdn.baxiaota.com/new-second.mp4' } })
  await page.publishCurrent()
  assert.equal(harness.saveCalls.at(-1).videoClips[1].videoUrl, 'https://cdn.baxiaota.com/new-second.mp4')
  assert.equal(harness.saveCalls.at(-1).videoClips[0].videoUrl, before[0].url)
  assert.equal(page.getPlayableClipUrl({ url: 'mock-cloud://local', localPreviewUrl: 'blob:valid-local' }), 'blob:valid-local',
    'local file previews must keep working')
  assert.equal(page.getPlayableClipUrl({ url: 'https://cdn.baxiaota.com/current.mp4', localPreviewUrl: 'blob:stale' }),
    'https://cdn.baxiaota.com/current.mp4')

  const direct = createHarness({ storage: { 'pictographic-admin:words-draft': [asiaVideoWord()] } })
  const unchanged = plain(direct.page.form.video)
  direct.page.handleVideoUrlInput({ detail: { value: unchanged.url } })
  assert.deepEqual(plain(direct.page.form.video), unchanged, 're-entering the same URL must preserve its metadata')
  direct.page.handleVideoUrlInput({ detail: { value: 'https://cdn.baxiaota.com/direct-primary.mp4' } })
  await direct.page.publishCurrent()
  assert.equal(direct.saveCalls.at(-1).videoClips[0].videoUrl, 'https://cdn.baxiaota.com/direct-primary.mp4',
    'publishing primary edits without the explicit clip button must still save the new URL')
  direct.page.handleVideoUrlInput({ detail: { value: '' } })
  assert.equal(direct.page.videoPreviewSource, '', 'clearing the URL must not fall back to an old video')
}

async function testLeadingHyphenEntriesSaveAndPublish() {
  for (const id of ['-ia', '-tion', '-ly', '-able', 'aug-', 'study']) {
    const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [
      publishedWord(id, { status: 'draft' })
    ] } })
    assert.equal(harness.page.validateCurrent(), true, `${id} must pass current-entry validation`)
    harness.page.saveCurrentAsDraft()
    assert.equal(harness.storage['pictographic-admin:words-draft'][0].id, id)
    assert.equal(harness.page.validateAllWords(), true, `${id} must pass whole-list validation`)
    await harness.page.publishCurrent()
    assert.equal(harness.saveCalls.length, 1, `${id} must reach the server save`)
    assert.equal(harness.saveCalls[0].id, id, 'publishing must preserve the full original ID')
    assert.equal(harness.saveCalls[0].word, id)
    const validated = validateWordRecord(harness.saveCalls[0])
    assert.equal(validated.ok, true, `${id} payload must satisfy the real server schema: ${validated.errors}`)
    if (id.startsWith('-')) assert.equal(validated.value.kind, 'suffix')
  }
  const root = createHarness({ storage: { 'pictographic-admin:words-draft': [
    publishedWord('-ia', { entryType: 'root', kind: 'root', status: 'draft' })
  ] } })
  await root.page.publishCurrent()
  assert.equal(root.saveCalls[0].kind, 'root', 'an explicit root classification must remain intact')
  assert.equal(validateWordRecord(root.saveCalls[0]).ok, true)
}

function testAdminSearchOrder() {
  const { page } = createHarness()
  page.words = [
    ...['star', 'car', 'arc', 'ar-', '-ar-', '-ar', 'ar', 'a-', '-a', '-a-', 'a',
      'notebook', 'bookshelf', 'book'].map(id => publishedWord(id)),
    publishedWord('z', { word: 'Arch' }), publishedWord('x', { word: 'arch' }),
    publishedWord('ant', { meaning: 'AR' }), publishedWord('ar-id', { word: 'bee' }),
    publishedWord('fox', { phonetic: 'ar', level: 'ar', basicMeaning: 'ar' }),
    publishedWord('draft', { status: 'draft', word: 'ar' })
  ]
  const before = JSON.stringify(page.words)
  const displayedIds = () => plain(page.letterGroups.flatMap(group => group.words.map(word => word.id)))
  const original = displayedIds()
  const search = query => {
    page.keywordDraft = query
    page.applyKeywordSearch()
    return displayedIds()
  }
  assert.deepEqual(search('a').slice(0, 4), ['a', '-a', '-a-', 'a-'])
  for (const query of ['ar', 'AR', '  ar  ']) {
    assert.deepEqual(search(query), ['ar', '-ar', '-ar-', 'ar-', 'arc', 'x', 'z', 'car', 'star', 'ant', 'ar-id'])
  }
  assert.equal(search('ar-')[0], 'ar-')
  assert.deepEqual(search('book'), ['book', 'bookshelf', 'notebook'])
  page.clearKeywordSearch()
  assert.deepEqual(displayedIds(), original)
  assert.equal(JSON.stringify(page.words), before)
  page.activeBucket = 'draft'
  assert.deepEqual(search('ar'), ['draft'])
}

async function testLeadingHyphenImportAndLetterGroups() {
  const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [publishedWord('study')] } })
  const imported = ['-ia', '-tion', '-ly'].map(id => harness.page.normalizeImportedWord({ id, word: id, meaning: '后缀含义' }))
  assert.equal(harness.page.validateImportedWords(imported).ok, true)
  await harness.page.openImportReview(imported, true)
  await acceptIncoming(harness.page)
  assert.equal(harness.page.pendingWords.length, 3)
  await harness.page.commitPendingWordsToDrafts()
  await acceptIncoming(harness.page)
  assert.equal(harness.page.pendingWords.length, 0)
  assert.equal(harness.page.words.filter(word => word.status === 'draft').length, 3)
  assert.equal(harness.page.getFirstLetter({ id: '-ia', word: '-ia' }), 'I')
  harness.page.keyword = '-ia'
  assert.equal(harness.page.letterGroups[0].words[0].id, '-ia')
  harness.page.keyword = ''
  const group = harness.page.letterGroups.find(group => group.letter === 'I')
  assert(group.words.some(word => word.id === '-ia'), 'clearing search must restore the suffix in its letter group')
  await harness.page.publishAllDrafts()
  assert.equal(harness.saveCalls.length, 3)
  for (const word of harness.saveCalls) assert.equal(validateWordRecord(word).ok, true)
  assert.deepEqual(harness.saveCalls.map(word => word.id).sort(), ['-ia', '-ly', '-tion'])
}

async function testLeadingHyphenValidationStillRejectsInvalidEntries() {
  for (const invalid of ['-', '--ia', '-123', '123', '_ia']) {
    for (const field of ['id', 'word']) {
      const word = publishedWord('-ia', { status: 'draft', [field]: invalid })
      const harness = createHarness({ storage: { 'pictographic-admin:words-draft': [word] } })
      assert.equal(harness.page.validateCurrent(), false, `${field}=${invalid} must remain invalid`)
      assert.equal(harness.page.validateAllWords(), false)
      assert.equal(harness.page.validateImportedWords([word]).ok, false)
      await harness.page.publishCurrent()
      assert.equal(harness.saveCalls.length, 0)
    }
  }
  const duplicate = createHarness({ storage: { 'pictographic-admin:words-draft': [
    publishedWord('-ia', { status: 'draft' }), publishedWord('-ia')
  ] } })
  await duplicate.page.publishAllDrafts()
  assert.equal(duplicate.saveCalls.length, 0, 'duplicate suffix IDs must still be blocked')
}

async function createDetailView(uni = {}, timer = fn => fn()) {
  const app = process.env.WORD_APP_DIR
    ? pathToFileURL(path.resolve(process.env.WORD_APP_DIR) + path.sep)
    : new URL('../miniapp-uni/word-app1/', import.meta.url)
  const repository = await import(new URL('common/word-repository.js', app))
  const clientSchema = await import(new URL('common/content-schema.js', app))
  const detail = fs.readFileSync(new URL('pages/word-detail/index.vue', app), 'utf8')
    .split('<script>')[1].split('</script>')[0]
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"]\r?\n/gm, '').replace('export default', 'return')
  const component = new Function('deps', `with(deps){${detail}}`)({ ...repository, uni, BottomNav: {}, setTimeout: timer })
  const view = component.data()
  for (const [key, method] of Object.entries(component.methods)) view[key] = method.bind(view)
  for (const [key, getter] of Object.entries(component.computed)) Object.defineProperty(view, key, { get: getter.bind(view) })
  return { view, clientSchema }
}

async function testCrossSourceSeek() {
  const { view } = await createDetailView({}, setTimeout)
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const events = []
  view.word = { access: { canAccessFull: true }, videoClips: ['a','b','b'].map((id,i) => ({
    videoUrl: 'https://fixture.invalid/' + id + '.mp4', startSec: i * 10, endSec: i * 10 + 5
  })) }
  view.$nextTick = fn => queueMicrotask(fn)
  view.getVideoContext = () => ({
    pause() {}, seek: t => events.push(t), play: () => view.handleVideoPlay()
  })
  const select = index => view.selectVideoClip({ currentTarget: { dataset: { index } } })
  select(1)
  await wait(10)
  const slider = { detail: { value: 2 } }
  view.handleClipSliderChanging(slider)
  view.handleClipSliderChange(slider)
  view.handleVideoCanPlay()
  view.handleVideoLoadedMetadata()
  view.handleVideoEnded()
  assert(!view.pausedAtClipEnd)
  await wait(160)
  view.handleVideoTimeUpdate({ detail: { currentTime: 15.1 } })
  assert(view.shouldShowFullVideoPrompt)
  await wait(680)
  assert.deepEqual(events, [12], 'late canplay and the 800ms fallback must not restart the clip')
  view.playFullVideoFromPrompt()
  await wait(150)
  assert(view.isFullVideoMode && view.currentVideoUrl.endsWith('/b.mp4'))
  select(0)
  select(1)
  await wait(10)
  const context = view.getVideoContext()
  view.getVideoContext = () => ({ ...context, play() {} })
  view.handleVideoCanPlay()
  view.handleVideoTimeUpdate({ detail: { currentTime: 25 } })
  view.handleVideoEnded()
  assert(!view.pausedAtClipEnd)
  await wait(160)
  view.handleVideoEnded()
  assert(!view.pausedAtClipEnd, 'play requested but the new video has not started yet')
  view.handleVideoPlay()
  view.getVideoContext = () => context
  assert(view.clipIsPlaying && events.at(-1) === 10)
  view.handleVideoEnded()
  assert(view.shouldShowFullVideoPrompt)
  select(2)
  await wait(160)
  assert(view.clipIsPlaying && events.at(-1) === 20)
  view.pauseActiveClip()
  console.log('Cross-source seek, late events, rapid switches and same-source playback passed')
}

async function testReviewFixes() {
  const D = 'pictographic-admin:words-draft', P = 'pictographic-admin:pending-imports'
  const media = name => 'https://fixture.invalid/' + name
  const serverWords = [
    publishedWord('book', {
      explanation: '', tip: 'server tip', bookPage: 39, examples: [{ english: 'Read a book.' }],
      parts: [{ text: 'b', meaning: 'node' }], audioUrl: media('a.mp3'),
      illustrationImages: ['a', 'b'].map(id => ({ url: media(id + '.png') })),
      videoClips: ['a', 'b'].map(id => ({ videoUrl: media(id + '.mp4'), startSec: 1, endSec: 4 }))
    }),
    publishedWord('ia-', { status: 'archived' }), publishedWord('off', { status: 'unpublished' }),
    publishedWord('both', { tip: 'remote' }), publishedWord('other')
  ]
  const storage = { [D]: [publishedWord('book', { status: 'draft', explanation: '本机手写', parts: [{ label: 'b' }] }),
    publishedWord('both', { status: 'draft', tip: 'local' })] }
  const first = createHarness({ storage, serverWords })
  const stage = async (p, rows) => {
    p.importText = JSON.stringify(rows)
    await p.importWordsFromJson()
    await p.applyImportReview()
    assert.equal(p.importReview, null, p.importReview?.error)
  }
  await stage(first.page, [...serverWords.map(({id}) => ({id, meaning:'更新'})),
    { id:'new', meaning:'新增' }, { id:'pair', meaning:'甲' }, { id:'pair', meaning:'乙' }])
  await stage(first.page, {id:'pair', meaning:'丙'})
  const { page, saveCalls, storage: disk } = createHarness({ storage:first.storage, serverWords })
  assert.deepEqual(plain(page.pendingWords.filter(w => w.id === 'pair').map(w => w.meaning)), ['丙','甲','乙'])
  await page.commitPendingWordsToDrafts()
  const rows = page.importReview.rows
  assert.equal(rows.find(r => r.id === 'ia-').hidden, '已归档')
  assert.equal(rows.find(r => r.id === 'off').hidden, '已撤下')
  assert.deepEqual(rows.find(r => r.id === 'both').conflicts, ['tip'])
  await page.applyImportReview({ keys:rows.filter(r => !['new','other'].includes(r.id)).map(r => r.key), action:'replace' })
  assert.match(page.importResult, /成功 1 条，失败 0 条，跳过 6 条/)
  assert.equal(disk[P].length,8)
  assert.equal(page.form.id, 'book')
  page.saveCurrentAsDraft()
  await page.publishCurrent()
  const saved = saveCalls[0]
  assert.equal(saved.meaning, '更新')
  assert.equal(saved.explanation, '本机手写')
  assert.equal(saved.parts[0].meaning, 'node')
  assert.equal(saved.tip, 'server tip')
  assert.equal(saved.bookPage, 39)
  assert.equal(saved.examples[0].english, 'Read a book.')
  assert.equal(saved.audioUrl, media('a.mp3'))
  assert.equal(saved.videoClips.length, 2)
  assert.equal(saved.illustrationImages.length, 2)
  await page.commitPendingWordsToDrafts()
  const get = id => page.importReview.rows.find(r => r.id === id)
  get('new').action = 'wait'
  get('ia-').action = 'replace'
  await page.applyImportReview()
  assert.match(page.importReview.error, /恢复/)
  get('ia-').restore = true
  get('both').action = 'replace'
  await page.applyImportReview()
  assert.match(page.importReview.error, /逐项确认/)
  Object.assign(get('both'), { action:'merge', edit:plain(get('both').base), decisions:{tip:true} })
  const pair = page.importReview.rows.filter(r => r.id === 'pair')
  pair[1].action = 'separate'
  await page.applyImportReview()
  assert.equal(page.words.find(w => w.id === 'ia-').status, 'draft')
  assert.equal(page.words.find(w => w.id === 'both').tip, 'local')
  assert.equal(page.words.find(w => w.id === 'pair').meaning, '甲')
  assert.deepEqual(disk[P].filter(w => w.id === 'pair').map(w => w.meaning), ['丙','乙'])
  assert.equal(saveCalls.length,1)
  console.log('Review: server fields, local edits, conflicts, hidden statuses, versions and selected batch passed')
}

async function testReviewAppend() {
  assert.equal(review.appendText('甲\n乙\r\n \n', '\n\n丙\n丁'), '甲\n乙\n丙\n丁')
  assert.equal(review.appendText('甲乙', '乙'), '甲乙\n乙')
  assert.equal(review.appendText('甲', '甲'), '甲')
  assert.equal(review.appendText(' \n', '乙'), '乙')
  assert.equal(review.appendText('甲', ''), '甲')
  const url = name => 'https://fixture.invalid/' + name
  const clip = (name, startSec, title) => ({ videoUrl: name && url(name), startSec, endSec: startSec + 5, title, focus: title, note: title })
  const image = (name, assetId) => ({ url: url(name), assetId, alt: name, title: name, provider: 'test' })
  const original = publishedWord('book', {
    meaning: 'n.书；书籍', explanation: '第一行\n第二行', audioUrl: url('old.mp3'),
    illustrationImages: [image('a.png', 'a'), image('b.png', 'b')],
    videoClips: [clip('a.mp4', 0, '手工'), clip('a.mp4', 5, '原二')]
  })
  const incoming = {
    id: 'book', meaning: 'v.预订；预约', explanation: '\n新增讲解', audioUrl: url('new.mp3'),
    illustrationImages: [image('a2.png', 'a'), image('b.png', 'other'), image('c.png', 'c'), image('d.png', 'd')],
    video: { url: url('b.mp4') },
    videoClips: [clip('a.mp4', 0, '重复'), clip('', 0, '新一'), clip('c.mp4', 0, '新二'), clip('', 5, '新三'), clip('c.mp4', 0, '重复')]
  }
  const dataPath = new URL(`../server/local-data/test-merge-${process.pid}-${Date.now()}.json`, import.meta.url)
  const store = createWordStore({ dataPath })
  try {
    const { page, storage } = createHarness({ storage: { 'pictographic-admin:words-draft': [original] } })
    const analyze = fields => review.analyze(page, [page.normalizeImportedWord({ id: 'book', ...fields })], [], true)[0]
    const legacy = analyze({ video: { ...clip('b.mp4', 0, '单段'), clipId: 'legacy' } })
    assert.deepEqual(plain(legacy.candidate.videoClips.map(c => c.clipId)), ['legacy'])
    assert.equal(review.appendMedia(legacy, 'videoClips').result.length, 3)
    const missing = analyze({ meaning: '新释义', videoClips: [clip('', 0, '缺地址')], illustrationImages: [{}] })
    const staged = review.resolvedWord(page, missing, true)
    assert.equal(staged.videoClips.length, 2)
    assert.equal(staged.illustrationImages.length, 2)
    assert.equal(staged._providedFields.videoClips, false)
    assert.equal(staged._providedFields.illustrationImage, false)
    page.importText = JSON.stringify(incoming)
    await page.importWordsFromJson()
    await acceptIncoming(page)
    await page.commitPendingWordsToDrafts()
    const row = page.importReview.rows[0]
    const quick = review.resolvedWord(page, { ...row, action: 'replace' }, false)
    assert.equal(quick.meaning, incoming.meaning)
    assert.equal(quick.audioUrl, original.audioUrl)
    assert.equal(quick.videoClips.length, 2)
    assert.equal(quick.illustrationImages[0].url, url('a.png'))
    const source = fs.readFileSync(new URL('../../components/import-review/import-review.vue', ADMIN_PAGE_PATH), 'utf8')
    const script = source.split('<script>')[1].split('</script>')[0].replace(/^import .*$/m, '').replace('export default', 'return')
    const component = new Function('deps', `with(deps){${script}}`)(review)
    const dialog = { ...component.methods, current: row, $set: (obj, k, v) => { obj[k] = v } }
    dialog.choose('merge')
    dialog.media = component.computed.media.call(dialog)
    assert.equal(dialog.media.illustrationImage.incomingCount, 4)
    assert.equal(dialog.media.videoClips.originalCount, 2)
    assert.equal(dialog.media.videoClips.incomingCount, 5)
    for (const key of ['meaning', 'explanation', 'videoClips', 'illustrationImage']) {
      dialog.appendField(key)
      const previous = plain(row.edit[key])
      dialog.useField(key, row.candidate)
      dialog.useField(key, row.base)
      dialog.appendField(key)
      dialog.appendField(key)
      assert.deepEqual(plain(row.edit[key]), previous)
    }
    row.edit.explanation += '（修订）'
    await page.applyImportReview()
    assert.equal(page.importReview, null, page.importReview?.error)
    const reloaded = createHarness({ storage, store }).page
    assert.equal(reloaded.form.status, 'draft')
    assert.equal(reloaded.form.videoClips.length, 5)
    assert.equal(reloaded.form.illustrationImages.length, 4)
    await reloaded.publishCurrent()
    const saved = (await store.findWordDetailContext('book')).word
    const refreshed = reloaded.normalizeServerWord(saved)
    assert.equal(refreshed.meaning, 'n.书；书籍\nv.预订；预约')
    assert.equal(refreshed.explanation, '第一行\n第二行\n新增讲解（修订）')
    assert.equal(refreshed.audioUrl, original.audioUrl)
    assert.equal(new Set(saved.videoClips.map(c => c.clipId)).size, 5)
    assert.deepEqual(saved.videoClips.map(c => c.focus), ['手工', '原二', '新一', '新二', '新三'])
    assert.deepEqual(saved.illustrationImages.map(i => i.assetId), ['a', 'b', 'c', 'd'])
    assert.equal(saved.illustrationImage.url, url('a.png'))
    assert.equal(toBasicWord(saved).illustrationImages, undefined)
    assert.equal(toFeaturedTextWord(saved).illustrationImages, undefined)
    assert(!validateWordRecord({ ...saved, illustrationImages: [image('a.png', 'a'), { url: 'blob:bad' }] }).ok)
    let preview
    const { view, clientSchema } = await createDetailView({ previewImage: options => { preview = options } })
    view.word = clientSchema.normalizeWordRecord(toFeaturedDetailWord(saved, { includeMedia: true }))
    assert.equal(view.meaningSegments.map(s => s.text).join(''), saved.meaning)
    assert.deepEqual(view.meaningSegments.filter(s => s.italic).map(s => s.text), ['n.', 'v.'])
    assert.equal(view.fullImageryText, saved.explanation)
    view.previewIllustrationImage(2)
    assert.equal(preview.current, url('c.png'))
    assert.deepEqual(preview.urls, ['a.png', 'b.png', 'c.png', 'd.png'].map(url))
    view.$nextTick = cb => cb()
    let seek, playing
    view.getVideoContext = () => ({
      seek: seconds => { seek = seconds },
      play: () => { playing = view.currentVideoUrl; view.handleVideoPlay() },
      pause: () => { playing = null }
    })
    const schedule = view.scheduleClipPlayback
    view.scheduleClipPlayback = (delay, callback) => {
      if (view.pendingClipAutoplay) {
        view.handleVideoTimeUpdate({ detail: { currentTime: 5.38 } })
        view.handleVideoEnded()
        assert.equal(view.pausedAtClipEnd, false, 'old source cannot finish the new clip')
      }
      schedule(delay, callback)
    }
    for (const [i, name] of ['a', 'a', 'b', 'c', 'b'].entries()) {
      view.selectVideoClip({ currentTarget: { dataset: { index: i } } })
      assert.equal(view.currentVideoUrl, url(name + '.mp4'))
      assert.equal(view.hasPlayableVideo, true)
      assert.equal(view.activeVideoStart, [0, 5, 0, 0, 5][i])
      assert.equal(view.activeVideoEnd, view.activeVideoStart + 5)
      assert.equal(playing, view.currentVideoUrl)
      assert.equal(seek, view.activeVideoStart)
      view.handleVideoTimeUpdate({ detail: { currentTime: view.activeVideoEnd } })
      assert.equal(playing, null)
      view.playFullVideoFromPrompt()
      assert.equal(playing, view.activeVideoUrl)
      assert.equal(seek, 0)
    }
    console.log('Review → draft → publish → detail: two text fields, four images, five clips passed')
  } finally {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath)
  }
}

async function testVideoPublishCycle() {
  const dataPath = new URL(`../server/local-data/test-video-cycle-${process.pid}-${Date.now()}.json`, import.meta.url)
  const store = createWordStore({ dataPath })
  const first = 'https://fixture.invalid/first.mp4'
  const second = 'https://fixture.invalid/second.mp4'
  const word = publishedWord('arterial', {
    video: { title: 'arterial讲解', targetPart: 'arterial', startSec: 0, endSec: 0 }, videoClips: [],
    bookPage: 63, audioUrl: 'https://fixture.invalid/audio.mp3',
    illustrationImage: { url: 'https://fixture.invalid/image.png' }
  })
  const { view, clientSchema } = await createDetailView()
  const { page, saveCalls } = createHarness({ store, serverWords: [word] })
  await page.refreshPublishedWordsFromServer()
  page.applySelectedEntry(page.words.find(w => w.id === word.id), 'uploaded')
  const publish = async expected => {
    const count = saveCalls.length
    await page.publishCurrent()
    assert.equal(saveCalls.length, count + 1, page.saveState)
    const { word: saved } = await store.findWordDetailContext(word.id)
    assert.equal(saved.bookPage, word.bookPage)
    assert.equal(saved.audioUrl, word.audioUrl)
    assert.equal(saved.illustrationImage.url, word.illustrationImage.url)
    assert.equal(saved.explanation, word.explanation)
    view.word = clientSchema.normalizeWordRecord(toFeaturedDetailWord(saved, { includeMedia: true }))
    assert.deepEqual(view.videoClips.map(clip => clip.videoUrl), expected)
    assert.equal(view.hasVideoData, expected.length > 0)
    assert.equal(toFeaturedTextWord(saved).videoClips.length, expected.length)
    page.applySelectedEntry(page.normalizeServerWord(saved), 'uploaded')
  }
  const add = url => {
    page.handleVideoUrlInput({ detail: { value: url } })
    Object.assign(page.form.video, { startSec: 1, endSec: 7, title: '讲解' })
    assert.equal(page.commitCurrentVideoClip(), true)
  }
  try {
    await publish([])
    add(first)
    await publish([first])
    add(second)
    await publish([first, second])
    const merged = page.mergeImportedWord(page.form, page.normalizeImportedWord({ id: word.id, meaning: '文字更新' }))
    assert.deepEqual(plain(merged.videoClips).map(clip => clip.url), [first, second])
    page.removeVideoClip(0)
    await publish([second])
    assert.equal(page.form.videoSegment.videoUrl, second)
    page.removeVideoClip(0)
    await publish([])
    add(first)
    await publish([first])
    Object.assign(page.form, { video_url: first, videoUrl: first, fullVideoUrl: first, assetId: 'stale',
      storagePath: 'stale', video_clips: [page.form.videoSegment], clips: [page.form.videoSegment] })
    page.clearVideoAsset()
    await publish([])
    assert.doesNotMatch(JSON.stringify(saveCalls.at(-1)), /first\.mp4|second\.mp4|stale/)
    add(second)
    await publish([second])
    console.log('Admin publish → local store → detail clip counts: 0, 1, 2, 1, 0, 1, 0, 1')
  } finally {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath)
  }
}

async function testPendingImport(action, position) {
  const dataPath = new URL(`../server/local-data/test-pending-${process.pid}-${action}-${position}.json`, import.meta.url)
  const store = createWordStore({ dataPath })
  const clips = ['first', 'second'].map((name, i) => ({
    clipId: name, videoUrl: `https://fixture.invalid/${name}.mp4`, startSec: i * 10, endSec: i * 10 + 8
  }))
  const target = publishedWord('Asia-X', {
    videoClips: clips, videoSegment: clips[0], video_url: clips[0].videoUrl,
    illustrationImage: { url: 'https://fixture.invalid/image.png' },
    audioUrl: 'https://fixture.invalid/voice.mp3', bookPage: 66, tip: 'retain this',
    parts: [{ text: 'a', meaning: 'part' }], examples: [{ english: 'Example.' }]
  })
  const neighbor = publishedWord('asia-X', { videoClips: clips, bookPage: 33 })
  try {
    await store.replaceWords([target, neighbor])
    const { page, saveCalls } = createHarness({ store, serverWords: await store.listWords() })
    await page.refreshPublishedWordsFromServer()
    page.applySelectedEntry(page.words.find(w => w.id === target.id), 'uploaded')
    const row = { id: target.id, meaning: 'updated' }
    if (action === 'empty') row.videoClips = []
    if (['remove', 'partial', 'clear', 'replace', 'clearAgain'].includes(action)) row.videoClips = clips
    const rows = action === 'single' ? [] : [{ id: '-ia', meaning: 'new' }, { id: neighbor.id, meaning: 'neighbor' }]
    rows.splice(position, 0, row)
    page.importText = JSON.stringify(rows)
    await page.importWordsFromJson()
    await acceptIncoming(page)
    assert.equal(page.pendingWords[position]?.id, target.id, page.importResult)
    page.applySelectedEntry(page.pendingWords[position], 'pending')
    let expected = clips.map(c => c.videoUrl)
    if (action === 'remove' || action === 'partial') {
      page.removeVideoClip(0)
      expected.shift()
      if (action === 'remove') {
        page.removeVideoClip(0)
        expected = []
      }
    }
    if (['clear', 'replace', 'clearAgain', 'clearText'].includes(action)) {
      page.clearVideoAsset()
      assert.ok(!('_providedFields' in page.buildServerWordPayload(page.form)))
      expected = []
      if (action === 'replace') {
        expected.push('https://fixture.invalid/replacement.mp4')
        page.handleVideoUrlInput({ detail: { value: expected[0] } })
        Object.assign(page.form.video, { startSec: 0, endSec: 9 })
        assert.equal(page.commitCurrentVideoClip(), true)
      }
    }
    if (action === 'clearAgain' || action === 'textAgain') {
      page.importText = JSON.stringify({ id: target.id, meaning: 'updated again' })
      await page.importWordsFromJson()
      await acceptIncoming(page)
    }
    if (action === 'single') await page.publishCurrent()
    else await page.commitPendingWordsToDrafts()
    await acceptIncoming(page)
    assert.equal(page.form.id, rows[0].id)
    assert.equal(page.pendingWords.length, 0)
    if (action === 'single') await page.publishCurrent()
    else await page.publishAllDrafts()
    assert.ok(saveCalls.some(w => w.id === target.id), page.saveState)
    const read = async id => (await store.findWordDetailContext(id)).word
    const saved = await read(target.id)
    assert.equal(saved.id, target.id)
    assert.equal(saved.meaning, action.endsWith('Again') ? 'updated again' : 'updated')
    assert.deepEqual(saved.videoClips.map(c => c.videoUrl), expected)
    assert.equal(saved.illustrationImage.url, target.illustrationImage.url)
    assert.equal(saved.audioUrl, target.audioUrl)
    assert.equal(saved.bookPage, 66)
    assert.equal(saved.tip, target.tip)
    assert.equal(saved.parts[0].text, 'a')
    assert.equal(saved.examples[0].english, 'Example.')
    assert.equal(saved.explanation, target.explanation)
    assert.ok(!('_providedFields' in saved))
    const anon = toFeaturedTextWord(saved)
    assert.equal(anon.videoClips.length, expected.length)
    assert.equal(anon.access.hasIllustrationImage, true)
    if (!expected.length || action === 'replace') assert.doesNotMatch(JSON.stringify(saved), /first\.mp4|second\.mp4/)
    if (!expected.length) assert.ok(!toFeaturedTextWord({ ...saved, illustrationImage: {} }).access.mediaLoginRequired)
    const other = await read(neighbor.id)
    assert.deepEqual(other.videoClips.map(c => c.videoUrl), clips.map(c => c.videoUrl))
    assert.equal(other.bookPage, 33)
    if (action !== 'single') {
      assert.equal(other.meaning, 'neighbor')
      assert.equal((await read('-ia')).meaning, 'new')
    }
    console.log('Pending → publish → reread', action, position, expected.length, 'clips, image, audio, p.66 retained')
  } finally {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath)
  }
}

async function testPendingManualEdit(action, position) {
  const dataPath = new URL(`../server/local-data/test-manual-${process.pid}-${action}-${position}.json`, import.meta.url)
  const store = createWordStore({ dataPath })
  const clips = ['one', 'two'].map((clipId, i) => ({
    clipId, videoUrl: `https://fixture.invalid/${clipId}.mp4`, startSec: i * 10, endSec: i * 10 + 8
  }))
  const hasClips = ['edit', 'append', 'replace', 'text', 'clearFields', 'refill'].includes(action)
  const target = publishedWord('Athens', {
    phonetic: '/old/', videoClips: hasClips ? clips : [], bookPage: 66,
    illustrationImage: { url: 'https://fixture.invalid/image.png', title: 'original' },
    audioUrl: 'https://fixture.invalid/audio.mp3', parts: [{ text: 'a', meaning: 'part' }]
  })
  const neighbor = publishedWord('athens', { phonetic: '/other/', videoClips: clips, bookPage: 33 })
  const single = action === 'single'
  const newUrl = 'https://fixture.invalid/manual.mp4'
  try {
    await store.replaceWords([target, neighbor])
    const { page, saveCalls } = createHarness({ store, serverWords: await store.listWords() })
    await page.refreshPublishedWordsFromServer()
    const rows = single ? [] : [{ id: neighbor.id, meaning: 'neighbor' }]
    rows.splice(position, 0, { id: target.id, meaning: 'updated' })
    page.importText = JSON.stringify(single ? rows[0] : rows)
    await page.importWordsFromJson()
    await acceptIncoming(page)
    page.selectEntry(target.id)
    assert.equal(page.form.id, target.id, page.importResult)
    const expected = hasClips ? clips.slice() : []
    const editedText = action === 'text' || action === 'switch'
    if (editedText) {
      page.form.phonetic = '/new/'
      page.form.explanation = '手动补充的完整意象'
    }
    if (action === 'clearFields') {
      page.form.phonetic = ''
      page.form.explanation = ''
      page.removePart(0)
      page.clearPronunciationAudioAsset()
      page.form.illustrationImage.title = 'manual title'
    } else if (action === 'refill') {
      page.loadVideoClipForEditing(1)
      page.cancelVideoClipEditing()
      page.selectEntry(neighbor.id)
      const pending = page.pendingWords.find(word => word.id === target.id)
      for (const key of ['phonetic', 'explanation', 'videoClips', 'illustrationImage', 'pronunciationAudio', 'parts']) {
        assert.equal(pending._providedFields[key], false, key)
      }
    } else if (action !== 'text') {
      if (action === 'replace') {
        page.clearVideoAsset()
        expected.length = 0
      }
      if (action === 'edit') {
        page.loadVideoClipForEditing(1)
        assert.equal(page.editingClipIndex, 1)
        expected.pop()
      }
      page.handleVideoUrlInput({ detail: { value: newUrl } })
      Object.assign(page.form.video, { startSec: '0', endSec: '10' })
      assert.equal(page.commitCurrentVideoClip(), true)
      expected.push({ videoUrl: newUrl, startSec: 0, endSec: 10 })
    }
    if (action === 'switch') {
      page.selectEntry(neighbor.id)
      assert.equal(page.form.id, neighbor.id)
      page.selectEntry(target.id)
      assert.equal(page.form.videoClips[0].url, newUrl)
      assert.equal(page.form.phonetic, '/new/')
    }
    if (single) await page.publishCurrent()
    else await page.commitPendingWordsToDrafts()
    await acceptIncoming(page)
    assert.equal(page.pendingWords.length, 0, page.saveState)
    const draft = page.words.find(word => word.id === target.id)
    assert.equal(draft.status, 'draft')
    if (single) await page.publishCurrent()
    else await page.publishAllDrafts()
    const saved = (await store.findWordDetailContext(target.id)).word
    const payload = saveCalls.find(word => word.id === target.id)
    assert.ok(payload, page.saveState)
    const clipValues = list => list.map(({ videoUrl, startSec, endSec }) => ({ videoUrl, startSec, endSec }))
    for (const word of [saved, payload, plain(draft)]) {
      assert.deepEqual(clipValues(word.videoClips), clipValues(expected), action)
      assert.equal(word.meaning, 'updated')
      if (action === 'clearFields') {
        assert.equal(word.phonetic, '')
        assert.equal(word.explanation, '')
        assert.equal(word.parts.length, 0)
        assert.equal(word.audioUrl, '')
        assert.equal(word.illustrationImage.title, 'manual title')
      } else {
        assert.equal(word.phonetic, editedText ? '/new/' : target.phonetic)
        assert.equal(word.explanation, editedText ? '手动补充的完整意象' : target.explanation)
        assert.equal(word.audioUrl, target.audioUrl)
        assert.equal(word.parts[0].text, 'a')
      }
      assert.equal(word.illustrationImage.url, target.illustrationImage.url)
      assert.equal(word.bookPage, target.bookPage)
      assert.ok(!Object.hasOwn(word, '_providedFields'))
    }
    assert.doesNotMatch(JSON.stringify(saveCalls), /_providedFields|resetVideo/)
    if (action === 'replace') assert.doesNotMatch(JSON.stringify(saved), /one\.mp4|two\.mp4/)
    const other = (await store.findWordDetailContext(neighbor.id)).word
    assert.equal(other.meaning, single ? neighbor.meaning : 'neighbor')
    assert.equal(other.phonetic, neighbor.phonetic)
    assert.equal(other.explanation, neighbor.explanation)
    assert.equal(other.bookPage, neighbor.bookPage)
    assert.deepEqual(clipValues(other.videoClips), clipValues(clips))
    console.log('P2-06 pending → draft → publish → reread', action, position, expected.length, 'clips')
  } finally {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath)
  }
}

async function testRawImportTimes() {
  const { page, saveCalls } = createHarness({ storage: { 'pictographic-admin:words-draft': [publishedWord('study')] } })
  const url = 'https://fixture.invalid/a.mp4'
  for (const field of ['startSec', 'endSec', 'start_sec', 'end_sec']) {
    for (const value of ['broken', '   ', -1, true, false, [], [1], {}, 'Infinity', '1e999']) {
      const clip = { videoUrl: url, endSec: 10, [field]: value }
      for (const source of [clip, { video: clip }, { videoClips: [clip] }, { video_clips: [clip] }, { clips: [clip] }]) {
        page.importText = JSON.stringify([{ id: 'first' }, { id: 'Athens', ...source }])
        page.importWordsFromJson()
        assert.equal(page.pendingWords.length, 0, page.importText)
        assert.ok(page.importResult.includes('Athens') && page.importResult.includes(field), page.importResult)
      }
    }
  }
  page.importText = '[{"id":"Athens","videoClips":[{"startSec":1e999,"endSec":10}]}]'
  page.importWordsFromJson()
  assert.equal(page.pendingWords.length, 0)
  assert.equal(saveCalls.length, 0)
  const rows = [undefined, null, '', 0, '0', 0.25, '1.5'].map((startSec, i) =>
    ({ id: 'valid' + i, videoClips: [{ videoUrl: url, startSec, endSec: '10.5' }] }))
  rows.push({ id: 'legacy', video: { url, start_sec: '5', end_sec: '10' } }, { id: 'text' })
  page.importText = JSON.stringify(rows)
  await page.importWordsFromJson()
  await acceptIncoming(page)
  assert.equal(page.pendingWords.length, rows.length, page.importResult)
  assert.equal(page.pendingWords.find(w => w.id === 'legacy').video.startSec, 5)
  console.log('P2-05: invalid raw imports rejected, missing, decimal and legacy times accepted')
}

for (const [action, position] of [['single', 0], ['text', 0], ['text', 1], ['text', 2], ['empty', 0],
  ['clear', 0], ['clear', 1], ['clearText', 2], ['remove', 2], ['partial', 1], ['replace', 2],
  ['clearAgain', 1], ['textAgain', 0]]) {
  await testPendingImport(action, position)
}
for (const [action, position] of [['single', 0], ['batch', 0], ['batch', 1], ['text', 1],
  ['switch', 0], ['edit', 1], ['append', 0], ['replace', 1], ['clearFields', 0], ['refill', 0]]) {
  await testPendingManualEdit(action, position)
}
await testRawImportTimes()
await testReviewFixes()
await testCrossSourceSeek()
await testReviewAppend()
await testVideoPublishCycle()
await testLeadingHyphenEntriesSaveAndPublish()
testAdminSearchOrder()
await testLeadingHyphenImportAndLetterGroups()
await testLeadingHyphenValidationStillRejectsInvalidEntries()
await testManualVideoUrlUpdatesSourceAndSavedClip()
await testManualVideoUrlCancelAndDirectPublish()
await testCaseDistinctPublishKeepsBothEntries()
await testSingleCaseDistinctPublishAndSelection()
await testFailedPublishRejectsDifferentServerId()
await testWriteIdentityCannotFallBackToNamesOrAliases()
await testFailedRenameDoesNotCreateDuplicateOnDraftSave()
await testDuplicateIdsCannotDriveAmbiguousActions()
testCurrentDraftSaveIsAtomicAndScoped()
await testSinglePublishValidationScope()
await testBatchPublishValidatesOnlyItsDrafts()
await testEmptyVideoPlaceholderIsNotAClip()
testPrototypeNamesAreValidWordIds()
await testSeedAndPublishedRefresh()
await testRealDraftWins()
await testUnsafeSessionEditsBlockRefresh()
await testPublishedCacheConfirmation()
await testPendingSelectionStaysUntouched()
await testArchivedConflictAcceptAndCancel()
await testRefreshFailuresKeepSnapshots()
await testRefreshStorageFailureRollsBackWithoutSuccess()
await testActualPublishPreservesNodeAndPrimaryVideoEdits()
await testActualSecondaryClipEditingAndInvalidClear()
await testFullFieldRoundTrip()
console.log('Admin published word refresh tests passed')
