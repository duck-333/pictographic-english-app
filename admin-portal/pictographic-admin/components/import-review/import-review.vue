<template>
	<view class="review-shade" @touchmove.stop>
		<view class="review-card" role="dialog" aria-label="词条查重">
			<view class="review-head">
				<view>
					<view class="kicker">{{ session ? (session.staging ? 'JSON 导入 · 未上传' : '未上传 · 加入草稿') : '本机记录' }}</view>
					<view class="heading">{{ session ? '词条查重' : '导入记录' }}</view>
				</view>
				<view class="grow">
					<template v-if="session">
						<view>共 {{ session.rows.length }} 条 · 已核对本机和服务器各状态词条</view>
						<view class="muted">{{ session.staging ? '同 ID 的不同版本分别暂存到未上传，加入草稿前逐条核对。' : '有差异的词条默认留在未上传。保存到草稿后，仍需另行发布。' }}</view>
					</template>
					<text v-else>仅当前浏览器可见。导出旧版后可通过 JSON 查重重新导入。</text>
				</view>
				<button v-if="session" :disabled="!duplicates.length" @click="exportRows">导出重复 JSON</button>
				<button :disabled="busy" @click="$emit('close')">关闭</button>
			</view>
			<template v-if="session">
				<view class="filters">
					<button v-for="tab in tabs" :key="tab.key" :class="{active: tab.key === filter}" @click="changeFilter(tab.key)">
						{{ tab.name }} <text class="number">{{ tab.count }}</text>
					</button>
					<input v-model="query" @input="checked = []" placeholder="搜索词名或 ID" class="search"/>
				</view>
				<view v-if="batchVisible" class="filters">
					<text>已选 {{ selected.length }} 条</text>
					<button @click="selectShown">全选当前结果</button>
					<button @click="checked = []">取消选择</button>
					<button :disabled="busy || !selected.length" @click="batch('keep')">批量保留原版</button>
					<button :disabled="busy || !selected.length" @click="batch('replace')">批量使用新版</button>
					<text class="small">归档、撤下、冲突和多版本需单独处理。</text>
				</view>
				<view class="workspace">
					<view class="side">
						<view v-if="!shown.length" class="empty">没有匹配的词条</view>
						<view v-for="item in shown" :key="item.key" :class="['row', { chosen: current && item.key === current.key }]" @click="activeId = item.key">
							<view class="line">
								<button v-if="batchVisible" class="check" :class="{active:checked.includes(item.key)}" @click.stop="toggle(item.key)">{{ checked.includes(item.key) ? '✓' : '□' }}</button>
								<text class="row-title">{{ item.candidate.word }}</text>
								<text :class="['tag',item.action]">{{ item.blocked ? 'ID 冲突' : actions[item.action] }}</text>
							</view>
							<view class="small">{{ item.id }} · {{ item.source || types[item.kind] }}</view>
							<view v-if="item.multiple" class="small delta">候选 #{{ item.key }}　{{ item.candidate.meaning }}</view>
							<view v-if="item.changed.length" class="small delta">{{ fieldNames(item.changed) }}</view>
						</view>
					</view>
					<view v-if="current" :key="current.key" class="detail">
						<view class="line">
							<view class="title">{{ current.candidate.word }}</view>
							<text class="muted">ID　{{ current.id }}　·　{{ types[current.kind] }}</text>
						</view>
						<view v-if="current.blocked" class="notice">本机已有多条相同 ID 的记录，本次跳过。请先核对原记录。</view>
						<view v-if="current.otherIds.length" class="notice">同名同类型，其他 ID 为 {{ current.otherIds.join('、') }}。请核对，系统不会把不同 ID 合在一起。</view>
						<view v-if="current.multiple" class="notice">同 ID 有多个版本，已有候选保留。每次只能选择一个版本加入草稿。</view>
						<view v-if="current.hidden" class="notice">
							当前{{ current.hidden }}。保留原版不会更改状态。
							<button v-if="!session.staging" :class="{active:current.restore}" @click="toggleRestore">{{ current.restore ? '取消恢复' : '确认恢复到草稿' }}</button>
						</view>
						<view v-if="current.alternate" class="notice">本机与服务器的{{ fieldNames(current.conflicts) }}不同。请在补充合并中逐项确认。</view>
						<view v-if="current.kind === 'same'" class="notice ok">同 ID，本次提供的内容没有变化。保留原版，不另建草稿。</view>
						<view v-if="choices.length" class="choices">
							<button v-for="a in choices" :key="a" :class="{active: current.action === a}" @click="choose(a)">{{ actions[a] }}</button>
						</view>
						<view class="muted hint">{{ hint }}</view>
						<view v-if="current.base" class="compare heading-row">
							<text>字段</text><text>原版 · {{ current.source }}</text>
							<text>新版 · 含继承值</text>
						</view>
						<view v-for="key in visibleFields" :key="key" class="field">
							<view :class="current.base ? 'compare' : 'single'">
								<text class="label">{{ labels[key] || key }}</text>
								<text v-if="current.base" class="value">{{ describe(current.base, key) }}</text>
								<text class="value" :class="{different: current.changed.includes(key)}">{{ describe(current.candidate, key) }}</text>
							</view>
							<view class="online" v-if="current.conflicts.includes(key)">服务器　{{ describe(current.alternate,key) }}　{{ current.decisions[key] ? '已确认' : '待确认' }}</view>
							<view v-if="media[key]" class="muted hint">
								原有 {{ media[key].originalCount }} · 新增 {{ media[key].incomingCount }} · 追加去重后 {{ media[key].result.length }}
							</view>
							<view v-if="editing" class="edit">
								<view class="controls">
									<text class="small">合并结果</text>
									<button @click="useField(key,current.base)">保留原版</button>
									<button @click="useField(key,current.candidate)">使用新版</button>
									<button v-if="current.conflicts.includes(key)" @click="useField(key,current.alternate)">用线上</button>
									<button v-if="key === 'meaning' || key === 'explanation' || media[key]"
										:disabled="!!media[key] && !media[key].incomingCount"
										@click="appendField(key)">追加</button>
								</view>
								<textarea v-if="isText(key)" :value="current.edit[key]" :maxlength="-1" @input="current.edit[key] = $event.detail.value" />
								<text v-else class="value">{{ describe(current.edit,key) }}</text>
							</view>
						</view>
					</view>
					<view v-else class="empty">请切换分类或清除搜索条件</view>
				</view>
				<view class="footer">
					<view class="grow">
						<view v-if="session.error" class="error">{{ session.error }}</view>
						<view v-else>{{ busy ? '正在核对，请稍候…' : summary }}</view>
						<view class="small">{{ selected.length ? '请使用上方批量按钮，仅处理当前勾选记录。' : '下方确认按钮按所有分类的处理方式保存。' }}</view>
					</view>
					<button v-if="counts.new && duplicates.length" :disabled="busy || selected.length > 0" class="outline" @click="$emit('apply',true)">只{{ session.staging ? '导入' : '加入' }}新增 {{ counts.new }} 条</button>
					<button class="primary" :disabled="busy || !applicable || selected.length > 0" @click="$emit('apply',false)">{{ session.staging ? '确认导入未上传' : '按选择处理' }}</button>
				</view>
			</template>
			<view v-else class="log">
				<view v-if="!history.length" class="empty">还没有导入记录</view>
				<view v-for="(record,i) in history" :key="i" class="record">
					<view class="line">
						<view class="grow"><view class="title">{{ record.batch || '未命名批次' }} · {{ record.destination }}</view>
							<text class="muted">{{ record.date }}　{{ record.items.length }} 条</text>
						</view>
						<button @click="download(record,'导入记录')">导出记录</button>
						<button v-if="record.previous.length" @click="download({ words:record.previous },'更新前词条')">导出旧版</button>
					</view>
					<view class="log-items">{{ logText(record) }}</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { labels, actions, appendText, appendMedia, imagesOf, setImages } from '../../common/import-review.js'
const clone = obj => JSON.parse(JSON.stringify(obj))
export default {
	props: { session: Object, history: Array, busy: Boolean },
	data() {
		return {
			labels, actions, query: '', activeId: '', filter: 'review', checked: [],
			types: { new: '新增', same: '相同', changed: '同 ID 有差异', similar: '同名待核对' }
		}
	},
	created() {
		if (this.session && !this.counts.review) this.filter = this.counts.new ? 'new' : 'same'
	},
	computed: {
		counts() {
			const counts = { new: 0, same: 0, changed: 0, similar: 0 }
			this.session.rows.forEach(row => { counts[row.kind]++ })
			counts.review = counts.changed + counts.similar
			return counts
		},
		tabs() {
			return ['review','new','same'].map(key => ({key, name: key === 'review' ? '重复待处理' : this.types[key], count: this.counts[key]}))
		},
		duplicates() { return this.session.rows.filter(row => row.kind !== 'new') },
		shown() {
			const query = this.query.trim().toLowerCase()
			return this.session.rows.filter(row => {
				const match = this.filter === 'review' ? ['changed','similar'].includes(row.kind) : row.kind === this.filter
				return match && (!query || [row.id, row.candidate.word].some(text => text.toLowerCase().includes(query)))
			})
		},
		batchVisible() { return !this.session.staging && this.filter === 'review' },
		selected() { return this.batchVisible ? this.shown.filter(r => this.checked.includes(r.key)) : [] },
		current() { return this.shown.find(r => r.key === this.activeId) || this.shown[0] },
		choices() {
			const r = this.current
			if (!r || r.blocked || ['same','new'].includes(r.kind)) return []
			if (this.session.staging) return r.queued ? ['stage','wait','merge'] : ['stage','wait']
			if (r.hidden && !r.restore) return ['wait','keep']
			if (r.conflicts.length) return ['wait','keep','merge']
			return r.base ? ['wait','keep','merge','replace'] : ['wait','separate']
		},
		editing() { return this.current.action === 'merge' },
		hint() {
			const r = this.current
			return {
				stage: '只暂存到未上传，原词库不变。加入草稿前再决定合并或替换。',
				wait: this.session.staging ? '跳过本次导入，保留输入框中的 JSON。' : '候选留在未上传，可下次再处理。',
				keep: this.session.staging ? '不导入这条，原内容不变。' : '保留原版，并将这条候选从未上传移出。',
				replace: '采用新版文字和节点，已有视频、示意图和音频保持不变。更换媒体请选补充合并。',
				merge: '默认保留原版。释义和讲解可追加后改写，节点整组选择。保存后可在原编辑器调整媒体。',
				separate: '沿用新的 ID，保留同名旧词条。'
			}[r.action] || ''
		},
		visibleFields() {
			const r = this.current
			return [...new Set([...Object.keys(labels), ...r.conflicts])].filter(key =>
				[r.base, r.candidate, r.alternate, r.edit].some(w => w && this.describe(w,key) !== '—'))
		},
		media() {
			const row = this.current
			if (!row || !row.base) return {}
			return { videoClips: appendMedia(row, 'videoClips'), illustrationImage: appendMedia(row, 'illustrationImage') }
		},
		applicable() { return this.session.rows.some(r => r.action !== 'wait' && !r.blocked) },
		summary() {
			const counts = {}
			this.session.rows.forEach(row => { counts[row.action] = (counts[row.action] || 0) + 1 })
			return Object.keys(counts).map(k => actions[k] + ' ' + counts[k]).join('　')
		}
	},
	methods: {
		fieldNames(fields) { return fields.map(key => labels[key] || key).join('、') },
		changeFilter(key) { this.filter = key; this.activeId = ''; this.query = ''; this.checked = [] },
		selectShown() { this.checked = this.shown.map(row => row.key) },
		toggle(key) {
			const index = this.checked.indexOf(key)
			if (index < 0) this.checked.push(key)
			else this.checked.splice(index, 1)
		},
		batch(action) { this.$emit('apply', { action, keys: this.selected.map(row => row.key) }) },
		toggleRestore() {
			const row = this.current
			row.restore = !row.restore
			this.choose(row.restore ? 'merge' : 'wait')
		},
		choose(action) {
			const r = this.current
			if (!r.edit && action === 'merge') r.edit = clone(r.base)
			r.action = action
		},
		isText(key) { return ['meaning','explanation','phonetic'].includes(key) },
		useField(key, word) {
			if (key === 'illustrationImage') setImages(this.current.edit, clone(imagesOf(word)))
			else this.$set(this.current.edit, key, clone(word[key] || ''))
			this.$set(this.current.decisions, key, true)
		},
		appendField(key) {
			const r = this.current
			const media = this.media[key]
			this.$set(r.decisions, key, true)
			if (!media) {
				r.edit[key] = appendText(r.base[key], r.candidate[key])
			} else if (key === 'videoClips') {
				r.edit.videoClips = clone(media.result)
			} else {
				setImages(r.edit, clone(media.result))
			}
		},
		describeClip(c) {
			return (c.title || c.focus || '片段') + '　' + c.startSec + '–' + c.endSec + ' 秒　' + (c.url || c.assetId || c.fileName || '未设置地址') +
				[c.targetPart,c.note].filter(Boolean).map(s => ' · ' + s).join('')
		},
		describe(word, key) {
			const v = word[key]
			if (key === 'parts') return v.map(p => p.label + ' ' + p.title + (p.targetId ? ' → ' + p.targetId : '')).join('  +  ') || '—'
			if (key === 'videoClips') return v.map(this.describeClip).join('\n') || '—'
			if (key === 'illustrationImage') return imagesOf(word).map(image =>
				[image.title, image.alt, image.url || image.assetId].filter(Boolean).join(' · ')).join('\n') || '—'
			if (key === 'entryType') return ({ root: '词根', letter: '字母', word: '单词' })[v] || v
			if (key === 'pronunciationAudio') return v.url || v.assetId || v.fileName || '—'
			if (Array.isArray(v) && !v.length) return '—'
			if (v && typeof v === 'object') return JSON.stringify(v)
			return v || '—'
		},
		logText(record) { return record.items.map(item => item.id + ' · ' + item.action).join('　 /　 ') },
		exportRows() {
			const items = this.duplicates.map(r => ({ id:r.id, original:r.base, incoming:r.input, online:r.alternate, relatedIds:r.otherIds, changed:r.changed }))
			this.download({ batch:this.session.batch, duplicates:items },'重复对照')
		},
		download(data, name) {
			const blob = new Blob([JSON.stringify(data, (k,v) => ['localPreviewUrl','local_preview_url'].includes(k) ? undefined : v, 2)], { type:'application/json' })
			const a = document.createElement('a')
			a.href = URL.createObjectURL(blob)
			a.download = name + '-' + Date.now() + '.json'
			a.click()
			setTimeout(() => URL.revokeObjectURL(a.href),1000)
		}
	}
}
</script>

<style scoped lang="scss">
.review-shade {
	position: fixed; inset: 0; z-index: 980; background: rgba(8,31,50,.55);
	display: flex; align-items: center; justify-content: center; padding: 3vh 3vw;
	font-size: 14px; line-height: 1.5; color: #173c53;
}
.review-card {
	width: 1240px; max-width: 100%; height: 90vh; background: #fff; border-radius: 18px;
	display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 90px #06243547;
	button {
		margin: 0; border-radius: 9px; background: #eff5f9; color: #204660; font-weight: 600;
		font-size: 13px; line-height: 1.5; padding: 10px 16px; text-align: center;
		&::after { border: none; }
		&.active { background: #123e5c; color: white; }
		&.outline { background: #fff; border: 1px solid #9abacd; }
		&.primary { background: #ffad51; color: #102f45; }
		&[disabled] { opacity: .45; }
	}
}
.review-head,.filters,.line,.footer,.choices,.controls {display:flex; align-items:center; gap:10px; flex-wrap:wrap}
.review-head,.filters,.footer { padding: 16px 24px; border-bottom: 1px solid #dce8f0; }
.review-head {gap:22px}
.kicker,.small,.muted {color:#55738a; font-size:13px}
.kicker {font-size:12px; font-weight:bold; color:#217677}
.heading,.title,.row-title {font-weight:750; overflow-wrap:anywhere}
.heading {font-size:23px}
.title {font-size:20px}
.row-title {font-size:16px}
.grow {flex:1; min-width:190px}
.filters {padding-top:0}
.number {padding-left:8px}
.search,textarea {padding:9px 12px; border:1px solid #c8dbe5; border-radius:8px; font-size:14px;background:white}
.search {margin-left:auto; width:210px}
.workspace {flex:1; min-height:0; display:grid; grid-template-columns: minmax(220px,27%) 1fr}
.side,.detail,.log {min-height:0; overflow-y:auto; overscroll-behavior:contain}
.side {background:#f5f9fc; border-right:1px solid #dce8f0; padding:10px}
.row {border-radius:10px; padding:13px; cursor:pointer; border:1px solid transparent}
.row:hover {background:#e7f2fa}
.chosen,.chosen:hover {background:white; border-color:#5995b8; box-shadow:0 2px 6px #123f5710}
.line {justify-content:space-between}
.line button.check {padding:3px 9px}
.tag {background:#e2edf5; color:#355e74; border-radius:12px; padding:2px 9px; font-size:12px}
.wait,.notice,.replace {background:#fff2df;color:#935011}
.add,.merge,.ok {background:#dbf6ed;color:#096554}
.delta {color:#a75709;margin-top:4px}
.detail,.log {padding:20px 24px; overflow-wrap:anywhere}
.notice {padding:10px 14px; border-radius:8px; margin:12px 0}
.choices {margin-top:14px}
.hint {margin:10px 0 16px}
.compare,.single {display:grid; gap:12px; grid-template-columns:92px minmax(0,1fr) minmax(0,1fr);padding:12px}
.single {grid-template-columns:92px minmax(0,1fr)}
.heading-row {background:#eef5fa; color:#55738a; font-weight:600; border-radius:8px}
.field {border-bottom:1px solid #e1ebf1}
.label {font-weight:600}
.value,.online {white-space:pre-wrap; word-break:break-word}
.different {color:#955012}
.online {background:#f2f7fa; padding:9px 12px}
.edit {background:#f2faf9; border-radius:9px; margin:0 0 14px; padding:10px 12px}
.edit button {font-size:12px; padding:6px 10px; background:#dbeeea; color:#126960}
.controls {margin-bottom:8px}
textarea {width:100%; box-sizing:border-box; height:80px}
.empty {padding:34px 16px; text-align:center; color:#57768b}
.footer {border-top:1px solid #dce8f0}
.error {color:#b83128}
.record {padding:16px 0; border-bottom:1px solid #dae8ef}
.log-items {max-height:150px; overflow:auto; margin-top:12px; color:#517083; line-height:2}
@media (max-width:760px) {
	.review-head,.filters,.footer { padding:10px; gap:6px }
	.review-card button {padding:7px 9px}
	.search {width:100%}
	.workspace {display:flex;flex-direction:column}
	.side {max-height:110px;flex-shrink:0}
	.detail {padding:12px}
	.compare,.single {grid-template-columns:1fr}
}
</style>
