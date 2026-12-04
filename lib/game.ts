import type {Game,Reply,Claim,Proposal} from '../types'
import {opening,question} from './case'

export function begin(side:string,initial:string):Game {
  return {phase:'court',topic:question,side,firstSide:side,initial,round:1,
    lines:[{round:1,speaker:'opponent',topic:question,text:opening(side)}],
    claims:initial?[{id:'initial',text:initial,status:'有效',topic:question}]:[],
    cards:[],events:[],history:[],pending:null,emotion:'confident'}
}
export const edits=['修正','撤回','搁置']
export interface Move {action:string;text:string;target:string;replacement:string;cardIds:string[]}
export function applyMove(game:Game,m:Move,r:Reply):Game {
  const {round,topic}=game
  const edit=edits.includes(m.action)
  const original=game.claims.find(c=>c.id===m.target)
  const content=edit?`对「${original?.text}」作出${m.action}。理由：${m.text}${m.replacement?'。新观点：'+m.replacement:''}`:m.text
  const claims:Claim[]=game.claims.map(c=>edit&&c.id===m.target?{...c,status:'已'+m.action,reason:m.text}:c)
  if(['异议','举证','回应','修正'].includes(m.action)) claims.push({id:'claim-'+round,topic,text:m.action==='修正'?m.replacement:m.text,status:'有效'})
  const awards=r.events.filter((name,i,a)=>a.indexOf(name)===i&&!game.events.some(e=>e.name===name)
    &&(name!=='求证者'||game.cards.some(c=>c.source==='zhihu'&&c.url&&m.cardIds.includes(c.id)))
    &&(name!=='自省者'||['修正','撤回'].includes(m.action)))
  const proposed=r.proposal
  const pending=proposed&&proposed.question!==topic&&!game.history.some(h=>h.proposal.question===proposed.question||h.proposal.discovery===proposed.discovery)?proposed:null
  return {...game,round:round+1,claims,emotion:r.emotion,pending,
    events:[...game.events,...awards.map(name=>({name,round,reason:r.reason+' · '+m.text}))],
    lines:[...game.lines,{round,topic,speaker:'user',text:content,cardIds:m.cardIds},{round,topic,speaker:'judge',text:r.reason},{round:round+1,topic,speaker:'opponent',text:r.dialogue}]}
}
export function decide(game:Game,p:Proposal,decision:string,side:string):Game {
  const accept=decision==='接受逆转'
  return {...game,topic:accept?p.question:game.topic,side:accept?side:game.side,pending:null,
    history:[...game.history,{proposal:p,from:game.topic,decision}],
    lines:accept?[...game.lines,{topic:p.question,round:game.round,speaker:'opponent',text:'围绕「'+p.question+'」，你会怎样界定「'+side+'」的适用条件？'}]:game.lines}
}
