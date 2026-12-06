import type {CaseDefinition, Side} from './lib/case'
import type {DiscussionContext} from './lib/intake-types'

export type ArgumentRole = '待判断' | '可能支持' | '可能质疑' | '可能限定'

export interface SourceCard {
  id:string; title:string; summary:string; type:string; source:string; relevance:string; url?:string; author?:string
  sourceType?:string; materialType?:string; argumentRole?:ArgumentRole; readScope?:string; updatedAt?:string
  courtUse?:string; limitation?:string|null; excerpt?:string; fetchedAt?:string; receipt?:string
}
export interface InvestigationEvidence {
  kind:'counterexample'|'comparison'|'testimony'
  goal:string
  details:string[]
  target?:{id:string;text:string}
  sources:{card:SourceCard;quote:string}[]
}
export interface Card extends SourceCard {
  investigation?:InvestigationEvidence
  lead?:boolean
}

export interface Claim {
  id:string; text:string; status:string; topic:string; reason?:string; previousId?:string
  owner?:'user'|'opponent'; round?:number; issue?:string; sourceLine?:number
}
export const supportLevels=['得到支持','部分支持','尚不支持','暂无法判断','无需裁定'] as const
export interface Assessment {support:typeof supportLevels[number]; sustained:boolean; basisCardIds:string[]}
export interface EvidenceUse {target:Claim; cards:Card[]; explanation:string}
export interface ClaimChange {target:string; kind:'限定'|'撤回'; quote:string|null}
export interface Reversal {target:Claim; reason:string; quote:string; concession:string; basisCardIds:string[]}
export interface Line {
  actionId?:string; mode?:string
  round:number; speaker:string; text:string; topic:string; cardIds?:string[]; target?:string
  assessment?:Assessment; evidence?:EvidenceUse; action?:string; reversal?:Reversal
}
export interface EventRecord {name:string; reason:string; round:number}
export interface Proposal {discovery:string; question:string; quote:string; cardId?:string; sourceLine?:number}
export interface Decision {proposal:Proposal; decision:string; from:string}
export interface Verdict {summary:string; commonGround:string[]; disagreements:string[]; conditionalConclusions:string[]; openQuestions:string[]; mode:string; unverifiedEvidence?:number[]}
export interface Game {
  version?:number
  phase:string; case:CaseDefinition; issue:string; issueIndex:number; topic:string; side:Side; initial:string; round:number; lines:Line[]; claims:Claim[];
  cards:Card[]; events:EventRecord[]; history:Decision[]; pending:Proposal|null; emotion:string;
  discussion?:DiscussionContext
  opening?:boolean; question?:string|null; finalView?:string; conceded?:boolean; verdict?:Verdict; firstSide:Side
}
export interface Reply extends Assessment {
  actionId?:string; baseVersion?:number
  reason:string; dialogue:string; emotion:string; events:string[]; proposal:Proposal|null; mode:string
  playerClaim:string|null; opponentClaim:string|null; question:string|null; change:ClaimChange|null; reversal?:Reversal|null
}
