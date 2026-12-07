import { normalizeWordQuery } from './content-schema.js'

export const WORD_SEARCH_LIMIT = 20

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

function matchRank(word, keyword) {
  const name = normalizeWordQuery(word.word)
  if (name === keyword) return 0
  // Only a plain English query can match a root/affix spelling without its
  // boundary hyphens. Internal hyphens and literal hyphen queries stay intact.
  if (/^[a-z]+$/.test(keyword)) {
    const typedAffix = ['root', 'prefix', 'suffix'].includes(word.kind) ||
      /词根|词缀|前缀|后缀/.test(String(word.cardType || ''))
    const boundaryAffix = /^-?[a-z]+-?$/.test(name) && (name.startsWith('-') || name.endsWith('-'))
    if ((typedAffix || boundaryAffix) && name.replace(/^-+|-+$/g, '') === keyword) return 1
  }
  if (name.startsWith(keyword)) return 2
  if (name.includes(keyword)) return 3
  const meaning = word.basicMeaning || word.basic_meaning || word.meaning
  if ([word.id, meaning, word.phonetic, word.level]
    .some(value => normalizeWordQuery(String(value || '')).includes(keyword))) return 4
  return -1
}

// Shared by the server (before truncation), local records, and remote cache.
// Decorate once so ranking does not repeatedly normalize records during sort.
export function rankWordSearch(records, query, limit = 0) {
  const keyword = normalizeWordQuery(query)
  if (!keyword) return []
  const matches = records.map((word, index) => ({
    word, index, rank: matchRank(word, keyword), name: normalizeWordQuery(word.word)
  })).filter(item => item.rank >= 0)
  matches.sort((left, right) => left.rank - right.rank ||
    compareText(left.name, right.name) ||
    compareText(String(left.word.id || ''), String(right.word.id || '')) ||
    compareText(String(left.word.word || ''), String(right.word.word || '')) ||
    left.index - right.index)
  return matches.slice(0, limit > 0 ? limit : undefined).map(item => item.word)
}
