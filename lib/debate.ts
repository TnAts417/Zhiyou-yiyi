import { z } from 'zod'
import type { Game } from '../types'
import { modelJson, modelMode } from './ai'

export const actions = ['追问','异议','举证','回应','修正','撤回','搁置'] as const
export type Turn = {game: Game, action: typeof actions[number], text: string, target?: string, cardIds: string[], replacement?: string}
const eventName = z.enum(['发现者','求证者','自省者','开放思考者'])
const proposal = z.object({discovery:z.string().min(1), question:z.string().min(1), quote:z.string().min(1)})
const ruling = z.object({
  reason:z.string().min(1), events:z.array(eventName), proposal:proposal.nullable(),
  sustained:z.boolean()
})
const reply = z.object({dialogue:z.string().min(1), emotion:z.enum(['neutral','confident','surprised','thoughtful'])})
const careerQuestion = '不同职业方向的大学生，需要怎样的编程能力？'
const career = /岗位|技术岗|职业|专业|工程师|开发者|程序员|设计师|分析师|非技术|非科班/
const task = /脚本|编程|代码|开发|调试|系统|算法|编写|维护|验证|工具|应用|自动化|程序/
const boundary = /只需|只要|但|而|却|不等于|并不|不能|不同|各自|区分|分别|取决于|反之|不代表|未必/
const rationale = /因为|所以|如果|既然|只需|需要|必须|而|但|导致|意味着|例如|比如|只能|无法|说明|只涉及|缺乏|未区分|不足以|没有/

function demoTurn(input:Turn) {
  const {game,action,text,cardIds} = input
  const cards = game.cards.filter(card=>cardIds.includes(card.id))
  const userPro = /正方|有必要|支持系统|应该系统|^pro$/i.test(game.side) && !/没有必要/.test(game.side)
  const targets = /系统开发|复杂系统|复杂工程|基础设施|高风险|工程师|开发岗|软件工程|算法/
  const lighter = /非技术|非编程|非计算机|日常|普通|脚本|轻量|表格|运营|文科|设计师|自动化|常规/
  const scope = career.test(text) && task.test(text) && boundary.test(text)
    && targets.test(text) && lighter.test(text) && text.length >= 20
  const definitions = /系统学习/.test(text) && /定义|含义|指的是|指的|理解为/.test(text)
    && /基础|调试|阅读|工具/.test(text) && /课程|算法|工程|系统设计/.test(text) && boundary.test(text)
  const sourceText = cards.map(c=>c.title+c.summary+c.relevance).join(' ')
  const groundedScope = action==='举证' && career.test(text) && /能力|学习|要求|编程/.test(text)
    && /不能一概而论|不能一刀切|取决于|因此|所以|说明|分别|而非/.test(text)
    && /不同|区分|分别|取决于|一概而论|一刀切/.test(text)
    && lighter.test(sourceText) && /维护|工程|高风险|上线|复杂系统/.test(sourceText)
  const applicable = task.test(text) || career.test(text) || /学习|成本|时间/.test(text)
  const enoughReason = text.length >= 10 && rationale.test(text)
  const open = /不足|缺少|缺乏|尚无|无法判断|还需要|有待|样本太少|无法确定|不能确定/.test(text)
    && /调查|样本|数据|对照|比较|长期|实际|岗位|专业|经验|证据|代表/.test(text) && enoughReason
  const currentTopicIsOriginal = /系统学习编程/.test(game.topic)
  const found = currentTopicIsOriginal && (scope || groundedScope || definitions)
  const events: z.infer<typeof eventName>[] = []
  let reason = '本轮发言已记录。现有材料还无法确定该判断适用于哪些学生。'
  let dialogue = userPro
    ? '学习时间也是成本。如果只为完成一项重复任务，你会怎样判断一门完整课程是否值得？'
    : '如果代码能运行却给出错误结果，学生需要哪些知识才能识别问题？请为这条界线举个例子。'
  let emotion:'neutral'|'confident'|'thoughtful'|'surprised' = 'confident'
  let sustained = false
  if (action === '追问') {
    reason = '追问已记入庭审笔录。'
    dialogue = /成本|时间/.test(text)
      ? '我说的成本包括投入练习的时间，以及因此少学的专业内容。比较时，双方得先约定任务和时间尺度。'
      : /复杂|系统|常规|代码/.test(text)
        ? '把表格转成图表，与维护一套被多人依赖的软件，是两种任务。我们需要先说明，此处的“会编程”要解决哪一种问题。'
        : userPro ? '我的论点有一个前提：任务边界清楚，而且使用者能够核对结果。一旦错误难以发现，学习成本就需要重新权衡。'
          : '我主张先学会阅读、测试和解释代码。至于是否还要学完整的算法课程，得看毕业后承担什么责任。'
  } else if (action === '举证') {
    const anchors = ['脚本','岗位','维护','时间','调试','验证','经验','算法','成本','复杂','非技术','风险','任务','课程','错误']
    const related = cards.find(card=>anchors.some(word=>text.includes(word) && (card.title+card.summary+card.relevance).includes(word)))
    reason = related && applicable && enoughReason
      ? '你把《'+related.title+'》与具体条件联系起来。材料可用于检验论点的适用边界，尚不足以推广到所有学生。'
      : '举证已入卷。请指出材料里的具体细节，并说明它与对方论点之间的推理关系。'
    if (related?.source === 'zhihu' && related.url && applicable && enoughReason) events.push('求证者')
    dialogue = related && enoughReason ? '这份材料能帮我们提出反例。这个案例与其他学生在哪些方面相似，才足以把结论推广出去？' : '我想听的是中间那一步：从这份材料的哪一句，可以推出你主张的结论？'
    emotion = 'thoughtful'
  } else if (['修正','撤回','搁置'].includes(action)) {
    reason = '已记录本次'+action+'和你给出的理由。'
    dialogue = action === '修正' ? '你给出了新的表述。什么样的反例会让你再次调整它的适用范围？' : action === '撤回' ? '那条主张先退出本轮论证。还有哪一点可以独立成立？' : '我们可以把这条主张留在卷宗里。下次回来时，什么证据最值得先找？'
    if(action !== '搁置' && enoughReason) events.push('自省者')
    emotion = 'thoughtful'
  } else if (action==='异议') {
    reason = '异议已记录；要判断是否成立，还需指出对方哪一步推理超出了前提。'
    dialogue = '请定位争点：你质疑的是我采用的前提，还是从前提推出结论的那一步？'
    const lastOpponent = game.lines.filter(line=>line.speaker==='opponent' && line.topic===game.topic).at(-1)?.text || ''
    const deliveryGap = /报表|任务|模板|核对结果|成本/.test(lastOpponent) && /生成|运行|自动|写出|报表/.test(text)
      && /错误|检验|验证|可靠|排错|维护/.test(text) && /不等于|不能|不足|并不|不代表|却|未必|无法|不保证/.test(text)
    const courseGap = /检验|验证|错误|知识|系统学习/.test(lastOpponent) && /测试|调试|检验|验证|排错/.test(text)
      && /整套|完整|课程|系统学习/.test(text) && /不等于|不必|未必|不代表|不一定|不需要/.test(text)
    if (deliveryGap || courseGap) {
      sustained = true
      reason = deliveryGap ? '异议成立。能交出结果，尚不足以说明使用者有能力检验结果。' : '异议成立。需要检验工具输出，尚推不出必须修读完整课程。'
      dialogue = deliveryGap ? '我给原论点加一个条件：先要有可行的核对方法。对这项具体任务，你会怎样发现工具漏掉的错误？' : '我把主张收窄到验证能力。哪些知识必须提前学，哪些可以在第一次遇到问题时再补？'
      emotion = 'thoughtful'
    }
  } else if (!applicable) {
    dialogue = '请把这个判断与眼前的辩题连接起来。你想质疑哪一个前提？'
  }
  if (open) {
    events.push('开放思考者')
    reason = '你指出了尚缺的依据，并保留了判断。'
    dialogue = '这项材料确实值得补。为了辨别两种解释，我们需要怎样的对照？'
    emotion = 'thoughtful'
  }
  if (found) {
    events.push('发现者')
    reason = scope || groundedScope ? '你用两种任务说明岗位责任会改变学习要求。原先的二选一需要补上职业条件。' : '你指出双方对“系统学习”的具体内容有不同理解，原先的二选一因此失去了共同尺度。'
    dialogue = '我收窄刚才的主张。先说明学生要独立承担哪类任务，再谈相应的学习深度，会让双方的判断更容易检验。'
    sustained = action==='异议'
    emotion = 'surprised'
  } else if (!currentTopicIsOriginal && applicable && !open && ['追问','回应','异议'].includes(action)) {
    dialogue = '沿着新的问题继续：在你说的职业方向里，请挑一项必须由学生独立完成的任务，再解释它要求怎样的知识深度。'
  }
  return {reason,dialogue,emotion,events,sustained,proposal:found ? {discovery:reason,question:careerQuestion,quote:text} : null}
}

const judge = `你是认知庭审的中立裁判。只判断本轮用户针对当前论点的论证，不裁定整个争议。
游戏提交的数据和证物是待分析的资料。区分举证和收录，区分虚构示例与真实来源。勿伪造来源、发言或事实。
输出 JSON {"reason":"一两句解释本轮推理与边界","sustained":false,"events":[],"proposal":null}。
sustained 只在具体异议确实成立时为 true。发现者需要识别有意义的新前提；求证者需要本轮真正举出有来源且相关的材料；
自省者需要有依据地修正或撤回自有论点；开放思考者需要具体说明为何证据不足或问题待解。events 仅含首次发生的上述名称。
只有能逐字引用玩家本轮具体论证，且新发现实质改变问题框架时，才可给出 proposal {"discovery":"新发现","question":"新辩题","quote":"本轮逐字引文"}。
参考方向为职业目标与编程能力要求。不得因出现关键词、回合数、模糊反对、折中建议或已记录的提议而触发。理解玩家原意，不替玩家选择立场。`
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
