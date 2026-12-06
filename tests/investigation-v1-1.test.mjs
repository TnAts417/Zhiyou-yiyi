import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
registerHooks({resolve(specifier,context,next){
  return next(specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier) && context.parentURL?.startsWith(new URL('../',import.meta.url).href) && !context.parentURL.includes('/node_modules/') ? specifier+'.ts' : specifier,context)
}})
const {handleInvestigation}=await import('../lib/investigation-analysis.ts')
const {signSource,verifySource}=await import('../lib/source-receipt.ts')
process.env.SOURCE_RECEIPT_SECRET='test-investigation-receipt'
const first=signSource({id:'zhihu-answer-one',source:'zhihu',type:'回答',title:'甲的经历',excerpt:'我在项目中练习了数据分析。',summary:'岗位训练',relevance:'',url:'https://www.zhihu.com/question/1'},process.env.SOURCE_RECEIPT_SECRET)
const second=signSource({...first,id:'zhihu-answer-two',title:'乙的经历',excerpt:'只有读研时我才能做完整研究。'},process.env.SOURCE_RECEIPT_SECRET)
const base={operation:'search',place:'archive',topic:'读研还是工作',goal:'比较训练',keywords:'项目 训练',argument:'工作一定不能训练',context:'',positions:[],sources:[],turns:[],question:'',query:''}

test('research uses exact keywords and can retry organization without searching again',async()=>{
  const queries=[]
  const search=async query=>{queries.push(query);return [first]}
  const failed=await handleInvestigation(base,undefined,{search,model:async()=>{throw Error('503')}})
  assert.equal(failed.status,'analysis_error')
  assert.deepEqual(failed.sources,[first])
  const retried=await handleInvestigation({...base,operation:'analyze',sources:failed.sources,query:failed.query},undefined,{search,model:async()=>({cards:[{id:first.id,summary:'项目中练习分析',courtUse:'说明岗位可提供训练',limitation:null}]})})
  assert.equal(retried.status,'ready')
  assert.equal(retried.cards[0].summary,'项目中练习分析')
  assert.deepEqual(queries,['项目 训练'])
})

test('comparison requires two distinct grounded sources and signs both',async()=>{
  const side=card=>({sourceId:card.id,quote:card.excerpt,claim:card.title,basis:'亲身经历',conditions:'具体岗位',values:'训练'})
  const input={...base,operation:'analyze',place:'forum',sources:[first,second]}
  const model=async()=>({pair:[side(first),side(second)],common:'重视训练',difference:'路径不同',next:'比较具体工作'})
  const result=await handleInvestigation(input,undefined,{model})
  assert.equal(result.status,'ready')
  assert.equal(result.cards[0].investigation.sources.length,2)
  assert.ok(verifySource(result.cards[0]))
  const inadequate=await handleInvestigation({...input,sources:[first]},undefined,{model})
  assert.equal(inadequate.status,'insufficient')
  assert.equal(inadequate.cards.length,0)
})

test('interview follow-up cannot promote an unsupported detail to a quote',async()=>{
  const input={...base,operation:'reply',place:'witness',sources:[first],question:'收入多少？'}
  const result=await handleInvestigation(input,undefined,{model:async()=>({answer:'年薪三十万',basis:'source',quotes:[{sourceId:first.id,quote:'年薪三十万'}]})})
  assert.equal(result.basis,'unknown')
  assert.deepEqual(result.quotes,[])
})

test('个案反例保留原话和具体冲突，统计主张仍要求数据',async()=>{
  const example={sourceId:first.id,quote:first.excerpt,summary:'在项目中练习分析',conflict:'至少有一个岗位能提供练习',question:'所有岗位都不能练习吗？',limit:'只适用于这一案例'}
  const model=async()=>({example})
  const run=text=>handleInvestigation({...base,operation:'analyze',place:'counterexample',target:{id:'target-1',text},sources:[first]},undefined,{model})
  const absolute=await run('先工作一定无法培养分析能力。')
  assert.equal(absolute.status,'ready')
  assert.equal(absolute.cards[0].investigation.target.id,'target-1')
  assert.ok(verifySource(absolute.cards[0]))
  const statistical=await run('先工作的新人平均分析能力更低。')
  assert.equal(statistical.status,'insufficient')
  assert.match(statistical.reason,/数据/)
})

test('证言来源不能混用，单次查证只请求一批来源',async()=>{
  let calls=0
  const search=async()=>{calls++;return [first,second]}
  const request={...base,place:'witness',searchOnly:true}
  const found=await handleInvestigation(request,undefined,{search})
  assert.equal(found.status,'unprocessed')
  const chosen=await handleInvestigation({...request,operation:'analyze',sources:found.sources,query:found.query},undefined,{search,model:async()=>({candidateIds:[first.id]})})
  assert.deepEqual(chosen.candidates,[first])
  await assert.rejects(handleInvestigation({...request,operation:'testimony',sources:[first],quote:second.excerpt},undefined,{search}),/来源/)
  const {card}=await handleInvestigation({...request,operation:'testimony',sources:[first],quote:first.excerpt},undefined,{search})
  assert.ok(verifySource(card))
  assert.equal(calls,1)
})

test('无结果直接结束，保留技术故障和已有材料的不同状态',async()=>{
  const none=await handleInvestigation(base,undefined,{search:async()=>[],model:async()=>assert.fail('空结果无需整理')})
  assert.equal(none.status,'empty')
  await assert.rejects(handleInvestigation(base,undefined,{search:async()=>{throw Error('网络错误')}}),/网络错误/)
})

test('观点条件不可比时保留两条线索并解释区别',async()=>{
  const input={...base,operation:'analyze',place:'forum',sources:[first,second]}
  const model=async()=>({pair:null,reason:'一方讨论新人培训，另一方讨论研究岗位门槛，比较的是不同条件。'})
  const result=await handleInvestigation(input,undefined,{model})
  assert.equal(result.status,'insufficient')
  assert.equal(result.sources.length,2)
  assert.equal(result.cards.length,0)
  assert.match(result.reason,/不同条件/)
})

test('证人用第一人称延续对话，假设和未知细节保留台词但不产出证言',async()=>{
  const input={...base,operation:'reply',place:'witness',sources:[first],question:'如果重来？',turns:[{question:'做过什么？',answer:'我练了数据分析。'}]}
  let supplied
  const hypothetical=await handleInvestigation(input,undefined,{model:async(prompt,context)=>{
    assert.match(prompt,/第一人称/)
    supplied=context
    return {answer:'重来一次，我可能还是会选能练手的岗位。',basis:'inference',quotes:[]}
  }})
  assert.match(JSON.stringify(supplied),/我练了数据分析/)
  assert.match(hypothetical.answer,/我可能/)
  assert.equal(hypothetical.basis,'inference')
  assert.deepEqual(hypothetical.quotes,[])
  const unknown=await handleInvestigation({...input,question:'收入多少？'},undefined,{model:async()=>({
    answer:'收入这块我当时没细说。我更在意项目给我的练习机会。',basis:'unknown',quotes:[{sourceId:first.id,quote:first.excerpt}]
  })})
  assert.match(unknown.answer,/我当时/)
  assert.deepEqual(unknown.quotes,[])
})

test('开启访谈只读取签名案例的对应正文，取不到时沿用摘录',async t=>{
  const source={...first,id:'zhihu-Answer-42',url:'https://www.zhihu.com/question/1/answer/42',readScope:'仅搜索摘要'}
  const original=signSource(source,process.env.SOURCE_RECEIPT_SECRET)
  const article='我在第一年负责整理数据。后来开始做项目复盘，改变了对工作的看法。'
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response('<script type="application/ld+json">'+JSON.stringify({
    '@type':'Question',acceptedAnswer:[
      {'@type':'Answer',url:'https://www.zhihu.com/question/1/answer/99',text:'其他作者。'},
      {'@type':'Answer',url:source.url,text:'<p>'+article+'</p>'}
    ]})+'</script>'))
  const input={...base,operation:'openWitness',place:'witness',sources:[original]}
  const {source:opened}=await handleInvestigation(input)
  assert.equal(opened.excerpt,article)
  assert.equal(opened.readScope,'原文正文')
  assert.ok(verifySource(opened))
  const {card}=await handleInvestigation({...input,operation:'testimony',sources:[opened],quote:'我在第一年负责整理数据。'})
  assert.equal(card.readScope,'原文正文')
  mock.mock.mockImplementation(async()=>new Response(null,{status:403}))
  assert.deepEqual((await handleInvestigation(input)).source,original)
})

test('证人混合回复保留可核验原话，角色推演不能写入证言卡',async()=>{
  const grounded='我在项目中练习了数据分析。'
  const imagined='如果重来，我可能先去实习。'
  const input={...base,operation:'reply',place:'witness',sources:[first],question:'之前做过什么，如果重来呢？'}
  const reply=await handleInvestigation(input,undefined,{model:async()=>({
    answer:grounded+imagined,basis:'mixed',
    quotes:[{sourceId:first.id,quote:grounded},{sourceId:first.id,quote:imagined}]
  })})
  assert.equal(reply.basis,'mixed')
  assert.equal(reply.answer,grounded+imagined)
  assert.deepEqual(reply.quotes,[{sourceId:first.id,quote:grounded}])
  const {card}=await handleInvestigation({...input,operation:'testimony',quote:reply.quotes[0].quote})
  assert.equal(card.summary,grounded)
  assert.ok(verifySource(card))
  await assert.rejects(handleInvestigation({...input,operation:'testimony',quote:imagined}),/来源/)
})

test('证人开场问题由模型按案例给出，只采用本案例原文能支持的问题',async()=>{
  const input={...base,operation:'analyze',place:'witness',sources:[first,second]}
  const good='你当时具体是怎样在项目中练习数据分析的？'
  let calls=0
  const result=await handleInvestigation(input,undefined,{model:async()=>{
    calls++
    return {candidateIds:[first.id,second.id],starters:[
      {sourceId:first.id,quote:first.excerpt,question:good},
      {sourceId:first.id,quote:second.excerpt,question:'你读研时怎样做研究？'},
      {sourceId:second.id,quote:'材料未提到收入',question:'你当时的收入是多少？'}
    ]}
  }})
  assert.equal(calls,1)
  assert.deepEqual(result.witnessQuestions,{[first.id]:[good]})
  assert.equal(result.candidates.length,2)
})
