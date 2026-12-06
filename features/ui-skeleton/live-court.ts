import { opponentTargets,reframeLabel } from '../../lib/game'
import type { Game,Proposal } from '../../types'
import type { SkeletonState, CourtAction } from './state'

export function projectCourt(g:Game,s:SkeletonState):Partial<SkeletonState>{
  const target=opponentTargets(g)[0] ?? {id:'',text:g.issue}
  const messages=g.lines.flatMap((l,i)=>l.speaker==='user' && l.action ? [{
    id:String(i),text:l.text,action:l.action as CourtAction,target:l.evidence?.target ?? g.claims.find(c=>c.id===l.target) ?? {id:'',text:l.topic},
    evidenceId:l.cardIds?.[0]??null,deepened:l.topic!==g.case.question,source:'free-input' as const,opponentReply:g.lines[i+2]?.text
  }]:[])
  const proposal=(p:Proposal)=>{
    const associated=p.sourceLine!==undefined?g.lines.slice(p.sourceLine,p.sourceLine+3):g.lines
    const source=associated.find(l=>l.text.includes(p.quote))??g.lines.findLast(l=>l.text.includes(p.quote)||p.cardId&&l.evidence?.cards.some(c=>c.id===p.cardId))
    const messageId=p.sourceLine!==undefined?String(p.sourceLine):source?String(g.lines.indexOf(source)):''
    return {id:p.question,question:p.question,reason:p.discovery,basis:p.quote,nextClaim:target,messageId,
      sourceText:p.cardId?g.lines.flatMap(l=>l.evidence?.cards??[]).find(c=>c.id===p.cardId)?.summary??p.quote:source?.text??p.quote,
      cardId:p.cardId}
  }
  return {target,messages,reply:g.lines.findLast(l=>l.speaker==='opponent' && l.topic===g.topic)?.text??null,
    round:g.round,pendingQuestion:g.question??'',deepenedQuestion:g.topic===g.case.question?null:g.topic,
    pendingDeepening:g.pending?proposal(g.pending):null,deepeningRecords:g.history.map(h=>({...proposal(h.proposal),decision:reframeLabel(h.decision)==='接受深化问题'?'accept':h.decision.includes('搁置')?'defer':'keep'})),
    reversals:g.lines.flatMap((l,i)=>l.reversal?[{id:String(i),messageId:String(i),target:l.reversal.target,reason:l.reversal.reason,concession:l.reversal.concession,evidenceId:l.cardIds?.[0]??null,deepened:l.topic!==g.case.question,source:'court' as const}]:[]),
    claimEdits:g.claims.filter(c=>c.owner==='user'&&['已修正','已撤回','已搁置'].includes(c.status)).map(c=>({messageId:String(c.sourceLine),kind:c.status==='已修正'?'revise':c.status==='已撤回'?'withdraw':'defer',before:c.text,after:g.claims.find(n=>n.previousId===c.id)?.text??'',reason:c.reason??'',afterMessages:0}))
  }
}
