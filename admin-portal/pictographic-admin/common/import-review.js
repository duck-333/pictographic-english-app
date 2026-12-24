const copy = value => JSON.parse(JSON.stringify(value))
export const historyKey = 'pictographic-admin:import-history'
export const labels = {
	word: '词名', entryType: '类型', cardType: '卡片类型', phonetic: '音标',
	meaning: '中文释义', explanation: '一句话讲解', parts: '拆解节点',
	examples: '例句', bookPage: '书页', tip: '提示', intro: '介绍', pictograph: '象形说明', richTextHtml: '富文本',
	illustrationImage: '示意图', pronunciationAudio: '发音音频', videoClips: '视频片段'
}

export const actions = {
	add: '新增', stage: '暂存待核对', wait: '暂不处理', same: '相同跳过',
	keep: '保留原版', separate: '作为独立词条', replace: '采用新版', merge: '补充合并'
}

const mediaKeys = ['videoClips', 'illustrationImage', 'pronunciationAudio']

export function imagesOf(word) {
	return word.illustrationImages && word.illustrationImages.length ? word.illustrationImages :
		(word.illustrationImage && (word.illustrationImage.url || word.illustrationImage.assetId) ? [word.illustrationImage] : [])
}

export function setImages(word, images) {
	word.illustrationImages = images
	word.illustrationImage = images[0] || {}
}

export function appendText(original = '', incoming = '') {
	if (!incoming.trim() || original === incoming) return original
	if (!original.trim()) return incoming
	const left = original.replace(/(?:\r?\n[ \t]*)+$/, '')
	const right = incoming.replace(/^(?:[ \t]*\r?\n)+/, '')
	return left === right ? left : left + '\n' + right
}

function hasMedia(word, key) {
	if (key === 'videoClips') return word.videoClips.length > 0
	if (key === 'illustrationImage') return imagesOf(word).length > 0
	const media = word[key]
	return !!(media.url || media.assetId || media.storagePath || media.localPreviewUrl)
}

function playableClip(clip) {
	return /^(https|cloud):\/\/\S+$/i.test(clip.url) &&
		Number(clip.startSec) >= 0 && Number(clip.endSec) > Number(clip.startSec)
}

// Inherited previews are not additional media supplied by the incoming record.
export function incomingMedia(page, input) {
	const fields = input._providedFields
	return {
		videoClips: !fields || fields.videoClips || (fields.video && fields.video.url)
			? input.videoClips.filter(playableClip) : [],
		illustrationImage: !fields || fields.illustrationImage
			? imagesOf(input).filter(image => page.isProductionIllustrationImageUrl(image.url)) : []
	}
}

function sameResource(a, b) {
	return !!((a.url && a.url === b.url) ||
		(a.assetId && a.assetId === b.assetId && (!a.provider || !b.provider || a.provider === b.provider)) ||
		(a.storagePath && a.storagePath === b.storagePath && a.provider === b.provider))
}

export function appendMedia(row, key) {
	const result = key === 'videoClips' ? row.base.videoClips.slice() : imagesOf(row.base).slice()
	const incoming = row.media[key]
	const originalCount = result.length
	for (const item of incoming) {
		if (!result.some(old => sameResource(old, item) && (key !== 'videoClips' ||
			(Number(old.startSec) === Number(item.startSec) && Number(old.endSec) === Number(item.endSec))))) {
			result.push(item)
		}
	}
	return { originalCount, incomingCount: incoming.length, result: key === 'videoClips' ? combineClips(result) : result }
}

// Ignore generated IDs, editor state and redundant legacy aliases when comparing content.
function values(word, key) {
	const item = word[key]
	if (key === 'parts') return item.map(p => [p.label, p.title, p.targetId, p.color, p.bgColor, p.borderColor])
	if (key === 'videoClips') return item.map(c => [c.url, c.assetId, c.storagePath, c.startSec, c.endSec, c.title, c.focus, c.targetPart, c.note])
	if (key === 'illustrationImage') return imagesOf(word).map(image => [image.url, image.assetId, image.title, image.alt, image.provider])
	if (key === 'pronunciationAudio') return [item.url, item.assetId, item.storagePath]
	return Array.isArray(item) && !item.length ? '' : item || ''
}

export function differences(left, right) {
	return Object.keys(labels).filter(key => JSON.stringify(values(left, key)) !== JSON.stringify(values(right, key)))
}

function nameKey(word) {
	return JSON.stringify([word.word.trim().toLowerCase(), word.entryType])
}

function indexByName(words) {
	const index = new Map()
	for (const word of words) {
		const key = nameKey(word)
		if (!index.has(key)) index.set(key, [])
		index.get(key).push(word)
	}
	return index
}

// Compare the editable fields once. Legacy mirrors are synchronized from their canonical field.
const aliases = new Set(['id', 'status', 'createdAt', 'updatedAt', 'kind', 'audioUrl', 'audio', 'pronunciation_audio',
	'illustrationImages', 'video', 'videoSegment', 'video_segment', 'video_clips', 'clips', '_providedFields'])

function present(word, key) {
	if (mediaKeys.includes(key)) return hasMedia(word, key)
	const value = word[key]
	if (Array.isArray(value)) return value.length > 0
	if (value && typeof value === 'object') return Object.keys(value).length > 0
	return typeof value === 'string' ? !!value.trim() : !!value
}

// Only fill a matching node. Never append or reorder the decomposition.
export function fillPartDetails(parts, original) {
	return parts.map((part, index) => {
		const old = original[index]
		if (!old || old.label !== part.label || (old.targetId && part.targetId && old.targetId !== part.targetId)) return part
		const result = { ...part }
		for (const key of Object.keys(old)) {
			if (!present(result, key)) result[key] = old[key]
		}
		return result
	})
}

function mergeSources(page, saved, online) {
	const conflicts = []
	if (!saved || !online) return { base: saved || online, conflicts }
	const base = copy(saved)
	if (!base.kind && online.kind && saved.entryType === online.entryType) base.kind = online.kind
	base.parts = fillPartDetails(base.parts, online.parts)
	let enriched = JSON.stringify(base.parts) !== JSON.stringify(saved.parts)
	for (const key of Object.keys(online)) {
		if (aliases.has(key) || !present(online, key)) continue
		if (!present(base, key)) {
			if (key === 'illustrationImage') setImages(base, copy(imagesOf(online)))
			else base[key] = copy(online[key])
			enriched = true
		} else if (JSON.stringify(page.stableComparableValue(values(base, key))) !==
			JSON.stringify(page.stableComparableValue(values(online, key)))) {
			conflicts.push(key)
		}
	}
	return { base: page.normalizeWord(base), conflicts, enriched }
}

export function analyze(page, incoming, server, staging) {
	const local = new Map()
	const ambiguous = new Set()
	for (const w of page.words) {
		if (local.has(w.id)) ambiguous.add(w.id)
		local.set(w.id, w)
	}
	const pending = new Map()
	for (const word of page.pendingWords) pending.set(word.id, pending.has(word.id) ? null : word)
	const counts = new Map()
	for (const w of staging ? incoming : page.pendingWords) counts.set(w.id, (counts.get(w.id) || 0) + 1)
	const remote = new Map(server.map(w => [w.id, w]))
	const names = indexByName([...page.words, ...server, ...page.pendingWords, ...incoming])
	return incoming.map((input, index) => {
		const id = input.id
		const queued = staging && counts.get(id) === 1 && pending.get(id)
		const saved = local.get(id)
		const online = remote.get(id)
		const hidden = [online, saved].find(w => w && page.isHiddenAdminStatus(w.status))
		const original = mergeSources(page, saved, online)
		const base = queued || original.base
		const conflicts = queued ? [] : original.conflicts
		const multiple = counts.get(id) > 1 || (staging && pending.has(id))
		const source = [queued ? '未上传' : saved && '本机' + page.statusText(saved.status), online && '服务器' + page.statusText(online.status)].filter(Boolean).join(' / ')
		const media = incomingMedia(page, input)
		const candidate = base ? page.mergeImportedWord(base, input, media) : copy(input)
		const similar = names.get(nameKey(candidate)) || []
		const otherIds = [...new Set(similar.filter(w => w.id !== id).map(w => w.id))]
		const changed = base ? differences(base, candidate) : []
		const alternate = conflicts.length ? online : null
		const blocked = ambiguous.has(id)
		const kind = blocked || hidden || multiple || alternate || original.enriched ? 'changed' :
			base ? (changed.length ? 'changed' : 'same') : otherIds.length ? 'similar' : 'new'
		const action = kind === 'new' ? 'add' : kind === 'same' ? 'same' : staging && !blocked ? 'stage' : 'wait'
		return {
			key: index + 1, id, input, base, source, candidate, media, alternate, otherIds, changed, kind, blocked,
			multiple, queued: !!queued, original: original.base, hidden: hidden ? page.statusText(hidden.status) : '',
			conflicts, decisions: {}, restore: false, action, edit: null
		}
	})
}

function combineClips(clips) {
	const ids = new Set()
	return clips.map(clip => {
		const next = { ...clip }
		let index = 1
		while (!next.clipId || ids.has(next.clipId)) next.clipId = 'clip-' + index++
		if (next.clip_id) next.clip_id = next.clipId
		ids.add(next.clipId)
		return next
	})
}

export function resolvedWord(page, row, staging) {
	// Staging a separate version must not inherit another candidate's changes.
	const separate = staging && row.queued && row.action === 'stage'
	const word = separate ? (row.original ? page.mergeImportedWord(row.original, row.input, row.media) : copy(row.input)) :
		copy(row.action === 'merge' ? row.edit : row.candidate)
	if (row.action === 'replace' && row.base) {
		for (const key of mediaKeys) {
			if (!hasMedia(row.base, key)) continue
			if (key === 'illustrationImage') setImages(word, copy(imagesOf(row.base)))
			else word[key] = copy(row.base[key])
		}
		word.video = copy(word.videoClips[0] || row.base.video)
	}
	const base = separate ? row.original : row.base
	const changed = base ? differences(base, word) : []
	if (changed.includes('videoClips') || (!row.base && (row.input._providedFields || {}).resetVideo)) {
		page.clearLegacyVideoFields(word)
		word.videoClips = combineClips(word.videoClips)
		word.video = word.videoClips.length ? copy(word.videoClips[0]) : page.emptyVideoObject()
	}
	word.audioUrl = word.pronunciationAudio.url || ''
	if (changed.includes('entryType')) word.kind = word.entryType
	if (!staging) return page.normalizeWord({ ...page.stripImportMeta(word), status: 'draft' })

	// A staged row can contain inherited values for preview. Retain the original field
	// mask until the final draft decision, even across a second partial JSON import.
	if (row.queued && !separate) {
		if (row.base._providedFields) {
			word._providedFields = copy(row.base._providedFields)
			for (const key of changed) word._providedFields[key] = 'edited'
			if (changed.includes('videoClips')) word._providedFields.resetVideo = true
		}
	} else if (row.input._providedFields) {
		word._providedFields = copy(row.input._providedFields)
		if (base) {
			word._providedFields.videoClips = row.media.videoClips.length > 0
			word._providedFields.illustrationImage = row.media.illustrationImage.length > 0
		}
	}
	return page.normalizePendingWord(word)
}

export function saveVerified(uni, key, value) {
	// H5 can swallow QuotaExceededError. Check the stored value, not the return value.
	uni.setStorageSync(key, value)
	if (JSON.stringify(uni.getStorageSync(key)) !== JSON.stringify(value)) throw new Error('本机写入核对失败')
}

export function saveLists(uni, changes) {
	const previous = changes.map(([key]) => uni.getStorageSync(key))
	let attempted = 0
	try {
		for (const [key, value] of changes) {
			attempted++
			saveVerified(uni, key, value)
		}
	} catch (error) {
		let restored = true
		for (let i = attempted - 1; i >= 0; i--) {
			try {
				const key = changes[i][0]
				if (JSON.stringify(uni.getStorageSync(key)) === JSON.stringify(previous[i])) continue
				if (previous[i] === '' || previous[i] == null) {
					uni.removeStorageSync(key)
					if (uni.getStorageSync(key)) restored = false
				} else saveVerified(uni, key, previous[i])
			} catch (e) { restored = false }
		}
		throw new Error(restored ? '本机保存失败，已保留候选和当前编辑。请检查浏览器可用空间后重试。' : '本机存储恢复失败，请保留页面并核对草稿与候选。')
	}
}
