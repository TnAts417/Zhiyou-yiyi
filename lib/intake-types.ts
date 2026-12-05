import type {Card} from '../types'
import type {CaseDefinition} from './case'

export type DiscussionContext={
  topic:string;personal:string;clarification:string;summary:string;inference:string;directions:string[]
}
export type IntakeSearch={query:string;cards:Card[];error?:string}
export type IntakeResult=(
  {status:'ready';definition:CaseDefinition;discussion:DiscussionContext;positions:{conditions:string;cardIds:string[]}[]}
  | {status:'needs_clarification'|'insufficient_material'|'not_suitable';reason:string;next:string}
) & {search:IntakeSearch}
