import type {Game, Reply, Proposal} from '../types'
import {featuredCase, type CaseDefinition, type Side} from './case'

export function begin(side:string, initial:string, definition:CaseDefinition=featuredCase):Game {
  const issue = definition.issues[0]
  return {phase:'court', case:definition, topic:definition.question, issue:issue.title, issueIndex:0,
    side:side as Side, firstSide:side as Side, initial, round:1,
    lines:[{round:1,speaker:'opponent',topic:definition.question,text:issue.openings[side as Side]}],
    claims:initial?[{id:'initial',text:initial,status:'有效',topic:definition.question}]:[],
    cards:[],events:[],history:[],pending:null,emotion:'confident'}
}

export const edits = ['修正','撤回','搁置']
export interface Move {action:string;text:string;target:string;replacement:string;cardIds:string[]}
export const emptyMove:Move = {action:'回应',text:'',target:'',replacement:'',cardIds:[]}

export function opponentTargets(game:Game) {
  return game.lines.flatMap((line,index) =>
    line.speaker==='opponent' && line.round===game.round && line.topic===game.topic
      ? [{id:'opponent-'+index,text:line.text}] : []).reverse()
}

export function advance(game:Game):Game {
  const issueIndex=game.issueIndex+1
  const issue=game.case.issues[issueIndex]
  if (game.phase!=='court' || !issue || game.topic!==game.case.question) return game
  const round=game.round+1
  return {...game, issue:issue.title, issueIndex, round, emotion:'confident',
    lines:[...game.lines,{round,topic:game.topic,speaker:'opponent',text:issue.openings[game.side]}]}
}

export function editClaim(game:Game,m:Move):Game {
  const original=game.claims.find(c=>c.id===m.target && c.topic===game.topic && c.status==='有效')
  if (!original || !edits.includes(m.action) || (m.action==='修正' && !m.replacement.trim())) return game
  const claims=game.claims.map(c=>c===original?{...c,status:'已'+m.action,reason:m.text}:c)
  if (m.action==='修正') claims.push({id:'claim-'+game.lines.length,topic:game.topic,text:m.replacement,status:'有效',previousId:original.id})
  const detail='对「'+original.text+'」作出'+m.action+(m.text?'。理由：'+m.text:'')+(m.action==='修正'?'。新观点：'+m.replacement:'')
  const events=m.text && ['修正','撤回'].includes(m.action) && !game.events.some(e=>e.name==='自省者')
    ? [...game.events,{name:'自省者',round:game.round,reason:detail}] : game.events
  return {...game,claims,events,lines:[...game.lines,{round:game.round,topic:game.topic,speaker:'user',text:detail}]}
}

export function applyMove(game:Game,m:Move,r:Reply):Game {
  const {round,topic}=game
  const cardIds=m.action==='举证'?m.cardIds:[]
  const claims=m.action==='回应'
    ? [...game.claims,{id:'claim-'+game.lines.length,topic,text:m.text,status:'有效'}] : game.claims
  const awards=[...new Set(r.events)].filter(name=>!game.events.some(e=>e.name===name)
    && name!=='自省者' && (name!=='求证者'||game.cards.some(c=>c.source==='zhihu'&&c.url&&cardIds.includes(c.id))))
  const proposed=r.proposal
  const pending=proposed&&proposed.question!==topic&&!game.history.some(h=>h.proposal.question===proposed.question||h.proposal.discovery===proposed.discovery)?proposed:game.pending
  return {...game,claims,emotion:r.emotion,pending,
    events:[...game.events,...awards.map(name=>({name,round,reason:r.reason+' · '+m.text}))],
    lines:[...game.lines,{round,topic,speaker:'user',text:m.text,cardIds,target:m.target||undefined},
      {round,topic,speaker:'judge',text:r.reason},{round,topic,speaker:'opponent',text:r.dialogue}]}
}

export function decide(game:Game,p:Proposal,decision:string):Game {
  const history=[...game.history,{proposal:p,from:game.topic,decision}]
  if (decision!=='接受逆转') return {...game,pending:null,history}
  const round=game.round+1
  return {...game,topic:p.question,issue:'新辩题的比较条件',round,pending:null,history,
    lines:[...game.lines,{topic:p.question,round,speaker:'opponent',text:'就这个新问题，我们先选一个具体的升学和就业机会。哪些信息会改变你的判断？'}]}
}
