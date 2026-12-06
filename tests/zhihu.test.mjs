import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

const projectRoot=new URL('../',import.meta.url).href
registerHooks({resolve(specifier, context, next) {
  if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier) && !context.parentURL?.includes('/node_modules/') && context.parentURL?.startsWith(projectRoot)) {
    return next(specifier + '.ts', context)
  }
  return next(specifier, context)
}})

process.env.SOURCE_RECEIPT_SECRET='test-receipt-secret'
const {investigate} = await import('../lib/zhihu.ts')

test('search history retains uncollected results and distinguishes empty and failed searches', async () => {
  const {recordSearch,searchStamp}=await import('../lib/search-history.ts')
  const card={id:'old',title:'旧结果',type:'观点',summary:'摘录',source:'demo',relevance:'背景'}
  const query={origin:'investigation',topic:'原题',issue:'争点',goal:'待证问题',place:'archive',depth:'guided',query:'关键词'}
  let history=recordSearch(undefined,query,[card],searchStamp())
  history=recordSearch(history,query,[],searchStamp())
  history=recordSearch(history,query,[],searchStamp(),'服务失败')
  assert.deepEqual(history.records.map(record=>record.status),['success','empty','error'])
  assert.equal(history.cards[history.records[0].cardKeys[0]].title,'旧结果')
})

test('topic intake uses Zhihu before the model and keeps personal details in the analysis', async t=>{
  const {POST}=await import('../app/api/intake/route.ts')
  const settings={ZHIHU_ACCESS_SECRET:'mock',LLM_API_KEY:'mock',LLM_MODEL:'mock',LLM_BASE_URL:'https://model.invalid/v1'}
  for(const [key,value] of Object.entries(settings)){
    const previous=process.env[key]
    process.env[key]=value
    t.after(()=>{if(previous===undefined) delete process.env[key];else process.env[key]=previous})
  }
  const calls=[]
  const title='迟到的筹码'
  const directionExamples=[
    {input:undefined,expected:[]},
    {input:'岗位职责',expected:[]},
    {input:[' 岗位职责 ',null,'   ','太'.repeat(101),'试用期','加薪幅度','岗位职责','团队反馈'],expected:['岗位职责','试用期','加薪幅度']}
  ]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push(String(url))
    if(calls.length===1) return Response.json({Code:0,Data:{Items:[]}})
    if(calls.length>2&&calls.length%2===1) return Response.json({Code:0,Data:{Items:[{
      Title:'跳槽经验',ContentType:'Answer',ContentID:'intake-1',ContentText:'换工作前应该核对岗位职责。',
      Url:'https://www.zhihu.com/question/1/answer/intake-1'
    }]}})
    if(calls.length>=4) return Response.json({choices:[{message:{content:JSON.stringify({
      status:'ready',question:'接受加薪留任，还是换一份工作？',background:'比较两种机会。',summary:'',inference:'',
      title,
      directions:directionExamples[(calls.length-4)/2].input,positions:[
        {label:'留下',summary:'继续积累。',conditions:'职责有提升。',sources:[1]},
        {label:'离开',summary:'寻找新机会。',conditions:'确认岗位职责。',sources:[]}
      ],issues:[{title:'机会成本',pro:'留下有连续性。职责会变吗？',con:'离开可能打开机会。新职责是什么？'}]
    })}}]})
    assert.match(options.body,/九十分钟/)
    return Response.json({choices:[{message:{content:JSON.stringify({status:'needs_clarification',reason:'比较范围太宽。',next:'每周计划到岗几天？'})}}]})
  })
  const response=await POST(new Request('http://localhost/api/intake',{method:'POST',body:JSON.stringify({topic:'混合办公是否更合适？',personal:'单程九十分钟'})}))
  assert.equal(response.status,200)
  assert.equal((await response.json()).status,'needs_clarification')
  assert.match(calls[0],/developer\.zhihu\.com/)
  assert.doesNotMatch(decodeURI(calls[0]),/九十分钟/)
  const original='公司加薪挽留，我还要跳槽吗？'
  for(const {expected} of directionExamples){
    const ready=await POST(new Request('http://localhost/api/intake',{method:'POST',body:JSON.stringify({topic:original})}))
    assert.equal(ready.status,200)
    const named=await ready.json()
    assert.equal(named.definition.title,title)
    assert.equal(named.discussion.topic,original)
    assert.equal(named.naming,undefined)
    assert.deepEqual(named.discussion.directions,expected)
  }
})

test('知乎搜索摘要保留来源、初判、读取范围和更新时间', async () => {
  const previousSecret = process.env.ZHIHU_ACCESS_SECRET
  const previousModelKey = process.env.LLM_API_KEY
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  delete process.env.LLM_API_KEY
  globalThis.fetch = async url => {
    assert.equal(new URL(url).searchParams.get('Query'), '本科毕业 直接工作 系统分析能力 毕业后职业发展 跟踪调查 项目实践 样本')
    return Response.json({Code:0, Data:{Items:[{
    Title:'读研与就业经历', ContentType:'Answer', ContentID:'123',
    ContentText:'我毕业后入职，后来比较过读研和工作的机会成本。',
    Url:'https://www.zhihu.com/question/1/answer/123', AuthorName:'测试作者', EditTime:1735689600,
    }]}})
  }
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'archive',depth:'guided',keywords:''})
    assert.equal(result.mode, 'zhihu')
    assert.equal(result.cards.length, 1)
    const card = result.cards[0]
    assert.equal(card.sourceType, '回答')
    assert.equal(card.materialType, '个人经验')
    assert.equal(card.readScope, '仅搜索摘要')
    assert.equal(card.updatedAt, '2025-01-01')
    assert.equal(card.argumentRole, '待判断')
    assert.equal(card.summary, '我毕业后入职，后来比较过读研和工作的机会成本。')
    assert.equal(card.courtUse, '补充了读研与就业的费用或收入比较背景。')
    assert.equal(card.limitation, '这是作者的个人经历，不能直接推及所有人或岗位。')
    assert.equal(card.relevance, card.courtUse)
    assert.equal(card.excerpt, card.summary)
  } finally {
    globalThis.fetch = previousFetch
    if (previousSecret === undefined) delete process.env.ZHIHU_ACCESS_SECRET
    else process.env.ZHIHU_ACCESS_SECRET = previousSecret
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('长搜索摘录保留全文线索，材料要点不超过80字，普通材料不编造使用限制', async () => {
  const previousSecret = process.env.ZHIHU_ACCESS_SECRET
  const previousModelKey = process.env.LLM_API_KEY
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  delete process.env.LLM_API_KEY
  const excerpt = '如果岗位有定期复盘，员工可以在项目中练习分析业务数据。缺少反馈时，同样的岗位不一定带来这种训练。' + '后续需要核对具体任务和反馈方式。'.repeat(5)
  const lateCondition = '作者先叙述岗位背景与一般培养安排，说明不同团队会有不同的工作节奏和项目分工，也介绍了实习与正式岗位的区别，以及需要比较培训资源与反馈频率，还讨论了入职培训、项目责任、同事协作和具体任务的差异。' + '如果岗位有定期复盘，员工才有机会反复练习分析数据。'
  globalThis.fetch = async () => Response.json({Code:0,Data:{Items:[{
    Title:'岗位训练条件',ContentType:'Article',ContentID:'long-1',ContentText:excerpt,
    Url:'https://www.zhihu.com/p/long-1',AuthorName:'测试作者',
  },{
    Title:'训练前提',ContentType:'Article',ContentID:'long-2',ContentText:lateCondition,
    Url:'https://www.zhihu.com/p/long-2',AuthorName:'另一位作者',
  }]}})
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'witness',depth:'deep',keywords:'岗位训练'},undefined)
    const card = result.cards[0]
    assert.ok(card.summary.length <= 80)
    assert.match(card.summary, /如果岗位有定期复盘/)
    assert.match(card.summary, /缺少反馈时/)
    assert.equal(card.excerpt, excerpt)
    assert.equal(card.limitation, null)
    assert.match(card.courtUse, /限定当前论点中“直接工作难培养系统分析能力”/)
    assert.ok(result.cards[1].summary.length <= 80)
    assert.match(result.cards[1].summary, /如果岗位有定期复盘/)
  } finally {
    globalThis.fetch = previousFetch
    if (previousSecret === undefined) delete process.env.ZHIHU_ACCESS_SECRET
    else process.env.ZHIHU_ACCESS_SECRET = previousSecret
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('模型按证据卡提示词整理用途和限制，作者链接与读取范围仍取知乎结果', async () => {
  const prior = Object.fromEntries(['ZHIHU_ACCESS_SECRET','LLM_API_KEY','LLM_MODEL','LLM_BASE_URL'].map(key => [key,process.env[key]]))
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  process.env.LLM_API_KEY = 'mock-model-key'
  process.env.LLM_MODEL = 'mock-model'
  process.env.LLM_BASE_URL = 'https://model.invalid/v1'
  globalThis.fetch = async (url, options) => {
    if (new URL(url).hostname === 'developer.zhihu.com') return Response.json({Code:0,Data:{Items:[{
      Title:'项目中的分析训练',ContentType:'Answer',ContentID:'model-1',
      ContentText:'如果岗位有导师反馈，我在项目中逐步学会分析数据。',
      Url:'https://www.zhihu.com/question/2/answer/model-1',AuthorName:'原作者',
    }]}})
    const body = JSON.parse(options.body)
    assert.match(body.messages[0].content, /summary.*80字/)
    assert.match(body.messages[0].content, /courtUse/)
    assert.match(body.messages[0].content, /limitation/)
    assert.match(body.messages[0].content, /否则必须返回 null/)
    assert.equal(JSON.parse(body.messages[1].content).cards[0].title, '项目中的分析训练')
    return Response.json({choices:[{message:{content:JSON.stringify({cards:[{
      id:'zhihu-Answer-model-1',summary:'作者称有导师反馈时，自己在工作项目中逐步学会分析数据。',
      courtUse:'可限定当前论点中“直接工作难培养分析能力”的判断：有反馈的岗位可能提供训练。',
      limitation:'这只是作者的个人经历，不能推及所有岗位。',
    }]})}}]})
  }
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'witness',depth:'deep',keywords:'岗位训练'})
    const card = result.cards[0]
    assert.match(card.courtUse, /限定当前论点/)
    assert.match(card.summary, /有导师反馈时/)
    assert.match(card.limitation, /个人经历/)
    assert.equal(card.author, '原作者')
    assert.equal(card.readScope, '仅搜索摘要')
    assert.equal(card.url, 'https://www.zhihu.com/question/2/answer/model-1')
  } finally {
    globalThis.fetch = previousFetch
    for (const [key,value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('自动生成检索词失败后，仍用当前论点和地点查找材料', async t => {
  for (const [key, value] of Object.entries({LLM_API_KEY:'mock',LLM_MODEL:'mock',LLM_BASE_URL:'https://model.invalid/v1'})) {
    const previous=process.env[key]
    process.env[key]=value
    t.after(()=>{if(previous===undefined) delete process.env[key];else process.env[key]=previous})
  }
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429}))
  const calls=[]
  const provider={async search(query,place){calls.push({query,place});return []}}
  const input={topic:'读研与就业',argument:'工作三年能积累项目经历',context:'',place:'witness',depth:'guided',keywords:''}
  const result=await investigate(input,provider)
  assert.equal(mock.mock.callCount(),1)
  assert.deepEqual(calls,[{query:'工作三年能积累项目经历 初入职场 参与项目 亲身经历',place:'witness'}])
  assert.equal(result.query,calls[0].query)
})

test('四个地点结合争点和调查目标生成不同检索词，深度调查保留手填词', async () => {
  const previousModelKey = process.env.LLM_API_KEY
  delete process.env.LLM_API_KEY
  const argument = '本科毕业后直接工作，很难培养系统的分析能力'
  const topic = '读研与就业'
  const goal = '核对工作岗位是否也能培养分析能力'
  const actual = []
  const provider = {async search(query) {actual.push(query); return []}}
  const places = ['archive','witness','counterexample','forum']
  const strategies = ['毕业后职业发展 跟踪调查 项目实践 样本','初入职场 参与项目 亲身经历','重复性工作 成长受限 反例','职业发展 教育选择 观点']
  try {
    for (const [index, place] of places.entries()) {
      const defaultResult = await investigate({topic,argument,context:'',place,depth:'guided',keywords:''}, provider)
      assert.equal(defaultResult.query, `本科毕业 直接工作 系统分析能力 ${strategies[index]}`)
      const result = await investigate({topic,argument,context:'',place,depth:'guided',keywords:goal}, provider)
      assert.equal(result.query, `本科毕业 直接工作 系统分析能力 ${goal} ${strategies[index]}`)
    }
    assert.equal(new Set(actual.filter((_, index) => index % 2 === 0)).size, 4)
    assert.equal(new Set(actual.filter((_, index) => index % 2 === 1)).size, 4)
    for (const place of places) {
      const result = await investigate({topic,argument,context:'',place,depth:'deep',keywords:'岗位 项目分析'}, provider)
      assert.equal(result.query, '岗位 项目分析')
    }
    const quick = await investigate({topic,argument,context:'',place:'forum',depth:'quick',keywords:''}, provider)
    assert.equal(quick.place, 'archive')
    assert.equal(quick.query, '本科毕业 直接工作 系统分析能力 毕业后职业发展 跟踪调查 项目实践 样本')
  } finally {
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('真实证物回执贯穿附证和结案，来源或摘录被改后不能作为真实材料', async t => {
  const {signSource}=await import('../lib/source-receipt.ts')
  const {begin,opponentTargets,applyMove,closeCase}=await import('../lib/game.ts')
  const {POST:debate}=await import('../app/api/debate/route.ts')
  const {POST:verdict}=await import('../app/api/verdict/route.ts')
  for(const key of ['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']) {
    const value=process.env[key]
    delete process.env[key]
    t.after(()=>{if(value!==undefined)process.env[key]=value})
  }
  const card=signSource({id:'zhihu-Answer-123',source:'zhihu',title:'原题',url:'https://www.zhihu.com/question/1/answer/123',
    author:'作者',type:'回答',summary:'短要点。',excerpt:'真实搜索摘录。',readScope:'仅搜索摘要',relevance:'用途'},process.env.SOURCE_RECEIPT_SECRET)
  const game={...begin('正方',''),cards:[card]}
  const target=opponentTargets(game)[0].id
  const move={action:'追问',text:'这张材料能说明岗位的差异吗？',target,cardIds:[card.id]}
  const send=(handler,body)=>handler(new Request('http://localhost',{method:'POST',body:JSON.stringify(body)}))
  const result=await send(debate,{...move,game})
  assert.equal(result.status,200)
  const closed=closeCase(applyMove(game,move,await result.json()),'',true)
  assert.equal(closed.lines[1].evidence.cards[0].receipt,card.receipt)
  assert.deepEqual((await (await send(verdict,{game:closed})).json()).unverifiedEvidence,[])
  for (const changed of [
    {...card,url:'https://www.zhihu.com/question/2'}, {...card,source:'demo'},
    {...card,excerpt:'被改写的摘录。'}, {...card,receipt:undefined}
  ]){
    const response=await send(debate,{...move,game:{...game,cards:[changed]}})
    assert.equal(response.status,400)
    assert.match((await response.json()).error,/重新查证/)
    const lines=closed.lines.map(line=>line.evidence?{...line,evidence:{...line.evidence,cards:[changed]}}:line)
    const report=await send(verdict,{game:{...closed,lines}})
    assert.equal(report.status,200)
    assert.deepEqual((await report.json()).unverifiedEvidence,[1])
  }
})

test('调查区分无结果、配额、超时、取消和整理失败', async t => {
  const {POST}=await import('../app/api/investigate/route.ts')
  const env={ZHIHU_ACCESS_SECRET:'mock-zhihu',LLM_API_KEY:'mock-model',LLM_MODEL:'model',LLM_BASE_URL:'https://model.invalid'}
  const prior=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]))
  Object.assign(process.env,env)
  t.after(()=>{for(const [key,value] of Object.entries(prior)){if(value===undefined)delete process.env[key];else process.env[key]=value}})
  const item={Title:'调查材料',ContentType:'Answer',ContentID:'1',ContentText:'工作有具体任务和反馈。',Url:'https://zhihu.com/question/10/answer/1'}
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({Code:0,Data:{Items:[]}}))
  const send=(signal)=>POST(new Request('http://localhost',{method:'POST',signal,body:JSON.stringify({
    depth:'deep',place:'archive',keywords:'工作 任务',topic:'读研就业',argument:'工作有反馈',context:''
  })}))
  assert.deepEqual((await (await send()).json()).cards,[])
  mock.mock.mockImplementation(async()=>Response.json({Code:30002}))
  assert.equal((await send()).status,429)
  mock.mock.mockImplementation(async()=>new Response(null,{status:504}))
  assert.equal((await send()).status,504)
  const active=new AbortController()
  mock.mock.mockImplementation(async(_url,options)=>{active.abort();options.signal.throwIfAborted()})
  assert.equal((await send(active.signal)).status,499)
  mock.mock.mockImplementation(async url=>new URL(url).hostname==='developer.zhihu.com'
    ?Response.json({Code:0,Data:{Items:[item]}}):new Response(null,{status:502}))
  const fallback=await (await send()).json()
  assert.equal(fallback.organizationIncomplete,true)
  assert.equal(fallback.cards[0].excerpt,item.ContentText)
  assert.ok(fallback.cards[0].receipt)
})
test('对照卡保留两份已核验的摘录，改写任一片段后无法通过核验', async () => {
  const {evidenceRecord,signSource,signInvestigationCard,verifySource}=await import('../lib/source-receipt.ts')
  const {cardSchema}=await import('../lib/game-input.ts')
  const previous=process.env.SOURCE_RECEIPT_SECRET
  const secret=process.env.SOURCE_RECEIPT_SECRET='comparison-test'
  try {
    const first=signSource({id:'zhihu-1',title:'材料甲',type:'回答',source:'zhihu',url:'https://www.zhihu.com/question/1',excerpt:'作者分享培训经历。',summary:'培训经历',relevance:''},secret)
    const second=signSource({...first,id:'zhihu-2',title:'材料乙',url:'https://www.zhihu.com/question/2',excerpt:'作者优先考虑收入。'},secret)
    const card=signInvestigationCard({id:'zhihu-comparison-1',title:'比较标准',type:'对照卡',source:'zhihu',summary:'培训和收入是两个维度。',relevance:'',
      investigation:{kind:'comparison',goal:'三年怎么比较？',details:['培训和收入是两个维度。'],sources:[{card:first,quote:first.excerpt},{card:second,quote:second.excerpt}]}},secret)
    const saved=cardSchema.parse(JSON.parse(JSON.stringify(card)))
    assert.equal(verifySource(saved),true)
    assert.equal(saved.investigation.sources.length,2)
    const {begin,applyMove,opponentTargets}=await import('../lib/game.ts')
    const {gameInput}=await import('../lib/game-input.ts')
    const game={...begin('正方',''),cards:[saved]}
    const move={action:'追问',target:opponentTargets(game)[0].id,text:'两条材料衡量的是同一件事吗？',cardIds:[saved.id]}
    const used=applyMove(game,move,{reason:'记录',dialogue:'可以分别比较。',support:'部分支持',sustained:false,basisCardIds:[saved.id],emotion:'neutral',events:[],proposal:null})
    const restored=gameInput.parse(JSON.parse(JSON.stringify({...used,cards:[]})))
    const modelCard=evidenceRecord(restored).lines[1].evidence.cards[0]
    assert.deepEqual(modelCard.investigation.sources.map(({card})=>card.url),[first.url,second.url])
    assert.ok(modelCard.summary.includes(first.excerpt)&&modelCard.summary.includes(second.excerpt))
    saved.investigation.sources[1].quote='并不存在的原话。'
    assert.equal(verifySource(saved),false)
  }finally{
    if(previous===undefined)delete process.env.SOURCE_RECEIPT_SECRET
    else process.env.SOURCE_RECEIPT_SECRET=previous
  }
})
