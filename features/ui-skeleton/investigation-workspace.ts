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
const draftScopeSchema=searchScopeSchema.pick({topic:true,issue:true})
const queryDraftSchema=draftScopeSchema.extend({
  goal:z.string().optional(),keywords:z.string().optional(),selectedClaim:z.string().optional()
})
const placeWorkspaceSchema=z.object({
  queryDrafts:z.array(queryDraftSchema).optional(),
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

type DraftScope=z.infer<typeof draftScopeSchema>
type QueryDraft=z.infer<typeof queryDraftSchema>

export function findInvestigationDraft(area:PlaceWorkspace,scope:DraftScope){
  return area.queryDrafts?.find(draft=>draft.topic===scope.topic&&draft.issue===scope.issue)
}

export function saveInvestigationDraft(area:PlaceWorkspace,scope:DraftScope,change:Partial<Omit<QueryDraft,keyof DraftScope>>){
  const previous=findInvestigationDraft(area,scope)
  const drafts=(area.queryDrafts??[]).filter(draft=>draft!==previous)
  return {...area,queryDrafts:[...drafts,{...previous,...scope,...change}]}
}

/** Upgrade only saves that predate per-place workspaces; never overwrite scoped drafts. */
export function restoreInvestigationWorkspace(saved:unknown,legacy:unknown,scope:DraftScope):InvestigationWorkspace{
  const workspace=investigationWorkspaceSchema.safeParse(saved).data??{}
  if(saved!==undefined)return workspace
  const parsed=z.object({place:placeSchema,goal:z.string().optional(),keywords:z.string().optional()}).safeParse(legacy)
  if(!parsed.success||!parsed.data.goal?.trim()&&!parsed.data.keywords?.trim())return workspace
  const {place,goal,keywords}=parsed.data
  return {...workspace,[place]:saveInvestigationDraft(emptyPlaceWorkspace,scope,{
    ...(goal?.trim()?{goal}:{}),...(keywords?.trim()?{keywords}:{})
  })}
}
