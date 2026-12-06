import { z } from 'zod'
import {buildDebateContext,type Turn} from './debate-context'
import {clarificationPrompt,judgePrompt,opponentPrompt} from './debate-prompts'
import type {Game} from '../types'
import {supportLevels} from '../types'
import {openingClaim,claimQuote,claimSource,explicitStance,findQuestion,isStance,opponentTargets,zhihuAttachment} from './game'
import { modelJson, modelConfig, modelSignal, ModelError } from './ai'

export const actions = ['追问','异议','回应'] as const
const eventName = z.enum(['发现者','求证者','自省者','开放思考者'])
const modelEvent=z.union([eventName,z.object({type:eventName}).transform(event=>event.type)])
const achievementNames=z.array(z.unknown()).catch([]).transform(events=>events.flatMap(event=>{
    const parsed=modelEvent.safeParse(event)
    return parsed.success?[parsed.data]:[]
  }))
const proposal = z.object({discovery:z.string().min(1).max(300), question:z.string().min(1).max(250), quote:z.string().min(1).max(6000), cardId:z.string().optional()})
const ruling = z.object({
  reason:z.string().min(1).max(300), events:achievementNames, proposal:proposal.nullable().catch(null),
  support:z.enum(supportLevels),basisCardIds:z.array(z.string()),sustained:z.boolean()
})
const quote=z.string().trim().min(1).max(6000)
const reply = z.object({dialogue:z.string().trim().min(1).max(350), emotion:z.enum(['neutral','confident','surprised','thoughtful']),
  reversal:z.object({reason:quote,quote,concession:quote,basisCardIds:z.array(z.string())}).nullish(),
  playerClaim:quote.nullable(),opponentClaim:quote.nullable(),question:quote.nullable(),
  change:z.object({target:quote,kind:z.enum(['限定','撤回']),quote:quote.nullable().default(null)}).nullable()})
const reframe = '在什么职业目标和培养条件下，读研比直接工作更值得？'

function demoTurn({game,action,text,cardIds,target}:Turn) {
  const cards=game.cards.filter(card=>cardIds.includes(card.id))
  const events:z.infer<typeof eventName>[]=[]
  const givesContext=/取决于|但|如果|条件|分别/.test(text)
  const usesCard=cards.some(c=>text.includes(c.title)||/材料|证物|访谈|反例|案例/.test(text))
  const discovery=usesCard && givesContext
    && cards.some(c=>c.type==='反例') && /导师|课题|指导|反馈/.test(text)
    && /岗位|工作|就业|项目/.test(text) && game.topic===game.case.question
  const open=/无法判断|暂不判断|证据不足|不能确定/.test(text) && /需要|缺|样本|对照/.test(text)
  let reason='无需裁定 · 记录了你的理由。可以继续说明什么情况会改变这个判断。'
  let dialogue=game.side==='正方'
    ? '即使认可读研能带来成长，先工作也可能提供训练。选一个具体岗位，你会比较哪两种机会？'
    : '工作能带来实践机会。我想追问，哪些训练必须有持续反馈，第一份工作是否能提供？'
  let change:z.infer<typeof reply>['change']=null
  let sustained=false
  let reversal:z.infer<typeof reply>['reversal']=null
  if(action==='追问'){
    reason='无需裁定 · 这条追问针对当前论点的依据。'
    dialogue=/工资|职业经验/.test(text)&&game.side==='正方'&&game.round===1
      ? '我指的是工资，也包括项目经历和试错机会。我缺少同专业毕业生在两条路径上的可比数据，无法据此推论哪条路更值得。'
      : '我的说法取决于两条路径里实际能接触到什么。我暂时没有可用于普遍比较的数据。我们可以先核对培养安排、项目责任和反馈频率。'
  }
  if(action==='异议'){
    reason='暂无法判断 · 请用具体情境说明原论点遗漏了哪个条件。'
    dialogue='我还需要知道你指出的是哪一步推理。你能说明原理由在哪种条件下失效吗？'
    const original=opponentTargets(game).find(c=>c.id===target)
    if(original&&!original.previousId&&game.side==='正方'&&game.round===1&&/收入、项目经历/.test(original.text)
      &&/工资|现金流/.test(text)&&/值得/.test(text)&&/只能|怎么|不能/.test(text)) {
      sustained=true
      reason='部分支持 · 三年现金流只能比较短期收入，单凭它不能判断职业成长或整条路径的价值。'
      dialogue='我收窄刚才的主张。先工作可能改善三年内的现金流，整体价值还要比较实际的训练与机会。'
      change={target:original.id,kind:'限定',quote:'先工作可能改善三年内的现金流，整体价值还要比较实际的训练与机会。'}
      reversal={reason,quote:text,concession:change.quote!,basisCardIds:[]}
    }
  }
  if(cards.length&&!sustained&&action==='回应'){
    reason=usesCard && givesContext
      ? '部分支持 · 这个模拟材料可用来讨论适用边界，还需要更多材料来判断这种情境有多常见。'
      : '暂无法判断 · 请具体指出材料中的细节，以及它怎样影响你所选论点。'
    dialogue='这个案例值得比较。你觉得它揭示的是一条路径的普遍问题，还是某个具体机会的培养条件？'
  }
  if(open)events.push('开放思考者')
  if(discovery){
    events.push('发现者')
    if(!reversal&&action==='回应') dialogue='两条路径都可能有高质量训练。就这份材料而言，我们还需要比较具体机会提供的反馈和项目责任。'
    if(action==='追问'&&usesCard) dialogue='这张演示反例表明，导师反馈和工作项目责任都要按实际机会来比较。'
  }
  const comparison='比较两条路径时，可以分别核对实际任务、指导和反馈频率。'
  const opponentClaim=action==='回应'&&!opponentTargets(game).length&&!game.claims.some(c=>c.topic===game.topic&&c.text===comparison)
    ? comparison:null
  if(opponentClaim) dialogue=opponentClaim+'你现在最缺哪一项信息？'
  return {playerClaim:action==='回应'&&claimQuote(text,text)&&!/^(我还没想好|我不知道|请|你好|谢谢|同意|收到|好吧)/.test(text)?text:null,
    opponentClaim,question:findQuestion(dialogue),change,reversal,support:supportLevels.find(level=>reason.startsWith(level))??'无需裁定',basisCardIds:usesCard?cardIds:[],reason,dialogue,emotion:discovery?'surprised':'thoughtful',events,sustained,
    proposal:discovery?{discovery:'举出的反例触及培养质量。可以把三年路径的比较落到具体职业目标和实际机会。',question:reframe,quote:text}:null} as const
}

function opponentQuote(dialogue:string,quote:string) {
  if(claimQuote(dialogue,quote)) return quote
  // Match the same words across complete clauses and keep punctuation from the transcript.
  const words=quote.replace(/[。；;.]$/,'')
  if(!isStance(words)) return null
  for(const boundary of dialogue.matchAll(/(?:^|[。.!！：:；;])\s*[“「]?/g)) {
    const start=boundary.index+boundary[0].length
    if(!dialogue.startsWith(words,start)) continue
    const end=start+words.length
    const punctuation=dialogue.charAt(end)
    if(!punctuation || /[。；;.]/.test(punctuation)) return dialogue.slice(start,end+Number(Boolean(punctuation)))
  }
  return null
}

function statedNarrowing(dialogue:string) {
  const markers=[...dialogue.matchAll(/我(?:(?:把|将)?(?:原)?(?:主张|观点)(?:限定|收窄)为|(?:限定|收窄)后的(?:主张|观点)是)\s*([：:]?)\s*/g)]
  if(markers.length!==1) return null
  const marker=markers[0]
  const tail=dialogue.slice(marker.index+marker[0].length)
  const quoted=tail.match(/^“([^”]+)”/)?.[1]??tail.match(/^「([^」]+)」/)?.[1]
  const candidate=quoted?.trim()??(marker[1]?tail.match(/^[^。！？!?“”「」]+。/)?.[0]:undefined)
  return candidate&&isStance(candidate)?candidate:null
}

async function timed<T>(stage:string,run:()=>T|Promise<T>):Promise<T> {
  const started=performance.now()
  try {
    const result=await run()
    console.info({stage,kind:'ok',elapsedMs:Math.round(performance.now()-started)})
    return result
  } catch(error) {
    console.warn({stage,kind:error instanceof ModelError?error.kind:'unexpected',
      reason:error instanceof ModelError?error.reason:undefined,elapsedMs:Math.round(performance.now()-started)})
    throw error
  }
}

export async function debate(input: Turn, signal=modelSignal()) {
  const config=modelConfig()
  const simpleClarification=input.action==='追问'&&input.cardIds.length===0
    && /^(?:请问[，,\s]*)?(?:你(?:刚才)?(?:指|说的|提到的)|这里的)[^。！？!?；;]{1,70}[？?]$/.test(input.text)
    && /包括|包含|是什么意思|指什么|指的是什么|还是/.test(input.text)
    && !/凭什么|为什么|依据|证据|证明|更值得|撤回|收窄|反例|限定|应该/.test(input.text)
  let context=buildDebateContext(input,simpleClarification)
  const clarification=simpleClarification&&!context.references.length
  if(simpleClarification&&!clarification) context=buildDebateContext(input)
  let result: z.infer<typeof ruling> & z.infer<typeof reply>
  if (config.mode==='demo') result = demoTurn(input)
  else if(clarification){
    const answer=await timed('对手调用',async()=>{
      const parsed=z.object({dialogue:z.string().trim().min(1).max(350),events:achievementNames}).safeParse(
        await modelJson(clarificationPrompt,context,signal,config,{onTiming:timing=>console.info({stage:'对手传输',...timing})}))
      if(!parsed.success) throw new ModelError('output','opponent_fields')
      return parsed.data
    })
    const {dialogue,events}=answer
    result={dialogue,emotion:'thoughtful',reason:'仅澄清当前论点的含义或范围。',support:'无需裁定',
      basisCardIds:[],sustained:false,events,proposal:null,change:null,reversal:null,
      playerClaim:null,opponentClaim:null,question:findQuestion(dialogue)}
  }
  else {
    const decision=await timed('裁判调用',async()=>{
      const parsed=ruling.safeParse(await modelJson(judgePrompt,context,signal,config,{
        reasoningEffort:'low',onTiming:timing=>console.info({stage:'裁判传输',...timing})
      }))
      if(!parsed.success) throw new ModelError('output','judge_fields')
      const shown=[...context.current.evidence,...context.history.flatMap(item=>'evidence' in item ? item.evidence : [])]
      if(parsed.data.basisCardIds.some(id=>!shown.some(card=>card.id===id&&card.source!=='unverified'))) throw new ModelError('output','unknown_evidence')
      const assessment=parsed.data
      if(input.action==='异议'&&assessment.sustained){
        const quoted=assessment.reason.match(/^对手原话[：:]?\s*「([^」]+)」/)?.[1]
        if(!quoted||!context.current.target?.text.includes(quoted)) return {...assessment,sustained:false,support:'暂无法判断' as const,
          reason:'这次异议尚未定位到对手当前论点中的具体推理。请按对方的原话和已说明的条件继续讨论。'}
      }
      return assessment
    })
    const answer=await timed('对手调用',async()=>{
      const parsed=reply.safeParse(await modelJson(opponentPrompt,{...context,assessment:decision},signal,config,{onTiming:timing=>console.info({stage:'对手传输',...timing})}))
      if(!parsed.success) throw new ModelError('output','opponent_fields')
      return parsed.data
    })
    result={...decision,...answer}
  }
  const validated=await timed('结果校验',()=>validateResult(input,result))
  const question=clarification ? validated.question??input.game.question??null : validated.question
  return {...validated,question,mode:config.mode==='demo'?'模型演示':'真实模型'}
}

export async function reframeOpening(game:Game,signal:AbortSignal) {
  const config=modelConfig()
  if(config.mode==='demo') return game.side==='正方'
    ? '我认为应先看具体岗位能提供哪些实践机会。你愿意先比较哪种岗位？'
    : '我认为应先看具体项目能提供哪些研究训练。你愿意先比较哪种项目？'
  return timed('新题开场',async()=>{
    const opening=z.object({text:z.string().trim().min(1).max(350)}).safeParse(await modelJson(
      '你是对手律师。只围绕新辩题，站在指定立场提出一句独立主张，再问一个问题。用中文句号分隔，不沿用旧题结论。返回 JSON {"text":"陈述。问题？"}。',
      {topic:game.topic,discussion:game.discussion,side:game.side==='正方'?'反方':'正方'},signal,config))
    if(!opening.success || !openingClaim(opening.data.text)) throw new ModelError('output','opening_fields')
    return opening.data.text
  })
}

function validateResult(input:Turn,result:z.infer<typeof ruling>&z.infer<typeof reply>) {
  const {game,text,action}=input
  const {question,change,dialogue}=result
  const sourcedOpponentClaim=result.opponentClaim?opponentQuote(dialogue,result.opponentClaim):null
  const extracted=result.playerClaim
  const hesitation=extracted && /^(?:我还没想好|我不知道|我不确定|我还没有结论)[。！!]*$/.test(extracted)
  const declared=explicitStance(text)
  const proposedClaim=(hesitation&&text.includes(extracted)?null:extracted)??declared
  const playerClaim=game.claims.some(claim=>claim.owner==='user'&&claim.topic===game.topic
    &&claim.status==='有效'&&claim.text===proposedClaim)?null:proposedClaim
  const dialogueQuestion=findQuestion(dialogue)
  const questionOffset=question&&dialogueQuestion?.endsWith(question)?dialogueQuestion.length-question.length:-1
  const validQuestion=question===dialogueQuestion
    || (questionOffset>0 && /[，,：:\s]/.test(dialogueQuestion!.charAt(questionOffset-1)))
  // A grounded fragment can remain in the transcript without becoming a standalone claim.
  const opponentWords=result.opponentClaim?.replace(/[。；;.]$/,'')
  const unknownOpponentQuote=result.opponentClaim && !sourcedOpponentClaim && (!opponentWords || !dialogue.includes(opponentWords))
  if (playerClaim && !claimQuote(text,playerClaim)) throw new ModelError('output','player_claim_quote')
  if (unknownOpponentQuote) throw new ModelError('output','opponent_claim_quote')
  if (!validQuestion || (dialogue.match(/[？?]/g)?.length??0)>1) throw new ModelError('output','question_quote')

  const normalized = (s:string)=>s.replace(/[\s，。？！、?!.]/g,'')
  const opponents=opponentTargets(game)
  const opponentClaim=sourcedOpponentClaim && !opponents.some(claim=>normalized(claim.text)===normalized(sourcedOpponentClaim))
    ? sourcedOpponentClaim:null
  const changeQuote=change?.quote?opponentQuote(dialogue,change.quote)
    :change?.kind==='限定'?statedNarrowing(dialogue):null
  if (change) {
    const original=opponents.find(c=>c.id===change.target)
    const source=original&&claimSource(game,original)
    if (!original||change.target!==input.target||!source?.includes(original.text)||opponentClaim
      || (change.kind==='限定'&&(!changeQuote||normalized(changeQuote)===normalized(original.text)))
      || (change.kind==='撤回'&&change.quote!==null)) throw new ModelError('output','claim_change')
  }
  const activeText=normalized(dialogue)
  if(game.claims.some(c=>c.owner==='opponent'&&c.topic===game.topic&&['已撤回','已限定'].includes(c.status)
     && normalized(c.text) && activeText.includes(normalized(c.text)))) throw new ModelError('output','retired_claim')

  const events = [...new Set(result.events)].filter(name=>!game.events.some(e=>e.name===name))
    .filter(name=>name!=='求证者'||zhihuAttachment(game,input.cardIds))
    .filter(name=>name!=='自省者' || ['修正','撤回'].includes(action))
  const p = result.proposal
  const sourceCard=p?.cardId&&game.cards.find(item=>input.cardIds.includes(item.id)&&item.id===p.cardId)
  const grounded=p&&(p.cardId?sourceCard&&[sourceCard.title,sourceCard.summary].some(value=>value.includes(p.quote))
    :text.includes(p.quote)||dialogue.includes(p.quote))
  const proposed = p && grounded && normalized(p.question)!==normalized(game.topic)
    && !game.history.some(h=>normalized(h.proposal.question)===normalized(p.question) || h.proposal.quote===p.quote) ? p : null
  const candidate=result.reversal
  const target=opponents.find(claim=>claim.id===input.target)
  const supported=['得到支持','部分支持'].includes(result.support)&&(action!=='异议'||result.sustained)
  const currentBasis=result.basisCardIds.filter(id=>input.cardIds.includes(id))
  const courtesy=candidate&&/^(?:你说[的得]?(?:也|确实|很)?有道理|你(?:说得)?对|(?:这(?:一)?点)?我(?:也)?同意(?:这(?:一)?点)?|我理解你的意思|你的担忧可以理解|我承认这(?:一)?点)$/.test(normalized(candidate.concession))
  const groundedReversal=candidate&&!courtesy&&(action!=='追问'||candidate.basisCardIds.length>0)
    && text.includes(candidate.quote) && dialogue.includes(candidate.concession)
    && candidate.basisCardIds.every(id=>currentBasis.includes(id)) ? candidate:null
  const statedChange=changeQuote??(change?.kind==='撤回'
    ? dialogue.match(/[^。！？!?]*(?:我撤回|我收回|不再主张)[^。！？!?]*[。！？!?]?/)?.[0].trim() : null)
  // A decisive ruling and an explicit, validated change are enough to show the concession.
  const decisive=action==='异议'?result.sustained:result.support==='得到支持'
  const fromChange=decisive&&statedChange&&(action!=='追问'||currentBasis.length>0)
    ? {reason:result.reason,quote:text,concession:statedChange,basisCardIds:currentBasis}:null
  const breakthrough=groundedReversal??fromChange
  const reversal=target&&supported&&breakthrough
    ? {...breakthrough,target,concession:statedChange??breakthrough.concession}:null
  return {...result,playerClaim,opponentClaim,reversal,change:change?{...change,quote:changeQuote}:null,question:dialogueQuestion,sustained:action==='异议' && result.sustained,events,proposal:proposed}
}
