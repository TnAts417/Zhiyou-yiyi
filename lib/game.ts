import type {Claim, Game, Reply, Proposal} from '../types'
import {featuredCase, type CaseDefinition, type Side} from './case'

export const edits = ['修正','撤回','搁置']
export interface Move {action:string;text:string;target:string;replacement:string;cardIds:string[];id?:string}
export const emptyMove:Move = {action:'回应',text:'',target:'',replacement:'',cardIds:[]}

function version(game:Game, owner:'opponent'|'user', text:string, sourceLine:number, id=owner+'-'+sourceLine):Claim {
  return {id,owner,text,sourceLine,topic:game.topic,round:game.round,issue:game.issue,status:'有效'}
}

function sentences(text:string) {
  return (text.match(/[^。！？!?\n]+[。！？!?]?/g)??[]).map(sentence=>sentence.trim()).filter(Boolean)
}

export function claimQuote(source:string, quote:string) {
  if(!quote || /[？?]|(?:吗|呢)[。！!]*$|(?:^|[，,])\s*(?:怎么|如何|是否|凭什么|哪些)/.test(quote)
    || /^(?:我还没想好|我不知道|我不确定|请问|你好|谢谢|收到|好吧)[，。！!]*$/.test(quote)) return false
  return sentences(source).some(original=>
    !/[？?]$/.test(original) && (quote===original||quote===original.replace(/[。！!；;]$/,'')))
}

export function isStance(text:string) {
  const parts=sentences(text)
  return parts.length>0 && parts.every(part=>claimQuote(text,part))
}

export function explicitStance(text:string) {
  const choice=/^我(?:才|就|仍|会|更)?(?:支持|反对|主张|选择|倾向于|倾向(?!于)|赞成)(?!\s*(?:是否|能否|要不要|(?:先|再|要先)?(?:核实|确认|调查|查证|弄清|了解|问清)))\s*[^。！!\s]/
  const condition=/^[^，,「」“”]*?(?:只要|只有|如果|一旦|即使|若|除非)[^，,「」“”]+[，,]\s*/
  return sentences(text).find(sentence=>claimQuote(text,sentence)&&choice.test(sentence.replace(condition,'')))??null
}

export function findQuestion(text:string) {
  return text.match(/[^。！？!?\n]+[？?]/g)?.at(-1)?.trim() || null
}

export function openingClaim(text:string) {
  return (text.match(/[^。！？!?\n]+[。！!]/g)??[]).join('').trim()
}

function openIssue(game:Game,text:string,mode='预置开场') {
  const source=game.lines.length
  const claim=openingClaim(text)
  return {...game,question:findQuestion(text),
    claims:claim?[...game.claims,version(game,'opponent',claim,source)]:game.claims,
    lines:[...game.lines,{round:game.round,topic:game.topic,speaker:'opponent',text,mode}]}
}

export function begin(side:Side, initial:string, definition:CaseDefinition=featuredCase):Game {
  const issue=definition.issues[0]
  const game:Game={phase:'court',case:definition,topic:definition.question,issue:issue.title,issueIndex:0,
    side,firstSide:side,initial,round:1,lines:[],claims:[],cards:[],events:[],history:[],pending:null,emotion:'confident'}
  if(isStance(initial)) game.claims.push(version(game,'user',initial,-1,'initial'))
  return openIssue(game,issue.openings[side])
}

export function activeTargets(game:Game) {
  return game.claims.filter(c=>c.topic===game.topic && c.round===game.round && c.status==='有效').reverse()
}

export function opponentTargets(game:Game) {
  return activeTargets(game).filter(c=>c.owner==='opponent')
}

export function claimSource(game:Game,claim:Claim) {
  if (claim.sourceLine===-1) return claim.owner==='user'?game.initial:undefined
  const line=game.lines[claim.sourceLine??-1]
  return line?.speaker===claim.owner && line?.topic===claim.topic ? line?.text : undefined
}

export function targetText(game:Game,id:string) {
  const claim=game.claims.find(c=>c.id===id)
  const legacy=/^opponent-(\d+)$/.exec(id)
  const line=legacy?game.lines[Number(legacy[1])]:undefined
  return claim?.text ?? (line?.speaker==='opponent'?line.text:id)
}

/** Phase A stored line-index targets and only player claims. Keep their original references. */
export function restoreGame(game:Game):Game {
  if(game.question!==undefined) return game
  const migrated=new Map<string,Claim>()
  const claims=game.claims.map(c=>{
    const index=c.id==='initial'?-1:Number(/^claim-(\d+)$/.exec(c.id)?.[1])
    const line=game.lines[index]
    const source=index===-1?game.initial:line?.speaker==='user'?line.text:''
    const valid=!!source && (source===c.text&&isStance(c.text)
      || !!c.previousId&&source.endsWith('。新观点：'+c.text))
    const previous=c.previousId?migrated.get(c.previousId):undefined
    const round=previous?.round??(index===-1?1:line?.round)
    const opening=game.lines.find(l=>l.round===round&&l.topic===c.topic&&l.speaker==='opponent')
    const issue=game.case.issues.find(item=>item.openings[game.side]===opening?.text)?.title
    const restored:Claim={...c,owner:'user',round,issue:previous?.issue??issue,sourceLine:valid?index:undefined,
      status:c.status==='有效'&&!valid?'旧记录':c.status}
    migrated.set(c.id,restored)
    return restored
  })
  const firstByRound=new Set<number>()
  const openings=game.lines.flatMap((line,index)=>{
    if(line.speaker!=='opponent'||firstByRound.has(line.round)) return []
    firstByRound.add(line.round)
    const issue=game.case.issues.find(item=>item.openings[game.side]===line.text)
    const legacyReframe=line.topic!==game.case.question && game.history.some(h=>h.decision==='接受逆转'&&h.proposal.question===line.topic)
      && line.text==='就这个新问题，我们先选一个具体的升学和就业机会。哪些信息会改变你的判断？'
    const issueTitle=issue?.title??(legacyReframe?'新辩题的比较条件':undefined)
    const claim=openingClaim(line.text)
    return issueTitle&&claim?[version({...game,topic:line.topic,round:line.round,issue:issueTitle},'opponent',claim,index,'opening-'+index)]:[]
  })
  const latest=game.lines.findLast(line=>line.speaker==='opponent'&&line.topic===game.topic&&line.round===game.round)
  const definition=game.case.id===featuredCase.id?{...game.case,issues:game.case.issues.map(issue=>{
    const latestOpening=featuredCase.issues.find(item=>item.title===issue.title)
    return latestOpening && issue.openings.正方==='如果目标岗位接受本科生，是否可以先入行，再用真实工作检验方向？什么情况下你仍会建议先读研？'
      ? {...issue,openings:{...issue.openings,正方:latestOpening.openings.正方}}:issue
  })}:game.case
  return {...game,case:definition,claims:[...claims,...openings],question:findQuestion(latest?.text??'')}
}

export function finishOpening(game:Game,text:string,mode='来源未记录'):Game {
  return game.opening?openIssue({...game,opening:false,round:game.round+1},text,mode):game
}

export const acceptedReframe=(decision:string)=>['接受逆转','接受深化问题'].includes(decision)
export const reframeLabel=(decision:string)=>acceptedReframe(decision)?'接受深化问题':decision

export function advance(game:Game):Game {
  const issueIndex=game.issueIndex+1
  const issue=game.case.issues[issueIndex]
  if (game.phase!=='court' || !issue || game.topic!==game.case.question) return game
  return openIssue({...game,issue:issue.title,issueIndex,round:game.round+1,emotion:'confident'},issue.openings[game.side])
}

export function editClaim(game:Game,m:Move):Game {
  const original=game.claims.find(c=>c.id===m.target && c.owner==='user' && c.topic===game.topic && c.status==='有效')
  if (!original || !edits.includes(m.action) || (m.action==='修正' && !m.replacement.trim())) return game
  const claims=game.claims.map(c=>c===original?{...c,status:'已'+m.action,reason:m.text}:c)
  if (m.action==='修正') claims.push({...version({...game,round:original.round??game.round,issue:original.issue??game.issue},
    'user',m.replacement,game.lines.length),previousId:original.id})
  const detail='对「'+original.text+'」作出'+m.action+(m.text?'。理由：'+m.text:'')+(m.action==='修正'?'。新观点：'+m.replacement:'')
  const events=m.text && ['修正','撤回'].includes(m.action) && !game.events.some(e=>e.name==='自省者')
    ? [...game.events,{name:'自省者',round:game.round,reason:detail}] : game.events
  return {...game,claims,events,lines:[...game.lines,{round:game.round,topic:game.topic,speaker:'user',text:detail}]}
}

export function zhihuAttachment(game:Game,cardIds:string[]){
  return game.cards.find(card=>card.source==='zhihu'&&cardIds.includes(card.id)&&
    (card.url||card.investigation?.sources.some(ref=>ref.card.source==='zhihu'&&ref.card.url)))
}

export function applyMove(game:Game,m:Move,r:Reply):Game {
  if(m.id&&game.lines.some(line=>line.actionId===m.id))return game
  const {round,topic}=game
  const cardIds=m.cardIds
  const target=game.claims.find(c=>c.id===m.target)
  const evidence=cardIds.length&&target?{target,cards:game.cards.filter(c=>cardIds.includes(c.id)),explanation:m.text}:undefined
  const change=r.change
  const original=change&&game.claims.find(c=>c.id===change.target)
  const claims=game.claims.map(c=>c===original?{...c,status:change?.kind==='限定'?'已限定':'已撤回',reason:r.dialogue}:c)
  const index=game.lines.length
  if (r.playerClaim) claims.push(version(game,'user',r.playerClaim,index))
  if (r.opponentClaim) claims.push(version(game,'opponent',r.opponentClaim,index+2))
  if (change?.quote && original) claims.push({...version(game,'opponent',change.quote,index+2),previousId:original.id})
  const attached=zhihuAttachment(game,cardIds)
  const repeated=game.lines.some(line=>line.speaker==='user'&&line.topic===topic&&line.round===round
    &&line.action===m.action&&line.target===(m.target||undefined)&&line.text.trim()===m.text.trim()
    &&(line.cardIds??[]).length===cardIds.length&&cardIds.every(id=>line.cardIds?.includes(id)))
  const awards=(repeated?[]:[...new Set(r.events)]).filter(name=>!game.events.some(e=>e.name===name)
    && name!=='自省者' && (name!=='求证者'||attached))
  const action=m.action==='追问'?'追问了':'指出了'
  const statement=m.text.trim().replace(/\s+/g,' ')
  const detail=statement.length>120?statement.slice(0,120)+'…':statement
  const proposed=r.proposal?{...r.proposal,sourceLine:r.proposal.sourceLine??index}:null
  const pending=proposed&&proposed.question!==topic&&!game.history.some(h=>h.proposal.question===proposed.question||h.proposal.discovery===proposed.discovery)?proposed:game.pending
  const assessment={support:r.support,sustained:r.sustained,basisCardIds:r.basisCardIds}
  return {...game,claims,question:r.question??null,emotion:r.emotion,pending,
    events:[...game.events,...awards.map(name=>({name,round,reason:name==='求证者'&&attached?'你用《'+attached.title+'》说明「'+detail+'」。':'你'+action+'「'+detail+'」'}))],
    lines:[...game.lines,{round,topic,speaker:'user',text:m.text,cardIds,target:m.target||undefined,evidence,action:m.action,reversal:r.reversal??undefined,actionId:m.id??r.actionId,mode:r.mode},
      {round,topic,speaker:'judge',text:r.reason,assessment,mode:r.mode},{round,topic,speaker:'opponent',text:r.dialogue,mode:r.mode}]}
}

export function closeCase(game:Game,finalView:string,conceded:boolean):Game {
  return {...game,phase:'closing',finalView:finalView.trim(),
    conceded:(game.phase==='closing'?game.conceded:conceded)||undefined}
}

export function decide(game:Game,p:Proposal,decision:string,side=game.side):Game {
  const history=[...game.history,{proposal:p,from:game.topic,decision}]
  if (!acceptedReframe(decision)) return {...game,pending:null,history}
  return {...game,topic:p.question,side,issue:'新辩题的比较条件',opening:true,question:null,pending:null,history}
}
