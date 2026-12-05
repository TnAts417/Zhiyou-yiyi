import { z } from 'zod'
import {buildDebateContext,type Turn} from './debate-context'
import {judgePrompt,opponentPrompt} from './debate-prompts'
import {supportLevels} from '../types'
import {claimQuote,claimSource,findQuestion,isStance,opponentTargets} from './game'
import { modelJson, modelConfig, modelSignal, ModelError } from './ai'

export const actions = ['追问','异议','举证','回应'] as const
const eventName = z.enum(['发现者','求证者','自省者','开放思考者'])
const modelEvent=z.union([eventName,z.object({type:eventName}).transform(event=>event.type)])
const proposal = z.object({discovery:z.string().min(1).max(300), question:z.string().min(1).max(250), quote:z.string().min(1).max(6000)})
const ruling = z.object({
  reason:z.string().min(1).max(300), events:z.array(z.unknown()).catch([]).transform(events=>events.flatMap(event=>{
    const parsed=modelEvent.safeParse(event)
    return parsed.success?[parsed.data]:[]
  })), proposal:proposal.nullable(),
  support:z.enum(supportLevels),basisCardIds:z.array(z.string()),sustained:z.boolean()
})
const quote=z.string().trim().min(1).max(6000)
const reply = z.object({dialogue:z.string().trim().min(1).max(350), emotion:z.enum(['neutral','confident','surprised','thoughtful']),
  playerClaim:quote.nullable(),opponentClaim:quote.nullable(),question:quote.nullable(),
  change:z.object({target:quote,kind:z.enum(['限定','撤回']),quote:quote.nullable()}).nullable()})
const reframe = '在什么职业目标和培养条件下，读研比直接工作更值得？'

function demoTurn({game,action,text,cardIds,target}:Turn) {
  const cards=action==='举证'?game.cards.filter(card=>cardIds.includes(card.id)):[]
  const events:z.infer<typeof eventName>[]=[]
  const givesContext=/取决于|但|如果|条件|分别/.test(text)
  const usesCard=cards.some(c=>text.includes(c.title)||/材料|证物|访谈|反例|案例/.test(text))
  const discovery=action==='举证' && usesCard && givesContext
    && cards.some(c=>c.type==='反例') && /导师|课题|指导|反馈/.test(text)
    && /岗位|工作|就业|项目/.test(text) && game.topic===game.case.question
  const open=/无法判断|暂不判断|证据不足|不能确定/.test(text) && /需要|缺|样本|对照/.test(text)
  let reason='无需裁定 · 记录了你的理由。可以继续说明什么情况会改变这个判断。'
  let dialogue=game.side==='正方'
    ? '即使认可读研能带来成长，先工作也可能提供训练。选一个具体岗位，你会比较哪两种机会？'
    : '工作能带来实践机会。我想追问，哪些训练必须有持续反馈，第一份工作是否能提供？'
  let change:z.infer<typeof reply>['change']=null
  let sustained=false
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
    }
  }
  if(action==='举证'){
    reason=usesCard && givesContext
      ? '部分支持 · 这个模拟材料可用来讨论适用边界，还需要更多材料来判断这种情境有多常见。'
      : '暂无法判断 · 请具体指出材料中的细节，以及它怎样影响你所选论点。'
    dialogue='这个案例值得比较。你觉得它揭示的是一条路径的普遍问题，还是某个具体机会的培养条件？'
  }
  if(open)events.push('开放思考者')
  if(discovery){
    events.push('发现者')
    dialogue='两条路径都可能有高质量训练。就这份材料而言，我们还需要比较具体机会提供的反馈和项目责任。'
  }
  const comparison='比较两条路径时，可以分别核对实际任务、指导和反馈频率。'
  const opponentClaim=action==='回应'&&!opponentTargets(game).length&&!game.claims.some(c=>c.topic===game.topic&&c.text===comparison)
    ? comparison:null
  if(opponentClaim) dialogue=opponentClaim+'你现在最缺哪一项信息？'
  return {playerClaim:action==='回应'&&claimQuote(text,text)&&!/^(我还没想好|我不知道|请|你好|谢谢|同意|收到|好吧)/.test(text)?text:null,
    opponentClaim,question:findQuestion(dialogue),change,support:supportLevels.find(level=>reason.startsWith(level))??'无需裁定',basisCardIds:action==='举证'&&usesCard?cardIds:[],reason,dialogue,emotion:discovery?'surprised':'thoughtful',events,sustained,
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
  const context=buildDebateContext(input)
  let result: z.infer<typeof ruling> & z.infer<typeof reply>
  if (config.mode==='demo') result = demoTurn(input)
  else {
    const decision=await timed('裁判调用',async()=>{
      const parsed=ruling.safeParse(await modelJson(judgePrompt,context,signal,config))
      if(!parsed.success) throw new ModelError('output','judge_fields')
      const shown=[...context.current.evidence,...context.history.flatMap(item=>'evidence' in item ? item.evidence : [])]
      if(parsed.data.basisCardIds.some(id=>!shown.some(card=>card.id===id))) throw new ModelError('output','unknown_evidence')
      return parsed.data
    })
    const answer=await timed('对手调用',async()=>{
      const parsed=reply.safeParse(await modelJson(opponentPrompt,{...context,assessment:decision},signal,config))
      if(!parsed.success) throw new ModelError('output','opponent_fields')
      return parsed.data
    })
    result={...decision,...answer}
  }
  const validated=await timed('结果校验',()=>validateResult(input,result))
  return {...validated,mode:config.mode==='demo'?'模型演示':'真实模型'}
}

function validateResult(input:Turn,result:z.infer<typeof ruling>&z.infer<typeof reply>) {
  const {game,text,action}=input
  const {question,change,dialogue}=result
  const sourcedOpponentClaim=result.opponentClaim?opponentQuote(dialogue,result.opponentClaim):null
  const extracted=result.playerClaim
  const hesitation=extracted && /^(?:我还没想好|我不知道|我不确定|我还没有结论)[。！!]*$/.test(extracted)
  const playerClaim=hesitation&&text.includes(extracted)?null:extracted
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
  const changeQuote=change?.quote?opponentQuote(dialogue,change.quote):null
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
    .filter(name=>name!=='求证者' || (action==='举证' && game.cards.some(c=>input.cardIds.includes(c.id) && c.source!=='demo' && !!c.url && /^https?:\/\//.test(c.url))))
    .filter(name=>name!=='自省者' || ['修正','撤回'].includes(action))
  const p = result.proposal
  if(p && !text.includes(p.quote)) throw new ModelError('output','proposal_quote')
  const proposed = p && normalized(p.question)!==normalized(game.topic)
    && !game.history.some(h=>normalized(h.proposal.question)===normalized(p.question) || h.proposal.quote===p.quote) ? p : null
  return {...result,playerClaim,opponentClaim,change:change?{...change,quote:changeQuote}:null,question:dialogueQuestion,sustained:action==='异议' && result.sustained,events,proposal:proposed}
}
