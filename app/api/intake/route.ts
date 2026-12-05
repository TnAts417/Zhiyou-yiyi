import {z} from 'zod'
import {modelConfig,modelJson,modelSignal,ModelError,serviceError} from '../../../lib/ai'
import {searchTopic,ZhihuSearchError} from '../../../lib/zhihu'
import {openingClaim,findQuestion} from '../../../lib/game'
import type {IntakeResult,IntakeSearch} from '../../../lib/intake-types'
import {caseNamingPrompt,namingStyles} from '../../../lib/case-naming'

const input=z.object({
  topic:z.string().trim().min(1).max(300),personal:z.string().trim().max(1200).default(''),
  clarification:z.string().trim().max(1000).default('')
})
const text=(max:number)=>z.string().trim().min(1).max(max)
const direction=text(100)
const analysis=z.discriminatedUnion('status',[
  z.object({
    status:z.literal('ready'),question:text(300),background:text(600),
    naming:z.object({
      candidates:z.array(z.object({title:text(24),imagery:text(120),style:z.enum(namingStyles)})).length(5),
      recommended:z.number().int().min(1).max(5),
      reason:text(120)
    }),
    summary:z.string().trim().max(400),inference:z.string().trim().max(400),
    directions:z.array(z.unknown()).catch([]).transform(items=>{
      const valid=items.flatMap(item=>{
        const parsed=direction.safeParse(item)
        return parsed.success?[parsed.data]:[]
      })
      return [...new Set(valid)].slice(0,3)
    }),
    positions:z.array(z.object({label:text(80),summary:text(400),conditions:text(300),sources:z.array(z.number().int().positive()).max(4)})).length(2),
    issues:z.array(z.object({title:text(100),pro:text(350),con:text(350)})).min(1).max(4)
  }),
  z.object({
    status:z.enum(['needs_clarification','insufficient_material','not_suitable']),reason:text(400),next:text(400)
  })
])
const prompt=`你是思辨游戏的开庭助手。优先围绕原题找到有意义的比较，允许两方分别提出不同选择或条件，不机械对立。区分玩家原话、实际知乎搜索摘录、AI推断。材料不对称、题目个人化或未填写个人情况都不是拒绝理由。不得虚构来源，不替玩家作决定。
材料和题意足以支持初步讨论时返回 JSON：
{"status":"ready","question":"待玩家确认且忠于原意的题目","background":"讨论背景","naming":{"candidates":[{"title":"案件名称","imagery":"命名意象","style":"命运困境型"}],"recommended":1,"reason":"一句推荐理由"},"summary":"玩家已明确给出的情况，没有则空串","inference":"待确认的条件性推断，没有则空串","directions":["短检索方向"],"positions":[{"label":"第一方","summary":"主张及理由","conditions":"成立条件","sources":[1]},{"label":"第二方","summary":"主张及理由","conditions":"成立条件","sources":[]}],"issues":[{"title":"主要争点","pro":"第一方的完整陈述。一个问题？","con":"第二方的完整陈述。一个问题？"}]}。
${caseNamingPrompt}
directions 是可选的调查建议。能给出时返回 1 到 3 条相关的检索词或短语，每条不超过 100 字；没有合适建议时返回空数组。
sources 用输入中的数字编号，双方至少有一条真实来源。陈述和问题分为两句，先写带句号的可引用论点，再问一条带问号的问题。争点、开场和调查方向可结合玩家情况，避免将推断写成玩家事实。用简洁中文。
其他情况从以下三种格式中选一种，字段名固定为 status、reason、next，按玩家的输入改写示例内容：
{"status":"needs_clarification","reason":"还不清楚要比较哪些选项。","next":"你在考虑哪两个选择？"}
{"status":"insufficient_material","reason":"目前缺少与所给选择有关的记录。","next":"可缩小范围到一个行业，再检索岗位案例。"}
{"status":"not_suitable","reason":"现有输入是明确的事实问答。","next":"可以改问在什么情境下采用不同做法。"}
即使没有检索结果，也可优先给出必要澄清或说明为什么不构成争议。`

export async function POST(request:Request) {
  const parsed=input.safeParse(await request.json().catch(()=>null))
  if(!parsed.success) return Response.json({error:'请输入要讨论的议题，并检查输入长度。'},{status:400})
  const {topic,personal,clarification}=parsed.data
  const signal=modelSignal(request.signal)
  const config=modelConfig()
  const query=topic.slice(0,160)
  let search:IntakeSearch|undefined
  try{
    if(config.mode!=='ready') throw new ModelError('config')
    const cards=await searchTopic(query,topic,signal)
    search={query,cards}
    const result=analysis.safeParse(await modelJson(prompt,{topic,personal,clarification,
      sources:cards.map((card,index)=>({number:index+1,title:card.title,excerpt:card.excerpt}))
    },signal,config,{reasoningEffort:'low'}))
    if(!result.success){
      console.warn({stage:'开庭分析校验',fields:result.error.issues.map(issue=>issue.path.join('.')||'root')})
      throw new ModelError('output','intake_fields')
    }
    const draft=result.data
    if(draft.status!=='ready') return Response.json({...draft,search} satisfies IntakeResult)
    if(!cards.length) return Response.json({
      status:'insufficient_material',reason:'这次没有找到可用于开庭的知乎材料。',
      next:'可以缩小题目范围或换一种表述后再试。',search
    } satisfies IntakeResult)
    const positions=draft.positions.map(position=>({
      conditions:position.conditions,
      cardIds:[...new Set(position.sources.map(number=>cards[number-1]?.id).filter(Boolean))]
    }))
    if(!positions.some(position=>position.cardIds.length)
      || draft.issues.some(issue=>[issue.pro,issue.con].some(line=>!openingClaim(line)||!findQuestion(line)))){
      throw new ModelError('output','intake_references_or_opening')
    }
    return Response.json({
      status:'ready',search,positions,
      naming:{...draft.naming,candidates:draft.naming.candidates.map(candidate=>({...candidate,subtitle:topic}))},
      discussion:{topic,personal,clarification,summary:draft.summary,inference:draft.inference,directions:draft.directions},
      definition:{id:'custom-'+crypto.randomUUID(),title:draft.naming.candidates[draft.naming.recommended-1].title,question:draft.question,background:draft.background,
        positions:draft.positions.map((position,index)=>({id:index?'con':'pro',label:position.label,summary:position.summary})),
        issues:draft.issues.map(issue=>({title:issue.title,openings:{正方:issue.con,反方:issue.pro}}))}
    } satisfies IntakeResult)
  }catch(error){
    const failure=error instanceof ZhihuSearchError?Response.json({error:error.message},{status:error.status}):serviceError(error)
    const detail=await failure.json()
    return Response.json({...detail,search:search??(error instanceof ZhihuSearchError?{query,cards:[],error:error.message}:undefined)},{status:failure.status})
  }
}
