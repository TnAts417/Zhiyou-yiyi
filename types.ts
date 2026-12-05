import type {CaseDefinition, Side} from './lib/case'

export type ArgumentRole = '待判断' | '可能支持' | '可能质疑' | '可能限定'

export interface Card {
  id:string; title:string; summary:string; type:string; source:string; relevance:string; url?:string; author?:string
  sourceType?:string; materialType?:string; argumentRole?:ArgumentRole; readScope?:string; updatedAt?:string
  courtUse?:string; limitation?:string|null; excerpt?:string
}
export interface Line {round:number; speaker:string; text:string; topic:string; cardIds?:string[]; target?:string}
export interface Claim {id:string; text:string; status:string; topic:string; reason?:string; previousId?:string}
export interface EventRecord {name:string; reason:string; round:number}
export interface Proposal {discovery:string; question:string; quote:string}
export interface Decision {proposal:Proposal; decision:string; from:string}
export interface Verdict {summary:string; commonGround:string[]; disagreements:string[]; conditionalConclusions:string[]; openQuestions:string[]; mode:string}
export interface Game {
  phase:string; case:CaseDefinition; issue:string; issueIndex:number; topic:string; side:Side; initial:string; round:number; lines:Line[]; claims:Claim[];
  cards:Card[]; events:EventRecord[]; history:Decision[]; pending:Proposal|null; emotion:string;
  finalView?:string; verdict?:Verdict; firstSide:Side
}
export interface Reply {reason:string; dialogue:string; emotion:string; events:string[]; proposal:Proposal|null; mode:string; sustained:boolean}
