import type {Game,Line,Card,Claim} from '../types'
import {acceptedReframe,activeTargets} from './game'

type ExchangeLine=Pick<Line,'speaker'|'text'|'round'|'topic'|'target'|'cardIds'|'assessment'>

export const contextLimit=16000
export class ContextTooLong extends Error {
  constructor(){super('本次庭审输入过长，请缩短发言或减少证物。')}
}

export interface Turn {
  game:Game; action:string; text:string; target?:string; cardIds:string[]
}

function followupReferences(game:Game,text:string) {
  const previous=game.history.findLast(item=>acceptedReframe(item.decision))
  if(!previous || previous.proposal.question!==game.topic) return []
  const oldLines=game.lines.filter(line=>line.topic===previous.from)
  const condition=/你.{0,8}(?:说|提).{0,8}(?:条件|前提)|(?:那个|这个)(?:条件|前提)/.test(text)
  const attachment=/(?:上[一个]?[题轮回]|刚才|之前|那张|那份|那条|那段).{0,10}(?:证物|证据|材料|证言|张证|份证)|(?:那张|那份)证/.test(text)
  const revision=/(?:改|修正|修改).{0,8}(?:之前|以前|前).{0,8}(?:说|那句|观点|主张)|(?:原来的|旧版)观点/.test(text)
  const ambiguous=!condition&&!attachment&&!revision&&/^(?:那[么，, ]*)?(?:刚才|之前|上一题)(?:说的)?(?:那个|那条|那句|那份)/.test(text)
  const disambiguating=/^(?:我)?(?:指|说)(?:的)?是/.test(text)
  if(!condition&&!attachment&&!revision&&!ambiguous&&!disambiguating) return []

  const topic=previous.from
  const priorCondition=oldLines.findLast(line=>line.speaker==='opponent'&&/条件|前提|只要|取决于|如果|(?:才能|才会)/.test(line.text))
  const priorEvidence=oldLines.findLast(line=>line.evidence?.cards.length)?.evidence
  const newerClaim=game.claims.findLast(claim=>claim.topic===topic&&claim.owner==='user'&&claim.previousId)
  const oldClaim=newerClaim&&game.claims.find(claim=>claim.id===newerClaim.previousId&&claim.topic===topic)
  // A player can answer the clarification by naming the material or past statement.
  const names=(value:string)=>disambiguating&&text.includes(value.replace(/[。！？]$/, ''))
  return [
    (condition||ambiguous||(priorCondition&&names(priorCondition.text)))&&priorCondition&&{kind:'对席原话',topic,text:priorCondition.text},
    (attachment||ambiguous||priorEvidence?.cards.some(card=>names(card.title)))&&priorEvidence&&{kind:'历史举证',topic,target:priorEvidence.target.text,
      explanation:priorEvidence.explanation,cards:priorEvidence.cards.map(({title,summary,excerpt,limitation})=>({title,summary,excerpt,limitation}))},
    (revision||ambiguous||(oldClaim&&names(oldClaim.text)))&&oldClaim&&{kind:'修正前的玩家观点',topic,text:oldClaim.text,replacement:newerClaim.text},
  ].filter(item=>!!item)
}

// The browser keeps the full case for committing the turn and rendering the verdict.
export function debateRequest({game,action,text,target,cardIds}:Turn):Turn {
  const previous=game.history.findLast(item=>acceptedReframe(item.decision))
  const recallPrevious=followupReferences(game,text).length>0
  const retainedSourceLines=new Set(game.claims.filter(claim=>
    claim.topic===game.topic&&claim.round===game.round&&claim.owner==='opponent'&&claim.status==='有效'
  ).map(claim=>claim.sourceLine))
  const indices=new Map<number,number>()
  const requiredCards=new Set(cardIds)
  const lines:Line[]=[]
  game.lines.forEach((line,index)=>{
    const current=line.topic===game.topic&&line.round===game.round
    const recalled=line.topic!==game.topic&&(text.includes(line.topic)||recallPrevious&&line.topic===previous?.from)
    if(!current&&!recalled&&!retainedSourceLines.has(index)) return
    if(!line.evidence&&current) line.cardIds?.forEach(id=>requiredCards.add(id))
    const {reversal:_,...record}=line
    indices.set(index,lines.length)
    lines.push(record)
  })
  const claims=game.claims.filter(claim=>claim.topic===game.topic||recallPrevious&&claim.topic===previous?.from)
    .map(claim=>({...claim,sourceLine:claim.sourceLine===-1?-1:indices.get(claim.sourceLine??-1)}))
  const {verdict:_,...record}=game
  return {action,text,target,cardIds,game:{...record,lines,claims,cards:game.cards.filter(card=>requiredCards.has(card.id))}}
}

export function buildDebateContext({game,action,text,target,cardIds}:Turn,clarificationOnly=false) {
  const evidence=game.cards.filter(card=>cardIds.includes(card.id))
  const context={
    topic:game.topic,issue:game.issue,round:game.round,discussion:game.discussion,
    positions:{player:game.side,opponent:game.side==='正方'?'反方':'正方'},
    current:{action,text,target:activeTargets(game).find(claim=>claim.id===target),question:game.question??null,evidence},
    references:[] as ReturnType<typeof followupReferences>,
    processed:[] as {topic:string;question:string;decision:string}[],
    history:[] as ({lines:ExchangeLine[];evidence:Card[]}|{claim:Claim})[],
  }
  let remaining=contextLimit-JSON.stringify(context).length
  if(remaining<0) throw new ContextTooLong()
  for(const reference of followupReferences(game,text)) {
    const size=JSON.stringify(reference).length+(context.references.length?1:0)
    if(size>remaining) continue
    context.references.push(reference)
    remaining-=size
  }
  let decisionsRemaining=Math.min(remaining,1000)
  for(const item of (clarificationOnly?[]:[...game.history].reverse())) {
    const decision={topic:item.from,question:item.proposal.question,decision:item.decision}
    const size=JSON.stringify(decision).length+(context.processed.length?1:0)
    if(size>decisionsRemaining) continue
    context.processed.push(decision)
    decisionsRemaining-=size
    remaining-=size
  }
  const exchanges:typeof game.lines[]=[]
  for(const line of game.lines) {
    if(line.speaker==='user'||!exchanges.length||exchanges.at(-1)?.[0].round!==line.round||exchanges.at(-1)?.[0].topic!==line.topic) exchanges.push([])
    exchanges.at(-1)!.push(line)
  }
  const recent=exchanges.reverse().filter(lines=>lines[0].topic===game.topic && lines[0].round===game.round)
  const relevant=game.claims.filter(c=>c.topic===game.topic&&c.round===game.round).reverse()
  const recalled=exchanges.filter(lines=>lines[0].topic!==game.topic && text.includes(lines[0].topic))
  const project=(lines:Line[])=>lines.map(({speaker,text,round,topic,target,cardIds,assessment})=>
    ({speaker,text,round,topic,target,cardIds,assessment}))
  const exchangesForModel=(clarificationOnly?recent.slice(0,2):recent).map(lines=>({lines:project(lines),
    evidence:clarificationOnly?[]:lines.flatMap(l=>l.evidence?.cards??game.cards.filter(c=>l.cardIds?.includes(c.id)))}))
  const candidates=clarificationOnly?exchangesForModel:[
    ...exchangesForModel.slice(0,2),
    ...relevant.filter(c=>c.status!=='有效'||c.previousId).map(claim=>({claim})),
    ...exchangesForModel.slice(2),
    ...recalled.map(lines=>({lines:project(lines),evidence:[]})),
    ...relevant.filter(c=>c.status==='有效'&&!c.previousId).map(claim=>({claim})),
  ]
  for(const item of candidates) {
    const size=JSON.stringify(item).length+(context.history.length?1:0)
    if(size>remaining) continue
    context.history.push(item)
    remaining-=size
  }
  return context
}
