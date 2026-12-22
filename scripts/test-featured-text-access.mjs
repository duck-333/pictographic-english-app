import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import * as fs from 'node:fs'
import * as fsAsync from 'node:fs/promises'
import * as path from 'node:path'
import * as urls from 'node:url'
import * as schema from '../miniapp-uni/word-app1/common/content-schema.js'
import { createWordStore } from '../server/word-store.mjs'
import { createApiHandler } from '../server/index.mjs'
import { createUserSessionToken } from '../server/auth.mjs'
import { createLocalContentRateLimiter } from '../server/content-rate-limit.mjs'
import { toFeaturedTextWord, toFeaturedDetailWord, toFullWord } from '../server/word-access-policy.mjs'

// In a split checkout point WORD_APP_DIR at the compatible client's word-app1.
const client = process.env.WORD_APP_DIR
  ? urls.pathToFileURL(path.resolve(process.env.WORD_APP_DIR) + path.sep)
  : new URL('../miniapp-uni/word-app1/', import.meta.url)
console.log('Testing detail and client modules from', client.href)

const secret = 'isolated-featured-text-test-secret'
const privateUrl = 'https://fixture.invalid/full-lesson.mp4'
const imageUrl = 'https://fixture.invalid/lesson.png'
const a = {
  id: 'word-alpha', word: 'alpha', status: 'published', basicMeaning: '基础义', meaning: '完整释义',
  explanation: '完整意象第一行\n完整意象第二行', tip: '完整说明', intro: '完整介绍', pictograph: '文字意象',
  parts: [{ text: 'al', meaning: '拆解说明', targetId: 'word-beta', color: '#123456', videoUrl: privateUrl }],
  examples: [{english:'An alpha example.',chinese:'例句译文',videoUrl:privateUrl}], siblingIds:['word-beta'],
  videoTitle: '讲解标题',
  illustrationImage: {url:imageUrl,alt:'示意图说明',assetId:'private-asset'},
  videoClips: [{ clipId:'clip-a', videoUrl:privateUrl, url:privateUrl, segmentTitle:'片段标题',
    focus:'讲解重点',targetPart:'al',note:'片段说明',startSec:176,endSec:195,assetId:'private-asset',psign:'private-token' }],
  videoSegment: {videoUrl:privateUrl}, video:{url:privateUrl}, video_url:privateUrl,
  fullVideoUrl:privateUrl, fileId:'private-file', playAuth:'private-token',
  richTextHtml:`<video src="${privateUrl}"></video>`, unknownVideo:{url:privateUrl},
  access:{canAccessFull:true,charged:true,membershipActive:true,remainingQuota:999}
}
const b={...a,id:'word-beta',word:'beta',explanation:'Beta完整意象'}
const c={...a,id:'word-gamma',word:'gamma'}
const unpublished={...a,id:'word-hidden',word:'hidden',status:'unpublished'}
const records=[a,b,c,unpublished]
const free=toFeaturedTextWord(a)
assert.deepEqual(Object.keys(free).sort(),[
  'id','word','meaning','basicMeaning','phonetic','level','group','status','cardType','bookPage','image','updatedAt','access',
  'tip','explanation','intro','pictograph','videoTitle','parts','examples','siblingIds','videoClips'
].sort(),'independent text-only top-level whitelist')
assert.deepEqual(free.videoClips,[{clipId:'clip-a',segmentTitle:'片段标题',focus:'讲解重点',targetPart:'al',note:'片段说明',startSec:176,endSec:195}])
assert.equal(JSON.stringify(free).includes(privateUrl),false)
assert.equal(JSON.stringify(free).includes('private-token'),false)
assert.deepEqual(free.parts,[{text:'al',meaning:'拆解说明',targetId:'word-beta',color:'#123456'}])
assert.deepEqual(free.examples,[{english:'An alpha example.',chinese:'例句译文'}])
assert.equal(toFeaturedTextWord({illustrationImage:a.illustrationImage}).access.mediaLoginRequired,true)
assert.equal(toFeaturedTextWord({videoClips:a.videoClips}).access.mediaLoginRequired,true)
assert.ok(!toFeaturedTextWord({explanation:'仅有文字'}).access.mediaLoginRequired)
assert.equal(toFullWord(a).videoClips[0].videoUrl,privateUrl,'ordinary full projection remains unchanged')

// Execute the actual store module with its readFile import replaced in memory.
// The first read changes the available payload before any second read can occur.
const moduleUrl=new URL('../server/word-store.mjs',import.meta.url)
const storeSource=(await fsAsync.readFile(moduleUrl,'utf8'))
  .replace(/^import[\s\S]*?from\s+['"][^'"]+['"]\r?\n/gm,'')
  .replace(/export function /g,'function ').replace(/import\.meta\.url/g,'moduleUrl')
const before={words:[a,b],homepageFeatured:{mode:'manual',featuredWordIds:[a.id,b.id],manualWordId:a.id}}
const after={words:[{...a,status:'unpublished'},b],homepageFeatured:{mode:'manual',featuredWordIds:[b.id],manualWordId:b.id}}
let reads=0
const memoryFactory=new Function('dependencies',`with(dependencies){${storeSource};return createWordStore}`)({
  ...fs,...fsAsync,...path,...urls,...schema,moduleUrl:moduleUrl.href,
  readFile:async()=>JSON.stringify(++reads===1?before:after)
})
const memoryStore=memoryFactory()
const captured=await memoryStore.findWordDetailContext('ALPHA',{date:new Date('2026-10-14T08:00:00Z')})
assert.equal(reads,1,'detail context must read exactly once')
assert.equal(captured.word.id,a.id);assert.equal(captured.featuredWordId,a.id)
const later=await memoryStore.findWordDetailContext(a.id)
assert.equal(reads,2);assert.equal(later.word,null);assert.equal(later.featuredWordId,b.id)

const dataPath=new URL(`../server/local-data/featured-text-test-${process.pid}.json`,import.meta.url)
const store=createWordStore({dataPath})
let currentDate=new Date('2026-10-14T15:59:59Z'),tick=0,calls=0
const balances=new Map([['normal',2],['zero',0],['member',0]])
const ledger=new Map()
const entitlements={async consumeQuota(input){
  calls++
  assert.equal(input.protectContentRead,true)
  if(input.userId==='cooldown')return {reason:'CONTENT_READ_COOLDOWN',retryAfter:90}
  if(ledger.has(input.idempotencyKey))return {allowed:true,reason:'quota_consumed',remainingQuota:balances.get(input.userId),idempotent:true}
  if(input.userId==='member')return {allowed:true,reason:'membership_active',remainingQuota:0}
  if(!balances.get(input.userId))return {allowed:false,remainingQuota:0}
  balances.set(input.userId,balances.get(input.userId)-1);ledger.set(input.idempotencyKey,input)
  return {allowed:true,reason:'quota_consumed',remainingQuota:balances.get(input.userId)}
}}
const limiter=createLocalContentRateLimiter({now:()=>tick,limits:{
  basicIp:{capacity:200,ratePerMinute:60000},fullIp:{capacity:200,ratePerMinute:60000},account:{capacity:200,ratePerMinute:60000}
}})
const options={store,userEntitlementStore:entitlements,contentRateLimiter:limiter,jwtSecret:secret,
  now:()=>currentDate,userStore:{async findUserProfileById(id){return balances.has(id)||id==='cooldown'?{id}:null}},adminApiToken:'isolated-admin'}
const tokens=Object.fromEntries(['normal','zero','member','missing','cooldown'].map(id=>[id,createUserSessionToken(id,{jwtSecret:secret,now:()=>currentDate}).token]))
const expired=createUserSessionToken('normal',{jwtSecret:secret,now:()=>new Date('2026-10-01T00:00:00Z'),userSessionTtlMs:1000}).token
let server, signedDetail
const clipResponses = []
async function openServer(extra={}){
  const instance=http.createServer(createApiHandler({...options,...extra}))
  instance.listen(0,'127.0.0.1');await once(instance,'listening');return instance
}
async function get(route,{auth='',requestId='featured-access',instance=server}={}){
  tick+=10
  const response=await fetch(`http://127.0.0.1:${instance.address().port}${route}`,{headers:{
    ...(auth?{Authorization:auth}:{}),...(requestId===null?{}:{'X-Client-Request-Id':requestId})
  }})
  if(route.startsWith('/api/words/'))assert.match(response.headers.get('cache-control'),/no-store/)
  return {status:response.status,body:await response.json(),headers:response.headers}
}
const detail=(id=a.id,extra={})=>get(`/api/words/${encodeURIComponent(id)}`,extra)
async function config(ids,manual='',mode='manual'){
  const result=await store.saveHomepageFeaturedConfig({featuredWordIds:ids,mode,manualWordId:manual})
  assert.equal(result.ok,true,JSON.stringify(result.errors))
}
function assertNoMedia(body) {
  for(const value of [privateUrl,imageUrl,'示意图说明','private-token','private-asset','private-file']){
    assert.equal(JSON.stringify(body).includes(value),false,value)
  }
}
function assertFree(result,expected=a,loggedIn=false){
  assert.equal(result.status,200);assert.equal(result.body.word.id,expected.id)
  assert.deepEqual(result.body.access,result.body.word.access)
  assert.equal(result.body.word.explanation,expected.explanation)
  assert.equal(result.body.word.meaning,expected.meaning)
  assert.equal(result.body.word.access.canAccessFull,true)
  assert.equal(result.body.word.access.reason,'FEATURED_WORD_FREE')
  assert.equal(result.body.word.access.charged,false);assert.equal(result.body.word.access.chargeAmount,0)
  assert.equal(result.body.word.access.remainingQuota,null);assert.equal(result.body.word.access.membershipActive,false)
  assert.equal(result.body.word.access.membershipType,'none')
  assert.equal(result.body.charged,false);assert.equal(result.body.remainingQuota,null)
  const {word,access}=result.body
  assert.equal(word.parts[0].meaning,'拆解说明')
  assert.equal(word.examples[0].chinese,'例句译文')
  assert.equal(word.videoClips[0].startSec,176)
  assert.equal(word.videoClips[0].endSec,195)
  if(loggedIn){
    assert.equal(word.videoClips[0].videoUrl,privateUrl)
    assert.equal(word.illustrationImage.url,imageUrl)
    assert.equal(word.illustrationImage.alt,'示意图说明')
    assert.ok(!access.mediaLoginRequired)
    assert.doesNotMatch(JSON.stringify(word),/private-token|private-asset|private-file|unknownVideo|richTextHtml/)
  }else{
    assertNoMedia(result.body)
    assert.equal(access.mediaLoginRequired,true)
  }
}
try{
  await store.replaceWords(records);await config([a.id,b.id],a.id)
  server=await openServer()
  for(const user of ['normal','zero','member']){
    const result=await detail(a.id,{auth:`Bearer ${tokens[user]}`})
    assertFree(result,a,true)
    if(user==='zero')signedDetail=result.body
  }
  assertFree(await detail())
  assert.equal(calls,0);assert.equal(ledger.size,0);assert.equal(balances.get('normal'),2)
  const home=await get('/api/homepage/featured-word')
  assertNoMedia(home.body)
  assertFree(await detail(home.body.word.id))
  const search=await get('/api/words?q=alpha')
  assertNoMedia(search.body)
  assert.equal(search.body.words[0].access.canAccessFull,false,'search stays basic')
  assertFree(await detail(search.body.words[0].id))
  assertFree(await detail('ALPHA'))
  for(const id of [home.body.word.id,search.body.words[0].id,'ALPHA']){
    assertFree(await detail(id,{auth:`Bearer ${tokens.zero}`}),a,true)
  }
  assert.equal(calls,0);assert.equal(ledger.size,0)
  for(const id of [b.id,c.id]){
    const ordinary=await detail(id)
    assert.equal(ordinary.body.word.access.canAccessFull,false)
    assert.equal(ordinary.body.word.access.reason,'LOGIN_REQUIRED')
    const denied=await detail(id,{auth:`Bearer ${tokens.zero}`})
    assert.equal(denied.body.code,'QUOTA_INSUFFICIENT')
    assertNoMedia(denied.body)
  }
  const cooldown=await detail(b.id,{auth:`Bearer ${tokens.cooldown}`})
  assert.equal(cooldown.status,429);assert.equal(cooldown.body.code,'CONTENT_READ_COOLDOWN')
  assert.equal(cooldown.headers.get('retry-after'),'90');assertNoMedia(cooldown.body)
  const ordinaryMember=await detail(b.id,{auth:`Bearer ${tokens.member}`})
  assert.equal(ordinaryMember.body.word.videoClips[0].videoUrl,privateUrl)
  assert.equal(ordinaryMember.body.charged,false)
  assert.equal(ordinaryMember.body.membershipActive,true);assert.equal(ledger.size,0)
  assert.equal((await detail(unpublished.id)).status,404)
  const callsBeforeErrors=calls
  for(const auth of ['Bearer invalid',`Bearer ${expired}`,'Basic bogus',`Bearer ${tokens.missing}`]){
    const rejected=await detail(a.id,{auth})
    assert.ok([401,403].includes(rejected.status));assert.equal(rejected.body.word,undefined)
  }
  assert.equal((await detail(a.id,{requestId:null})).body.code,'CLIENT_REQUEST_ID_REQUIRED')
  assert.equal((await detail(a.id,{requestId:'!!!'})).body.code,'CLIENT_REQUEST_ID_INVALID')
  assert.equal((await detail(a.id,{auth:`Bearer ${tokens.normal}`,requestId:null})).status,400)
  assert.equal((await detail(a.id,{auth:`Bearer ${tokens.member}`,requestId:'!!!'})).body.code,'CLIENT_REQUEST_ID_INVALID')
  assert.equal(calls,callsBeforeErrors);assert.equal(ledger.size,0)

  // A free request leaves no ledger entry; after rotation the SAME id must pay.
  const ordinaryCalls=calls
  assertFree(await detail(a.id,{auth:`Bearer ${tokens.normal}`,requestId:'same-visit'}),a,true)
  assert.equal(calls,ordinaryCalls)
  await config([a.id,b.id],b.id)
  assertFree(await detail(b.id),b)
  assertFree(await detail(b.id,{auth:`Bearer ${tokens.zero}`}),b,true)
  const former=await detail(a.id,{auth:`Bearer ${tokens.zero}`,requestId:'featured-access'})
  assert.equal(former.body.code,'QUOTA_INSUFFICIENT');assertNoMedia(former.body)
  const paid=await detail(a.id,{auth:`Bearer ${tokens.normal}`,requestId:'same-visit'})
  assert.equal(paid.body.charged,true);assert.equal(balances.get('normal'),1);assert.equal(ledger.size,1)
  assert.equal(paid.body.word.videoClips[0].videoUrl,privateUrl)
  const replay=await detail(a.id,{auth:`Bearer ${tokens.normal}`,requestId:'same-visit'})
  assert.equal(replay.body.access.canAccessFull,true);assert.equal(ledger.size,1);assert.equal(balances.get('normal'),1)
  await config([a.id,b.id],a.id)
  const callsBeforeFree=calls
  assertFree(await detail(a.id,{auth:`Bearer ${tokens.normal}`,requestId:'same-visit'}),a,true)
  assert.equal(calls,callsBeforeFree,'current free branch precedes even paid ledger replay')
  await config([b.id],b.id)
  assert.equal((await detail(a.id)).body.access.canAccessFull,false,'removed word is ordinary')

  assert.equal((await store.saveHomepageFeaturedConfig({featuredWordIds:[a.id],mode:'manual',manualWordId:c.id})).ok,false)
  assert.equal((await store.saveHomepageFeaturedConfig({featuredWordIds:[a.id,unpublished.id],mode:'dailyRotation'})).ok,false)
  // Historical invalid manual selection falls back to published pool rotation.
  await fsAsync.writeFile(dataPath,JSON.stringify({words:records,homepageFeatured:{featuredWordIds:[b.id],mode:'manual',manualWordId:c.id}}))
  assert.equal((await store.resolveHomepageFeaturedWord()).source,'dailyRotation')
  assertFree(await detail(b.id),b);assert.equal((await detail(c.id)).body.access.canAccessFull,false)
  await fsAsync.writeFile(dataPath,JSON.stringify({words:records,homepageFeatured:{featuredWordIds:[],mode:'manual',manualWordId:c.id}}))
  assert.equal((await store.resolveHomepageFeaturedWord()).word,null)
  assert.equal((await detail(c.id)).body.access.canAccessFull,false)

  await config([a.id,b.id],'','dailyRotation')
  const dayOne=(await store.resolveHomepageFeaturedWord({date:currentDate})).word
  assertFree(await detail(dayOne.id),dayOne)
  currentDate=new Date('2026-10-14T16:00:00Z')
  const dayTwo=(await store.resolveHomepageFeaturedWord({date:currentDate})).word
  assert.notEqual(dayOne.id,dayTwo.id)
  assertFree(await detail(dayTwo.id),dayTwo)
  assert.equal((await detail(dayOne.id)).body.access.canAccessFull,false)
  await config([a.id,b.id],a.id)
  await store.replaceWords([{...a,status:'unpublished'},b,c,unpublished])
  assert.equal((await detail(a.id)).status,404);assertFree(await detail(b.id),b)
  assert.equal((await detail(a.id,{auth:`Bearer ${tokens.member}`})).status,404)
  assertFree(await detail(b.id,{auth:`Bearer ${tokens.zero}`}),b,true)
  const newWord={...a,id:'word-delta',word:'delta',explanation:'Delta完整意象'}
  await store.replaceWords([...records,newWord]);await config([a.id,b.id,newWord.id],'','dailyRotation')
  const chosen=new Set()
  for(let i=0;i<3;i++){
    currentDate=new Date(Date.UTC(2026,9,15+i,8))
    const selected=(await store.resolveHomepageFeaturedWord({date:currentDate})).word
    chosen.add(selected.id);assertFree(await detail(selected.id),selected)
  }
  assert.ok(chosen.has(newWord.id),'new published member participates in rotation')
  await config([a.id,b.id,newWord.id],newWord.id)
  assertFree(await detail(newWord.id),newWord)

  // Distinct IP/account admission tests do not need real quota/database stores.
  for(const [group,auth] of [['fullIp',''],['fullIp',`Bearer ${tokens.member}`],['account',`Bearer ${tokens.normal}`]]){
    const limitedServer=await openServer({contentRateLimiter:createLocalContentRateLimiter({limits:{[group]:{capacity:1,ratePerMinute:1}}})})
    try{
      assertFree(await detail(newWord.id,{auth,instance:limitedServer}),newWord,Boolean(auth))
      const blocked=await detail(newWord.id,{auth,instance:limitedServer})
      assert.equal(blocked.status,429);assert.ok(Number(blocked.headers.get('retry-after'))>0)
      assertNoMedia(blocked.body)
    }finally{await new Promise(resolve=>limitedServer.close(resolve))}
  }
  const noLimiter=await openServer({contentRateLimiter:null})
  try{
    assert.equal((await detail(newWord.id,{instance:noLimiter})).status,503)
    assert.equal((await detail(newWord.id,{auth:`Bearer ${tokens.normal}`,instance:noLimiter})).status,503)
    assert.equal((await detail(a.id,{instance:noLimiter})).body.access.canAccessFull,false)
  }finally{await new Promise(resolve=>noLimiter.close(resolve))}
  const finalCalls=calls,finalLedger=ledger.size
  // Load a historical record directly: reading it normalizes twice. Invalid
  // start times must never turn into a legitimate start at zero.
  const historical={id:'Athens',word:'Athens',status:'published',meaning:'雅典',
    videoSegment:{title:'Athens讲解',targetPart:'Athens',startSec:0,endSec:0},videoClips:[]}
  const invalidTimes=['broken','   ',true,[],{},-3].map(startSec=>({videoUrl:privateUrl,startSec,endSec:8}))
  const fromZero={videoUrl:privateUrl,clipId:'from-zero',endSec:12}
  for(const [clips,image,count] of [[[],false,0],[invalidTimes,true,0],[[...invalidTimes,fromZero],false,1]]){
    const raw={...historical,videoClips:clips,illustrationImage:image?a.illustrationImage:{}}
    await fsAsync.writeFile(dataPath,JSON.stringify({words:[raw],homepageFeatured:{
      mode:'manual',featuredWordIds:[raw.id],manualWordId:raw.id}}))
    const anonymous=await detail(raw.id)
    assertNoMedia(anonymous.body)
    assert.equal(anonymous.body.word.videoClips.length,count)
    assert.equal(Boolean(anonymous.body.access.mediaLoginRequired),image||count>0)
    assert.equal(Boolean(anonymous.body.access.hasIllustrationImage),image)
    const signed=await detail(raw.id,{auth:`Bearer ${tokens.zero}`})
    assert.equal(signed.body.charged,false)
    assert.equal(signed.body.word.videoClips.length,count)
    if(count)assert.equal(signed.body.word.videoClips[0].startSec,0)
    assert.deepEqual(JSON.parse(await fsAsync.readFile(dataPath,'utf8')).words[0],raw)
  }
  assert.equal(calls,finalCalls)
  // Capture actual ordinary and featured API projections for the client below.
  for(const [fields,expected] of [
    [{startSec:0,endSec:10},[0,10]], [{startSec:0,endSec:0},null], [{},[5,10]],
    [{startSec:'broken'},null], [{endSec:'broken'},null], [{startSec:'0.5',endSec:'2.5'},[0.5,2.5]]
  ]){
    const clip={videoUrl:privateUrl,start_sec:5,end_sec:10,...fields}
    const record={...historical,videoClips:[clip]}
    await store.replaceWords([record,b])
    await config([b.id],b.id)
    const ordinary=await detail(record.id,{auth:`Bearer ${tokens.member}`})
    await config([record.id],record.id)
    const featured=await detail(record.id,{auth:`Bearer ${tokens.member}`})
    assert.equal(ordinary.status,200)
    assert.equal(featured.body.access.reason,'FEATURED_WORD_FREE')
    assert.equal(Boolean((await detail(record.id)).body.access.mediaLoginRequired),!!expected)
    clipResponses.push({record,expected,ordinary:ordinary.body,featured:featured.body})
  }
  const afterClipCalls=calls
  await fsAsync.writeFile(dataPath,'{invalid json')
  assert.equal((await detail(newWord.id)).status,500,'read failure never grants cached free access')
  assert.equal(calls,afterClipCalls);assert.equal(ledger.size,finalLedger)
}finally{
  if(server)await new Promise(resolve=>server.close(resolve))
  await fsAsync.unlink(dataPath).catch(error=>{if(error.code!=='ENOENT')throw error})
}

// Execute actual admin computation/validation, without connecting an admin API.
const adminSource=await fsAsync.readFile(new URL('../admin-portal/pictographic-admin/pages/index/index.vue',import.meta.url),'utf8')
const adminScript=adminSource.split('<script>')[1].split('</script>')[0]
  .replace(/^import[\s\S]*?from\s+['"][^'"]+['"]\r?\n/gm,'').replace('export default','return')
let saved=0,modal=0
const admin=new Function('dependencies',`with(dependencies){${adminScript}}`)({
  uni:{showModal(){modal++}},saveAdminHomepageFeatured:async()=>{saved++;return {config:{},currentWord:null}}
})
const page={adminUnlocked:true,homepageFeatured:{publishedWords:records,featuredWordIds:[a.id,b.id],mode:'manual',manualWordId:c.id,saving:false}}
assert.deepEqual(admin.computed.homepageManualOptions.call(page).slice(1).map(word=>word.id),[a.id,b.id])
admin.methods.refreshHomepageFeaturedPreview.call(page)
assert.ok([a.id,b.id].includes(page.homepageFeatured.currentWord.id));assert.equal(page.homepageFeatured.source,'dailyRotation')
await admin.methods.saveHomepageFeaturedConfig.call(page)
assert.equal(modal,1);assert.equal(saved,0,'out-of-pool manual selection rejected before admin API')

// Real client projection/normalization must retain anonymous text only in the
// returned detail, never promote the shared cache or turn metadata into media.
const storage=new Map(),requests=[]
globalThis.uni={getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>storage.set(key,value),removeStorageSync:key=>storage.delete(key),request:options=>{requests.push(options)}}
try{
  const auth=await import(new URL('common/auth-store.js',client))
  auth.clearAuthSession()
  const repository=await import(new URL('common/word-repository.js',client))
  const pending=repository.fetchWordById(a.id,{accessContent:true,clientRequestId:'anonymous-text'})
  assert.equal(requests.at(-1).header.Authorization,undefined)
  requests.at(-1).success({statusCode:200,data:{ok:true,word:free,access:free.access}})
  const received=await pending
  assert.equal(received.explanation,a.explanation);assert.equal(received.access.canAccessFull,true)
  assert.equal(JSON.stringify(received).includes(privateUrl),false)
  const cached=repository.getCachedPublishedRemoteWordById(a.id)
  assert.equal(cached.access.canAccessFull,false)
  for(const key of ['parts','explanation','videoClips'])assert.equal(Object.hasOwn(cached,key),false)
  assert.equal([...storage.values()].some(value=>JSON.stringify(value).includes(a.explanation)),false)
  const detailSource=await fsAsync.readFile(new URL('pages/word-detail/index.vue',client),'utf8')
  const detailScript=detailSource.split('<script>')[1].split('</script>')[0]
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"]\r?\n/gm,'').replace('export default','return')
  const publicWords=await import(new URL('common/public-word.js',client))
  const detailPage=new Function('dependencies',`with(dependencies){${detailScript}}`)({
    ...repository,...auth,...publicWords,BottomNav:{}
  })
  const view=detailPage.data()
  for(const [name,method] of Object.entries(detailPage.methods))view[name]=method.bind(view)
  for(const [name,get] of Object.entries(detailPage.computed))Object.defineProperty(view,name,{get:get.bind(view)})
  view.recordRecentWordView=()=>{}
  view.refreshFavoriteState=()=>{}
  const load=view.loadWord
  view.loadWord=options=>{view.pending=load(options);return view.pending}
  const login=id=>auth.saveAuthSession({user:{id},token:tokens[id],expiresAt:new Date(Date.now()+60000).toISOString()})
  const reply=(request,data=signedDetail)=>request.success({statusCode:200,data})
  const assertLocked=()=>{
    assert.equal(view.hasIllustrationImage,false)
    assert.equal(view.hasPlayableVideo,false)
    assert.equal(view.hasPlayableFullVideo,false)
    assert.equal(view.currentVideoUrl,'')
    assertNoMedia(view.word)
  }
  try{
    detailPage.onLoad.call(view,{id:a.id})
    reply(requests.at(-1),{ok:true,word:received,access:received.access})
    await view.pending
    assert.equal(view.canAccessFullContent,true)
    assert.equal(view.fullImageryText,a.explanation)
    assert.equal(view.showFeaturedMediaLogin,true)
    const both='当前未登录，登录后可查看示意图并播放视频片段'
    assert.equal(view.featuredMediaLoginText,both)
    assert.equal(view.showAccessLock,false)
    assert.equal(view.hasVideoData,false)
    assertLocked()
    let target
    uni.reLaunch=options=>{target=options.url}
    view.goMine()
    assert.equal(target,'/pages/mine/index')

    const imageOnly=toFeaturedTextWord({id:a.id,word:a.word,status:'published',illustrationImage:a.illustrationImage})
    const imageLoad=view.loadWord({id:a.id})
    reply(requests.at(-1),{ok:true,word:imageOnly,access:imageOnly.access})
    await imageLoad
    assert.equal(view.showFeaturedMediaLogin,true)
    assert.equal(view.featuredMediaLoginText,'当前未登录，示意图登录后可查看')
    assertLocked()

    const loadResponse=async word=>{
      const load=view.loadWord({id:word.id})
      reply(requests.at(-1),{ok:true,word,access:word.access})
      await load
    }
    const text={id:'arterial',word:'arterial',meaning:'动脉的',status:'published',bookPage:63}
    const ghost={clipId:'clip-1',title:'arterial讲解',targetPart:'arterial',startSec:0,endSec:0}
    const valid={clipId:'one',title:'首段',videoUrl:privateUrl,endSec:8}
    const other={clipId:'two',title:'次段',videoUrl:'https://fixture.invalid/second.mp4',startSec:40,endSec:52}
    for(const videoUrl of [privateUrl,'cloud://lessons/clip.mp4','https://localhost/movie','https://user@127.0.0.1/file',
      'http://127.0.0.1:3349/test.mp4','https://[::1]/file','blob:preview','mock-cloud://preview','https://example.com/file']){
      const response=toFeaturedTextWord({videoClips:[{...valid,videoUrl}]})
      assert.equal(Boolean(response.access.mediaLoginRequired),repository.isPlayableMediaUrl(videoUrl),videoUrl)
    }
    const invalid=[ghost,{...valid,videoUrl:null},{...valid,videoUrl:''},{...valid,videoUrl:'  '},
      {assetId:'private-asset',storagePath:'private-file',endSec:4},{videoUrl:privateUrl},
      {...valid,startSec:-1},{...valid,startSec:8},{...valid,startSec:10},{...valid,endSec:Infinity},
      {...valid,videoUrl:'http://fixture.invalid/file'},{...valid,videoUrl:'https://example.com/file'}]
    for(const fields of [{},{videoSegment:ghost,videoClips:[]},{video:{...ghost,focus:'词根',note:'说明'}},
      ...invalid.map(clip=>({videoClips:[clip]}))]){
      const raw=schema.normalizeWordRecord({...text,...fields})
      for(const word of [toFullWord(raw),toFeaturedDetailWord(raw,{includeMedia:true}),toFeaturedTextWord(raw)]){
        await loadResponse(word)
        assert.equal(view.word.bookPage,63)
        assert.equal(view.featuredMediaLoginText,'')
        assert.equal(view.hasVideoData,false)
        assert.equal(view.getVideoContext(),null)
        assert.equal(view.learningTabs.some(tab=>tab.targetId==='section-video'),false)
        view.openVideoSection() // must not call uni.pageScrollTo
      }
    }
    for(const image of [false,true])for(const video of [false,true]){
      const raw=schema.normalizeWordRecord({...text,illustrationImage:image?a.illustrationImage:{},
        videoClips:video?[ghost,valid,...invalid,other]:[ghost],videoSegment:ghost})
      const anonymous=toFeaturedTextWord(raw)
      assertNoMedia(anonymous)
      assert.ok(!JSON.stringify(anonymous).includes(other.videoUrl))
      assert.equal(anonymous.videoClips.length,video?2:0)
      assert.equal(Boolean(anonymous.access.mediaLoginRequired),image||video)
      await loadResponse(anonymous)
      assertLocked()
      assert.equal(view.featuredMediaLoginText,image?(video?both:'当前未登录，示意图登录后可查看')
        :(video?'当前未登录，视频片段登录后可播放':''))
      for(const word of [toFullWord(raw),toFeaturedDetailWord(raw,{includeMedia:true})]){
        await loadResponse(word)
        assert.equal(view.hasIllustrationImage,image)
        assert.equal(view.hasVideoData,video)
        if(!video)continue
        assert.deepEqual(view.displayVideoClips.map(c=>[c.clipId,c.displayTitle,c.index]),[['one','首段',0],['two','次段',1]])
        assert.equal(view.learningTabs.find(t=>t.targetId==='section-video').hint,'2段')
        assert.equal(view.activeVideoStart,0)
        assert.equal(view.currentVideoUrl,privateUrl)
        view.$nextTick=()=>{}
        view.selectVideoClip({currentTarget:{dataset:{index:1}}})
        assert.equal(view.activeVideoStart,40)
        assert.equal(view.currentVideoUrl,other.videoUrl)
        view.videoPlaybackMode='full'
        assert.equal(view.currentVideoInitialTime,0)
        assert.equal(view.currentVideoUrl,other.videoUrl)
        uni.showToast=()=>{}
        view.handleVideoError()
        assert.equal(view.hasVideoData,true)
      }
    }
    const legacy={...imageOnly,videoClips:[ghost],access:{...imageOnly.access}}
    delete legacy.access.hasIllustrationImage
    await loadResponse(legacy)
    assert.ok(view.showFeaturedMediaLogin)
    assert.doesNotMatch(view.featuredMediaLoginText,/视频|示意图/)
    assertLocked()
    await loadResponse(toFullWord({...text,videoSegment:valid}))
    assert.equal(view.hasPlayableVideo,true)

    const clientSchema=await import(new URL('common/content-schema.js',client))
    login('member')
    for(const {record,expected,ordinary,featured} of clipResponses){
      for(const data of [ordinary,featured]){
        const loading=view.loadWord({id:record.id})
        reply(requests.at(-1),data)
        await loading
        assert.equal(view.hasVideoData,!!expected,JSON.stringify(record.videoClips))
        if(expected)assert.deepEqual([view.activeVideoStart,view.activeVideoEnd],expected)
      }
      const twice=normalize=>normalize(JSON.parse(JSON.stringify(normalize(record)))).videoClips[0]
      const range=clip=>[clip.startSec,clip.endSec]
      assert.deepEqual(range(twice(clientSchema.normalizeWordRecord)),range(twice(schema.normalizeWordRecord)))
    }
    console.log('P2-04: six time cases passed through HTTP, repository and detail for ordinary and featured words')
    login('zero')
    const loaded=view.loadWord({id:a.id})
    assert.equal(requests.at(-1).header.Authorization,`Bearer ${tokens.zero}`)
    reply(requests.at(-1))
    await loaded
    assert.equal(view.showFeaturedMediaLogin,false)
    assert.equal(view.hasIllustrationImage,true)
    assert.equal(view.hasPlayableVideo,true)
    assert.equal(view.hasPlayableFullVideo,true)
    assert.equal(view.currentVideoUrl,privateUrl)
    assert.equal(view.currentVideoInitialTime,176)
    assert.equal(view.effectiveVideoEnd,195)
    assertNoMedia(repository.getCachedPublishedRemoteWordById(a.id))
    assertNoMedia([...storage.values()])
    auth.clearAuthSession()
    assertLocked()

    const afterLogout=view.loadWord({id:a.id})
    reply(requests.at(-1),{ok:true,word:received,access:received.access})
    await afterLogout
    assert.equal(view.showFeaturedMediaLogin,true)
    assert.equal(view.featuredMediaLoginText,both)
    assert.equal(view.hasVideoData,false)
    assertLocked()

    for(const invalidate of [()=>auth.clearAuthSession(),()=>login('member')]){
      login('zero')
      const late=view.loadWord({id:a.id})
      const request=requests.at(-1)
      invalidate()
      reply(request)
      await late
      assert.equal(view.word,null)
      assertLocked()
      assert.equal(repository.getCachedPublishedRemoteWordById(a.id),null)
    }
    const memberLoad=view.loadWord({id:a.id})
    reply(requests.at(-1))
    await memberLoad
    assert.equal(view.hasPlayableVideo,true)
    login('normal')
    assertLocked()
  }finally{
    detailPage.onUnload.call(view)
    auth.clearAuthSession()
  }
}finally{delete globalThis.uni}

console.log('Featured media passed: anonymous text and login, signed image/clip/full video, zero consumption, rotation/unpublish, auth/limits, ordinary quota/replay/cooldown, cache isolation, logout/switch/late replies (local JSON + memory, no production/DB/VOD).')
