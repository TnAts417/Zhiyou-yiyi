import {z} from 'zod'
import {sourceCardSchema} from '../../lib/game-input'
import {investigationReplySchema,investigationResultSchema} from '../../lib/investigation-input'

const placeSchema=z.enum(['archive','counterexample','forum','witness'])
const targetSchema=z.object({id:z.string(),text:z.string()})
const turnSchema=investigationReplySchema.extend({question:z.string()})
const searchScopeSchema=z.object({
  topic:z.string(),issue:z.string().optional(),goal:z.string(),keywords:z.string(),
  argument:z.string(),context:z.string(),target:targetSchema.optional(),positions:z.array(z.string())
})
const placeWorkspaceSchema=z.object({
  goal:z.string(),keywords:z.string(),selectedClaim:z.string(),selectedSource:z.string(),
  selectedCard:z.string(),question:z.string(),error:z.string(),
  result:investigationResultSchema.optional(),
  scope:searchScopeSchema.optional(),
  stamp:z.object({id:z.string(),time:z.string()}).optional(),
  witnessSources:z.record(z.string(),sourceCardSchema).optional(),
  witnessDrafts:z.record(z.string(),z.string()).optional(),
  turns:z.record(z.string(),z.array(turnSchema))
})
export const investigationWorkspaceSchema=z.partialRecord(placeSchema,placeWorkspaceSchema).transform(workspace=>{
  const witness=workspace.witness
  if(witness&&!witness.witnessDrafts&&witness.selectedSource&&witness.question){
    return {...workspace,witness:{...witness,witnessDrafts:{[witness.selectedSource]:witness.question},question:''}}
  }
  return workspace
})
export type InvestigationWorkspace=z.infer<typeof investigationWorkspaceSchema>
export type PlaceWorkspace=z.infer<typeof placeWorkspaceSchema>
export type InquiryResult=z.infer<typeof investigationResultSchema>
export type InquiryTurn=z.infer<typeof turnSchema>
export type SearchScope=z.infer<typeof searchScopeSchema>
export const emptyPlaceWorkspace:PlaceWorkspace={
  goal:'',keywords:'',selectedClaim:'',selectedSource:'',selectedCard:'',question:'',error:'',turns:{}
}
