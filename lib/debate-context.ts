import type {Game,Line,Card,Claim} from '../types'
import {activeTargets} from './game'

type ExchangeLine=Pick<Line,'speaker'|'text'|'round'|'topic'|'target'|'cardIds'|'assessment'>

export const contextLimit=16000
export class ContextTooLong extends Error {
  constructor(){super('本次庭审输入过长，请缩短发言或减少证物。')}
}

export interface Turn {
  game:Game; action:string; text:string; target?:string; cardIds:string[]
}

export function buildDebateContext({game,action,text,target,cardIds}:Turn,clarificationOnly=false) {
  const evidence=game.cards.filter(card=>cardIds.includes(card.id))
  const context={
    topic:game.topic,issue:game.issue,round:game.round,discussion:game.discussion,
    positions:{player:game.side,opponent:game.side==='正方'?'反方':'正方'},
    current:{action,text,target:activeTargets(game).find(claim=>claim.id===target),question:game.question??null,evidence},
    processed:[] as {topic:string;question:string;decision:string}[],
    history:[] as ({lines:ExchangeLine[];evidence:Card[]}|{claim:Claim})[],
  }
  let remaining=contextLimit-JSON.stringify(context).length
  if(remaining<0) throw new ContextTooLong()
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
    if(line.speaker==='user'||!exchanges.length||exchanges.at(-1)?.[0].round!==line.round) exchanges.push([])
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
