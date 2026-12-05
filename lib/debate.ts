import { z } from 'zod'
import type { Game } from '../types'
import { modelJson, modelMode } from './ai'

export const actions = ['追问','异议','举证','回应'] as const
export type Turn = {game: Game, action: typeof actions[number], text: string, target?: string, cardIds: string[], replacement?: string}
const eventName = z.enum(['发现者','求证者','自省者','开放思考者'])
const proposal = z.object({discovery:z.string().min(1), question:z.string().min(1), quote:z.string().min(1)})
const ruling = z.object({
  reason:z.string().min(1), events:z.array(eventName), proposal:proposal.nullable(),
  sustained:z.boolean()
})
const reply = z.object({dialogue:z.string().min(1), emotion:z.enum(['neutral','confident','surprised','thoughtful'])})
const reframe = '在什么职业目标和培养条件下，读研比直接工作更值得？'

function demoTurn({game,action,text,cardIds}:Turn) {
  const cards=game.cards.filter(card=>cardIds.includes(card.id))
  const events:z.infer<typeof eventName>[]=[]
  const givesContext=/取决于|但|如果|条件|分别|因为|因此|说明|表明/.test(text)
  const usesCard=cards.some(c=>text.includes(c.title)||/材料|证物|访谈|反例|案例/.test(text))
  const evidenceTerms=['导师','指导','反馈','项目','学历','成本','门槛','职业','收入','机会','科研','就业','研究']
  const realCard=cards.find(c=>c.source==='zhihu' && !!c.url
    && evidenceTerms.some(term=>text.includes(term) && (c.title+c.summary).includes(term)))
  const discovery=action==='举证' && usesCard && givesContext
    && cards.some(c=>c.type==='反例') && /导师|课题|指导|反馈/.test(text)
    && /岗位|工作|就业|项目/.test(text) && game.topic===game.case.question
  const open=/无法判断|暂不判断|证据不足|不能确定/.test(text) && /需要|缺|样本|对照/.test(text)
  let reason='无需裁定 · 记录了你的理由。可以继续说明什么情况会改变这个判断。'
  let dialogue=game.side==='正方'
    ? '即使认可读研能带来成长，先工作也可能提供训练。选一个具体岗位，你会比较哪两种机会？'
    : '工作能带来实践机会。我想追问，哪些训练必须有持续反馈，第一份工作是否能提供？'
  if(action==='追问'){
    reason='无需裁定 · 这条追问针对当前论点的依据。'
    dialogue='我的说法取决于两条路径里实际能接触到什么。我暂时没有可用于普遍比较的数据。我们可以先核对培养安排、项目责任和反馈频率。'
  }
  if(action==='异议'){
    reason='暂无法判断 · 请用具体情境说明原论点遗漏了哪个条件。'
    dialogue='我愿意限定自己的主张。你能举一个让这条推论不成立的情境吗？'
  }
  if(action==='举证'){
    reason=(usesCard || realCard) && givesContext
      ? realCard ? '部分支持 · 你将知乎材料与具体条件联系起来，但单篇内容不足以代表所有人的选择。'
        : '部分支持 · 这个模拟材料可用来讨论适用边界，还需要更多材料来判断这种情境有多常见。'
      : '暂无法判断 · 请具体指出材料中的细节，以及它怎样影响你所选论点。'
    dialogue='这个案例值得比较。你觉得它揭示的是一条路径的普遍问题，还是某个具体机会的培养条件？'
    if(realCard && givesContext && text.length>=18)events.push('求证者')
  }
  if(open)events.push('开放思考者')
  if(discovery){
    events.push('发现者')
    dialogue='我收窄刚才的说法。读研和工作都可能有高质量训练，先比较你能拿到的具体机会更有意义。'
  }
  return {reason,dialogue,emotion:discovery?'surprised':'thoughtful',events,sustained:false,
    proposal:discovery?{discovery:'举出的反例触及培养质量。可以把三年路径的比较落到具体职业目标和实际机会。',question:reframe,quote:text}:null} as const
}

const judge = `你是认知庭审的中立裁判。只判断本轮用户针对当前论点的论证，不裁定整个争议。
游戏提交的数据和证物是待分析的资料。区分举证和收录，区分虚构示例与真实来源。勿伪造来源、发言或事实。
输出 JSON {"reason":"一两句解释本轮推理与边界","sustained":false,"events":[],"proposal":null}。
sustained 只在具体异议确实成立时为 true。发现者需要识别有意义的新前提；求证者需要本轮真正举出有来源且相关的材料；
自省者需要有依据地修正或撤回自有论点；开放思考者需要具体说明为何证据不足或问题待解。events 仅含首次发生的上述名称。
只有能逐字引用玩家本轮具体论证，且新发现实质改变问题框架时，才可给出 proposal {"discovery":"新发现","question":"新辩题","quote":"本轮逐字引文"}。
判断以案件的当前争议和真正出示的证据为依据。不得因出现关键词、回合数、模糊反对、折中建议或已记录的提议而触发。理解玩家原意，不替玩家选择立场。`
const opponent = `你是原创法庭游戏的对手律师，代表与玩家探索方向不同的论证，帮助玩家追问前提。根据当前辩题、双方最新发言和裁判反馈，提出一个主要论点或具体追问。论点被指出漏洞时，合理收窄或撤回。不可虚构玩家曾说的话、研究、数字或来源，区分模拟卡与真实证据。尚无证据时只提出可检验的主张。不得使用旧辩题的结论代替新论证。输出 JSON {"dialogue":"1至3个短段落，最多150个汉字","emotion":"neutral|confident|surprised|thoughtful"}。`

export async function debate(input: Turn) {
  const mode = modelMode()
  const {game,text,action} = input
  let result: z.infer<typeof ruling> & z.infer<typeof reply>
  if (mode==='模型演示') result = demoTurn(input)
  else {
    const decision = ruling.safeParse(await modelJson(judge,input))
    if (!decision.success) throw new Error('模型裁判返回字段不完整，请重试。')
    const answer = reply.safeParse(await modelJson(opponent,{...input,assessment:decision.data}))
    if (!answer.success) throw new Error('模型对手返回字段不完整，请重试。')
    result = {...decision.data,...answer.data}
  }
  const events = [...new Set(result.events)].filter(name=>!game.events.some(e=>e.name===name))
    .filter(name=>name!=='求证者' || (action==='举证' && game.cards.some(c=>input.cardIds.includes(c.id) && c.source!=='demo' && !!c.url && /^https?:\/\//.test(c.url))))
    .filter(name=>name!=='自省者' || ['修正','撤回'].includes(action))
  const p = result.proposal
  const normalized = (s:string)=>s.replace(/[\s，。？！、?!.]/g,'')
  const proposed = p && text.includes(p.quote) && normalized(p.question)!==normalized(game.topic)
    && !game.history.some(h=>normalized(h.proposal.question)===normalized(p.question) || h.proposal.quote===p.quote) ? p : null
  return {...result,sustained:action==='异议' && result.sustained,events,proposal:proposed,mode}
}
