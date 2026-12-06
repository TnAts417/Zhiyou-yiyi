import {z} from 'zod'
import {modelJson,modelConfig,modelSignal,ModelError,serviceError} from '../../../lib/ai'
import {gameInput} from '../../../lib/game-input'
import {evidenceRecord} from '../../../lib/source-receipt'
import type {Game} from '../../../types'
import {acceptedReframe,reframeLabel,targetText} from '../../../lib/game'

const input = z.object({game:gameInput,finalView:z.string().trim().max(6000).default('')})
const list = z.array(z.string().min(1)).max(10)
const result = z.object({庭审摘要:z.string().min(1),双方共识:list,仍有分歧:list,条件化结论:list,待调查的问题:list})
const instructions = `你整理本次思辨庭审，根据实际记录撰写认知判决书。只总结庭审内容。玩家主动认输是本人选择的结案方式，不能由此推断观点改变或共识。不要把探索立场当作玩家真实信念。没有发言、举证、共识、逆转或深化问题就按实际记录表达。共识必须有双方明确表述。有已确认的个人情况时，指出哪些结论受其条件限制，区分玩家自述和AI推断，不替玩家作决定。只使用玩家真实提交的内容、使用过的证物和已作出的决定；收录不等于采纳。区分演示材料和真正来源；不要写不存在的作者或出处。按以下 JSON 结构返回简洁中文：{"庭审摘要":"本场实际过程","双方共识":[],"仍有分歧":[],"条件化结论":[],"待调查的问题":[]}。每个数组至多三条，没有可填项就返回空数组。暂时搁置的深化建议属于未决问题。正文直接对玩家说话，以证物标题引用材料，使用自然中文，不写程序字段、角色代码或数据编号。`

function verdictRecord(game:Game, finalView:string) {
  const titles = new Map(game.cards.map(card=>[card.id,card.title]))
  const roles:Record<string,string> = {user:'玩家',opponent:'对手律师',judge:'记录官'}
  // Earlier rulings can refer to evidence by its storage ID.
  const readable = (text:string)=>text.replace(/\bdemo-\d+\b/g,id=>titles.has(id)?'《'+titles.get(id)+'》':'演示证物')
  return {
    开庭辩题:game.lines[0]?.topic, 当前辩题:game.topic, 开庭立场:game.firstSide, 当前立场:game.side,
    开庭看法:game.initial, 结案看法:finalView, 本场情况:game.discussion,
    笔录:game.lines.map(l=>({轮次:l.round,辩题:l.topic,发言人:roles[l.speaker],发言:readable(l.text),目标论点:l.target ? l.evidence?.target.text??targetText(game,l.target) : undefined,裁定:l.assessment,出示证物:l.evidence?.cards.map(c=>c.title)??l.cardIds?.map(id=>titles.get(id)??id)})),
    实际举证:game.lines.filter(l=>l.cardIds?.length).map(l=>({说明:l.evidence?.explanation??l.text,目标:l.target?(l.evidence?.target.text??targetText(game,l.target)):undefined,
      证物:(l.evidence?.cards??game.cards.filter(c=>l.cardIds?.includes(c.id))).map(c=>({标题:c.title,来源:c.source==='demo'?'演示材料':c.source==='zhihu'?'知乎':'历史来源未核验',类型:c.type,读取范围:c.readScope,作者:c.author,更新日期:c.updatedAt,原文链接:c.url,材料:c.summary,查证来源:c.investigation?.sources.map(({card,quote})=>({标题:card.title,原文链接:card.url,支持片段:quote}))}))})),
    双方观点:game.claims.map(c=>({归属:roles[c.owner??'user'],观点:c.text,辩题:c.topic,争议:c.issue,状态:c.status,变更理由:c.reason})),
    探索印记:game.events.map(e=>({名称:e.name,轮次:e.round,理由:readable(e.reason)})),
    逆转突破:game.lines.flatMap(l=>l.reversal?[{行动:l.action,目标:l.reversal.target.text,理由:l.reversal.reason,依据:l.reversal.quote,让步:l.reversal.concession,证物:l.reversal.basisCardIds.map(id=>titles.get(id)??id)}]:[]),
    深化问题:game.history.map(h=>({原辩题:h.from,建议辩题:h.proposal.question,发现:h.proposal.discovery,依据:h.proposal.quote,玩家决定:reframeLabel(h.decision)}))
  }
}

function demoVerdict(game:Game, finalView:string) {
  const turns = game.lines.filter(l=>l.speaker==='user')
  const used = new Set(turns.flatMap(l=>l.cardIds??[]))
  const edited = game.claims.filter(c=>c.status!=='有效')
  const accepted = game.history.filter(h=>acceptedReframe(h.decision))
  const deferred = game.history.filter(h=>h.decision.includes('搁置')).map(h=>h.proposal.question)
  const lastClaim = game.claims.filter(c=>c.owner==='user' && c.status==='有效' && c.topic===game.topic).at(-1)
  const currentOpponent = game.claims.findLast(c=>c.owner==='opponent'&&c.status==='有效'&&c.topic===game.topic&&c.round===game.round)
  const conditions = turns.filter(l=>l.topic===game.topic && /只有|只要|如果|对于|取决于|前提是/.test(l.text) && !/[?？]/.test(l.text) && !l.text.startsWith('对「')).slice(-2)
  const summaries = [turns.length ? '你在本场留下了 '+turns.length+' 次发言，出示了 '+used.size+' 件证物。' : '你在开庭陈述后结束了探索，卷宗中尚无交叉质询。']
  if (edited.length) summaries.push('共有 '+edited.length+' 条观点留下变更记录。')
  if (accepted.length) summaries.push('你接受了问题重构，转而探索「'+game.topic+'」。')
  if (finalView) summaries.push('你在结案时写下：“'+finalView+'”')
  return {
    summary:summaries.join(''), commonGround:[],
    disagreements:turns.length && currentOpponent ? [
      ...(lastClaim?['你在当前辩题保留的观点：“'+lastClaim.text+'”']:[]),
      '对方最后提出：“'+currentOpponent.text+'”'
    ] : [],
    conditionalConclusions:conditions.map(l=>'你提出的条件性判断：“'+l.text+'”'),
    openQuestions:[...new Set([...deferred,...(game.question?[game.question]:[game.topic])])]
  }
}

export async function POST(request:Request) {
  const parsed = input.safeParse(await request.json().catch(()=>null))
  if (!parsed.success) return Response.json({error:'庭审记录不完整，请返回法庭后重试。'},{status:400})
  const {finalView} = parsed.data
  const game=evidenceRecord(parsed.data.game)
  const unverifiedEvidence=game.lines.flatMap((line,index)=>{
    const cards=line.evidence?.cards??game.cards.filter(card=>line.cardIds?.includes(card.id))
    return cards.some(card=>card.source==='unverified')?[index]:[]
  })
  const config=modelConfig()
  const ending=(game.conceded?'玩家主动认输，本案结案。':'')+(unverifiedEvidence.length?'部分历史证物来源未核验。':'')
  try {
    if (config.mode==='demo') {
      const draft=demoVerdict(game,finalView)
      return Response.json({...draft,summary:ending+draft.summary,mode:'模型演示',unverifiedEvidence})
    }
    const verdict = result.safeParse(await modelJson(instructions,verdictRecord(game,finalView),modelSignal(request.signal),config))
    if (!verdict.success) throw new ModelError('output')
    const v = verdict.data
    return Response.json({summary:ending+v.庭审摘要,commonGround:v.双方共识,disagreements:v.仍有分歧,conditionalConclusions:v.条件化结论,openQuestions:v.待调查的问题,mode:'真实模型',unverifiedEvidence})
  } catch(error) {
    return serviceError(error)
  }
}
