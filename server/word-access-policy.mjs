import { isProductionIllustrationImageUrl } from '../miniapp-uni/word-app1/common/content-schema.js'

function cloneObject(value) {
  return JSON.parse(JSON.stringify(value || {}))
}

function isPlainObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function normalizeNumber(value, fallback = 0) {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : fallback
}

function normalizeOptionalNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : null
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function setIfPresent(target, key, value) {
  if (value === undefined || value === null) return
  if (typeof value === 'string' && !value.trim()) return
  if (isPlainObject(value) && Object.keys(value).length === 0) return
  target[key] = value
}

function normalizeBasicPronunciationAudio(value, word = {}) {
  const source = isPlainObject(value) ? value : {}
  const audioUrl = normalizeString(source.audioUrl || source.audio_url || source.url || word.audioUrl || word.audio_url)
  if (!audioUrl) return {}

  const audio = {
    url: audioUrl,
    audioUrl
  }
  setIfPresent(audio, 'durationSec', normalizeOptionalNumber(source.durationSec || source.duration_sec))
  setIfPresent(audio, 'provider', normalizeString(source.provider))
  setIfPresent(audio, 'uploadedAt', normalizeString(source.uploadedAt || source.uploaded_at))
  return audio
}

export function createAccessPayload(options = {}) {
  const canAccessFull = Boolean(options.canAccessFull)
  const charged = Boolean(options.charged)
  const membershipActive = Boolean(options.membershipActive)
  const remainingQuota = normalizeOptionalNumber(options.remainingQuota)

  return {
    level: canAccessFull ? 'full' : 'basic',
    canAccessFull,
    reason: options.reason === undefined ? null : options.reason,
    charged,
    chargeAmount: charged ? normalizeNumber(options.chargeAmount, 1) : 0,
    remainingQuota,
    membershipActive,
    membershipType: normalizeString(options.membershipType) || 'none',
    membershipExpireAt: options.membershipExpireAt || null
  }
}

export function toBasicWord(sourceWord, accessOptions = {}) {
  const source = cloneObject(sourceWord)
  const word = {
    id: source.id,
    word: source.word,
    meaning: source.basicMeaning || source.basic_meaning || source.meaning || '',
    basicMeaning: source.basicMeaning || source.basic_meaning || source.meaning || '',
    phonetic: source.phonetic || '',
    level: source.level || '',
    group: source.group || '',
    status: source.status || '',
    cardType: source.cardType || source.card_type || '',
    bookPage: source.bookPage || source.book_page || '',
    image: normalizeString(source.image),
    updatedAt: source.updatedAt || source.updated_at || '',
    access: createAccessPayload({
      ...accessOptions,
      canAccessFull: false,
      charged: false,
      chargeAmount: 0
    })
  }

  const pronunciationAudio = normalizeBasicPronunciationAudio(
    source.pronunciationAudio || source.pronunciation_audio || source.audio,
    source
  )
  setIfPresent(word, 'pronunciationAudio', pronunciationAudio)
  setIfPresent(word, 'audioUrl', pronunciationAudio.audioUrl)

  return word
}

// Display-only projection for the single current homepage recommendation.
// The ordinary basic whitelist and detail access payload are unchanged.
export function toHomepageFeaturedWord(sourceWord) {
  const source = cloneObject(sourceWord)
  return {
    ...toBasicWord(source),
    parts: Array.isArray(source.parts) ? source.parts.filter(isPlainObject).map(part => {
      return {
        text: typeof part.text === 'string' && part.text ? part.text : typeof part.label === 'string' ? part.label : '',
        meaning: typeof part.meaning === 'string' && part.meaning ? part.meaning : typeof part.title === 'string' ? part.title : ''
      }
    }) : [],
    explanation: typeof source.explanation === 'string' ? source.explanation : ''
  }
}

export function toFullWord(sourceWord, accessOptions = {}) {
  const word = cloneObject(sourceWord)
  word.access = createAccessPayload({
    canAccessFull: true,
    ...accessOptions
  })
  return word
}

export function toFeaturedTextWord(sourceWord) {
  return toFeaturedDetailWord(sourceWord)
}

// Evaluate normalized clips before removing URLs. Never probe the remote resource.
function isFeaturedClip(clip) {
  if (!isPlainObject(clip)) return false
  const start = clip.startSec ?? 0
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(clip.endSec) || clip.endSec <= start) return false
  const url = normalizeString(clip.videoUrl)
  if (!url || /\s/.test(url)) return false
  const media = url.replace(/^cloud:\/\//i, 'https://')
  if (process.env.NODE_ENV === 'development') {
    return /^https:\/\/[^/?#]+/i.test(media) || /^http:\/\/(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])(?=[:/?#]|$)/i.test(url)
  }
  return isProductionIllustrationImageUrl(media) && !/example\.com/i.test(url)
}

// The route decides current recommendation and verified login. The store
// normalizes legacy video fields into videoClips before this projection.
export function toFeaturedDetailWord(sourceWord, { includeMedia = false } = {}) {
  const source = cloneObject(sourceWord)
  const clips = Array.isArray(sourceWord?.videoClips) ? sourceWord.videoClips.filter(isFeaturedClip) : []
  const images = (Array.isArray(source.illustrationImages) && source.illustrationImages.length
    ? source.illustrationImages : [source.illustrationImage])
    .filter(image => isPlainObject(image) && isProductionIllustrationImageUrl(image.url))
  const hasIllustrationImage = images.length > 0
  const pickStrings = (record, keys) => Object.fromEntries(keys
    .filter((key) => typeof record[key] === 'string')
    .map((key) => [key, record[key]]))
  const word = {
    ...toBasicWord(source),
    ...pickStrings(source, ['meaning', 'tip', 'explanation', 'intro', 'pictograph', 'videoTitle']),
    parts: Array.isArray(source.parts) ? source.parts.filter(isPlainObject).map((part) =>
      pickStrings(part, ['text', 'label', 'meaning', 'title', 'targetId', 'color', 'bgColor', 'borderColor'])) : [],
    examples: Array.isArray(source.examples) ? source.examples.map((example) =>
      typeof example === 'string' ? example : pickStrings(isPlainObject(example) ? example : {},
        ['english', 'chinese', 'text', 'en', 'sentence', 'zh', 'translation'])) : [],
    siblingIds: Array.isArray(source.siblingIds) ? source.siblingIds.filter((id) => typeof id === 'string') : [],
    videoClips: clips.map((clip) => ({
      ...pickStrings(clip, ['clipId', 'title', 'segmentTitle', 'focus', 'targetPart', 'note']),
      ...(includeMedia ? pickStrings(clip, ['videoUrl']) : {}),
      ...Object.fromEntries(['startSec', 'endSec'].filter((key) => Number.isFinite(clip[key])).map((key) => [key, clip[key]]))
    }))
  }
  if (includeMedia && hasIllustrationImage) {
    const visible = images.map(image => pickStrings(image, ['url', 'title', 'alt']))
    word.illustrationImage = visible[0]
    if (visible.length > 1) word.illustrationImages = visible
  }
  const detail = toFullWord(word, {
    reason: 'FEATURED_WORD_FREE', charged: false, chargeAmount: 0,
    remainingQuota: null, membershipActive: false
  })
  if (!includeMedia && (hasIllustrationImage || clips.length)) {
    detail.access.mediaLoginRequired = true
    detail.access.hasIllustrationImage = hasIllustrationImage
  }
  return detail
}
