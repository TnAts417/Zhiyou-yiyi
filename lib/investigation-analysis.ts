import {logStage,timedStage} from './runtime-trace'
import {z} from 'zod'
import type {Card,InvestigationEvidence,SourceCard} from '../types'
import {modelConfig,modelJson,modelSignal,ModelError} from './ai'
import {investigationReplySchema as replySchema,investigationQuoteSchema as quoteSchema,type InvestigationInput} from './investigation-input'
import {verifySource,signInvestigationCard} from './source-receipt'
import {locations} from './locations'
import {readWitnessSource,witnessPrompt} from './witness-interview'
import {searchInvestigation,ZhihuSearchError} from './zhihu'

const brief=z.string().trim().min(1).max(600)
const preparation=z.object({query:z.string().trim().min(1).max(160),breakdown:z.object({claim:brief,premise:brief,scope:brief}).optional()})
const research=z.object({cards:z.array(z.object({id:z.string(),summary:brief,courtUse:brief,limitation:brief.nullable()}))})
const witnessStarter=quoteSchema.extend({question:z.string().trim().min(1).max(90)})
const witnesses=z.object({candidateIds:z.array(z.string()),starters:z.array(z.unknown()).catch([])})
const optionalNote=brief.nullish()
const counterexample=z.object({example:quoteSchema.extend({summary:brief,conflict:brief,question:brief,limit:brief}).nullable(),reason:optionalNote})
const side=quoteSchema.extend({claim:brief,basis:brief,conditions:brief,values:brief})
const comparison=z.object({pair:z.tuple([side,side]).nullable(),common:optionalNote,difference:optionalNote,next:optionalNote,reason:optionalNote})

function support(sources:SourceCard[], ref:z.infer<typeof quoteSchema>){
  const card=sources.find(item=>item.id===ref.sourceId&&item.excerpt?.includes(ref.quote))
  return card?{card,quote:ref.quote}:undefined
}

function makeCard(kind:InvestigationEvidence['kind'],input:InvestigationInput,title:string,summary:string,details:string[],sources:InvestigationEvidence['sources']):Card {
  const type={counterexample:'反例卡',comparison:'对照卡',testimony:'证言卡'}[kind]
  return signInvestigationCard({
    id:'zhihu-'+kind+'-'+crypto.randomUUID(),title,type,source:'zhihu',summary,relevance:'',
    readScope:kind==='testimony'?sources[0]?.card.readScope:'仅基于搜索摘要',investigation:{kind,goal:input.goal,details,sources,target:kind==='counterexample'?input.target:undefined}
  },process.env.SOURCE_RECEIPT_SECRET!.trim())
}

export async function handleInvestigation(input:InvestigationInput,signal=modelSignal(),deps:{search?:typeof searchInvestigation;model?:typeof modelJson}={}){
  const search=deps.search??searchInvestigation
  const model=deps.model??modelJson
  const {place,operation}=input
  const task={议题:input.topic,立场:input.positions,目标:input.goal,论点:input.target?.text||input.argument,近况:input.context}
  let query=input.query, breakdown=input.breakdown, sources=input.sources
  const prep=async()=>{
    try {
      const response=await model('生成一次知乎检索的短关键词。研究保留玩家意图；观点兼顾相反立场；证人找第一人称经历；反例拆出原句的判断、前提、范围，同时找可能冲突的案例。JSON {"query":"关键词","breakdown":{"claim":"判断","premise":"前提","scope":"范围"}}，仅反例需要 breakdown。', {...task,地点:locations.find(item=>item.id===place)?.name,玩家关键词:input.keywords},modelSignal(signal,8000),modelConfig(),{reasoningEffort:'low'})
      return preparation.parse(response)
    }catch(error){
      signal.throwIfAborted()
      if(operation==='suggest')throw error
      return {query:(input.goal||input.argument||input.topic).trim().slice(0,160),breakdown:undefined}
    }
  }
  if(operation==='suggest')return prep()
  if(operation==='search'){
    const suggested=!input.keywords.trim()||place==='counterexample'?await prep():undefined
    query=(input.keywords.trim()||suggested?.query||input.topic).slice(0,160)
    breakdown=suggested?.breakdown
    sources=await timedStage('知乎检索',()=>search(query,place,signal)).catch(error=>{
      if(error instanceof ZhihuSearchError){error.query=query;error.place=place}
      throw error
    })
  }
  const signed=sources.filter(card=>verifySource(card))
  const mode=signed.length||process.env.ZHIHU_ACCESS_SECRET?.trim()?'zhihu' as const:'demo' as const
  const result={mode,place,query,sources,cards:[] as Card[],breakdown}
  const promptSources=(place==='archive'&&mode==='demo'?sources:signed).map(card=>({id:card.id,title:card.title,text:card.excerpt??card.summary}))
  const groundedModel=(prompt:string,body:unknown={})=>timedStage('查证模型',()=>model(prompt+' 仅使用这次提供的搜索摘录，区分作者自述和独立事实。直接引用须逐字匹配。', {task,材料:promptSources,操作:body},signal,modelConfig(),{reasoningEffort:'low'}))
  const insufficient=(reason:string)=>({...result,status:'insufficient' as const,reason})
  if(operation==='openWitness'){
    if(place!=='witness'||sources.length!==1||signed.length!==1)throw new ZhihuSearchError('请选择一条有来源的案例。',400)
    return {source:await readWitnessSource(signed[0],signal)}
  }
  if(operation==='testimony'){
    const card=signed[0]
    const quote=input.quote??card?.excerpt
    if(place!=='witness'||sources.length!==1||!quote||!card?.excerpt?.includes(quote))throw new ZhihuSearchError('请选择一段有来源的证言。',400)
    return {card:makeCard('testimony',input,card.title,quote,['作者自述经历，适用范围限于该案例。'],[{card,quote}])}
  }
  if(operation==='reply'){
    if(!input.question||!(place==='witness'&&signed.length===1||place==='forum'&&signed.length===2&&signed[0].id!==signed[1].id))
      throw new ZhihuSearchError('请先选择访谈案例或一对观点，再提问。',400)
    const followup={问题:input.question,上文:input.turns}
    const reply=place==='witness'
      ? await model(witnessPrompt,{案例:promptSources[0],...followup},signal,modelConfig(),{reasoningEffort:'low'})
      : await groundedModel('你在解释已选的一对观点。说明双方各自说过什么、条件和证据差异，不替作者继续表态。'+
        ' basis 必须是 source、inference、unknown 中的一个英文值。有限推断用 inference 并引用依据。超出材料用 unknown 和空数组。最多引用两段。按示例返回 JSON：{"answer":"回答","basis":"source","quotes":[{"sourceId":"id","quote":"支持原句"}]}。',followup)
    const parsed=replySchema.safeParse(reply)
    if(!parsed.success){
      console.warn('查证追问结果校验', {place,fields:parsed.error.issues.map(issue=>issue.path.join('.'))})
      throw new ModelError('output','investigation_reply')
    }
    const answer=parsed.data
    if(place==='witness'){
      if(answer.basis==='inference'||answer.basis==='unknown')return {...answer,quotes:[]}
      const quotes=answer.quotes.filter(ref=>support(signed,ref))
      if(quotes.length)return {...answer,quotes}
      if(answer.basis==='mixed')return {...answer,basis:'inference' as const,quotes:[]}
      return {answer:'这点我当时没细说。',basis:'unknown' as const,quotes:[]}
    }
    if(answer.basis==='mixed')throw new ModelError('output','investigation_reply')
    if(answer.basis==='unknown'||!answer.quotes.length||answer.quotes.some(ref=>!support(signed,ref)))
      return {answer:'现有材料没有说明这一点。',basis:'unknown' as const,quotes:[]}
    return answer
  }
  if(!sources.length)return {...result,status:'empty' as const,reason:'暂未找到相关材料，可以调整关键词。'}
  if(operation==='search'&&input.searchOnly)return {...result,status:'unprocessed' as const}
  if(place!=='archive'&&!signed.length)return insufficient('现有材料缺少可核验的来源，可到研究档案馆查看材料。')
  try{
    if(place==='archive'){
      const draft=research.parse(await groundedModel('整理资料卡，概括内容、庭审用途、使用限制。JSON {"cards":[{"id":"来源id","summary":"摘要","courtUse":"相关性","limitation":null}]}。'))
      const cards=sources.filter(card=>mode==='demo'||verifySource(card)).flatMap(card=>{
        const note=draft.cards.find(item=>item.id===card.id)
        if(!note)return []
        const {summary,courtUse,limitation}=note
        return [{...card,summary,courtUse,limitation,relevance:courtUse}]
      }).slice(0,4)
      return cards.length?{...result,cards,status:'ready' as const}:{...result,status:'analysis_error' as const,reason:'材料已找到，本次整理未完成。'}
    }
    if(place==='witness'){
      const draft=witnesses.parse(await groundedModel(
        '挑选具有具体作者自述经历、足够开展访谈的案例。标题可能是提问者的话，候选以作者写的摘录为准。'+
        '为每个入选案例提供最多两个玩家可以点选的开场问题。问作者写到的具体经历、观察或选择，尽量关联本次调查，避免通用套话及原文没有的前提。每个问题附一段本案例支持它的逐字摘录，缺少具体依据就少给或不给。'+
        '返回 JSON {"candidateIds":["来源id"],"starters":[{"sourceId":"来源id","quote":"原句","question":"开场问题？"}]}。'))
      const candidates=signed.filter(card=>draft.candidateIds.includes(card.id)).slice(0,4)
      if(!candidates.length)return insufficient('找到了一些讨论，现有材料不足以开展访谈。')
      const suggestions=draft.starters.flatMap(item=>{
        const parsed=witnessStarter.safeParse(item)
        return parsed.success&&support(candidates,parsed.data)?[parsed.data]:[]
      })
      const witnessQuestions=Object.fromEntries(candidates.flatMap(card=>{
        const questions=[...new Set(suggestions.filter(item=>item.sourceId===card.id).map(item=>item.question))].slice(0,2)
        return questions.length?[[card.id,questions]]:[]
      }))
      return {...result,candidates,witnessQuestions,status:'ready' as const}
    }
    if(place==='counterexample'){
      const draft=counterexample.parse(await groundedModel('判断与目标句子是否存在实质冲突。考虑对象、前提和适用范围。个案不能否定平均或多数，统计主张缺少对应数据时返回 example:null 并解释。JSON {"example":{"sourceId":"id","quote":"原句","summary":"案例","conflict":"冲突点","question":"质询建议","limit":"反驳边界"},"reason":"无可用反例时的原因"}。',{拆解:breakdown}))
      const example=draft.example
      const source=example&&support(signed,example)
      const statistical=/多数|大多数|平均|总体|往往|通常|普遍|概率/.test(input.target?.text||input.argument)
      const data=source&&/样本|统计|调查数据|比例|平均/.test(source.quote)
      if(statistical&&!data)return insufficient('个别案例不足以判断多数或平均情况，需要进一步数据支持。')
      if(!example||!source)return insufficient(draft.reason??'现有案例不足以挑战这条论点。')
      return {...result,status:'ready' as const,cards:[makeCard('counterexample',input,'反例 · '+source.card.title,example.summary,
        ['冲突点 · '+example.conflict,'质询建议 · '+example.question,'反驳范围 · '+example.limit],[source])]}
    }
    const draft=comparison.parse(await groundedModel('从这批材料找回答同一问题且立场相反的一对。只有一方或条件差异太大就返回 pair:null 和原因。部分可比时列出条件差异。JSON {"pair":[{"sourceId":"id","quote":"原句","claim":"主张","basis":"依据","conditions":"条件","values":"重视什么"},{"sourceId":"id","quote":"原句","claim":"主张","basis":"依据","conditions":"条件","values":"重视什么"}],"common":"共同点","difference":"实质分歧","next":"待查问题","reason":"不可比时原因"}。'))
    const pair=draft.pair
    const first=pair&&support(signed,pair[0]),second=pair&&support(signed,pair[1])
    if(!pair||!first||!second||first.card.id===second.card.id)return insufficient(draft.reason??'暂未找到可直接对照的两方观点。')
    const details=pair.flatMap(item=>[item.claim,item.basis,item.conditions,item.values])
    if(draft.common)details.push('共同点 · '+draft.common)
    if(draft.difference)details.push('分歧 · '+draft.difference)
    if(draft.next)details.push('待查问题 · '+draft.next)
    return {...result,status:'ready' as const,cards:[makeCard('comparison',input,'观点对照 · '+input.goal,draft.difference??'两方观点对照',details,[first,second])]}
  }catch(error){
    if(signal.aborted&&signal.reason?.name!=='TimeoutError')signal.throwIfAborted()
    logStage('查证整理失败', {place,reason:error instanceof z.ZodError
      ? error.issues.map(issue=>issue.path.join('.'))
      : error instanceof Error?error.name:'unknown'},true)
    return {...result,status:'analysis_error' as const,reason:'材料已找到，本次整理未完成。'}
  }
}
