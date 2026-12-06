import type {Card,Game} from '../../types'
import {emptyMove,type Move} from '../../lib/game'
import {gameInput} from '../../lib/game-input'
import {searchHistorySchema,searchWorkspaceSchema,type SearchHistory,type SearchWorkspace} from '../../lib/search-history'
import {initialState,type Screen} from './state'
import type {Prepared} from './live-context'
import {modesByDepth} from './live-evidence'
import {restoreInvestigationWorkspace,type InvestigationWorkspace} from './investigation-workspace'

const key='zhiyou-court-v2'
export const freshView={
  screen:'entrance' as Screen,hasSession:false,side:initialState.side,initialThought:'',
  composing:false,activeReversalId:null as string|null,courtSpeaker:initialState.courtSpeaker,dialogueRead:false,
  intake:initialState.intake,research:initialState.research,room:initialState.room,roomFrom:'hub' as Screen,roomMode:'browse' as 'browse'|'select',roomCandidateId:null as string|null,
  evidenceNotes:initialState.evidenceNotes,seenEvidenceIds:initialState.seenEvidenceIds,deepeningStance:'正方'
}
const draftKey=key+'-draft'
const activeKey=key+'-active'
const legacyId='legacy'
export const sessionKey=(id:string)=>id===legacyId?key:key+'-'+id
const sessionDraftKey=(id:string)=>id===legacyId?draftKey:sessionKey(id)+'-draft'
const screenKey=(id:string)=>sessionKey(id)+'-screen'

export function currentSession(storage:Storage,tab:Storage){
  return tab.getItem(activeKey)??storage.getItem(activeKey)??legacyId
}

export function rememberSession(tab:Storage,id:string){
  tab.setItem(activeKey,id)
}

export function activateSession(storage:Storage,tab:Storage,id:string){
  rememberSession(tab,id)
  storage.setItem(activeKey,id)
}

export function sessionRevision(storage:Storage,id:string){
  const raw=storage.getItem(sessionKey(id))
  // The revision is first so saving a draft does not parse the whole case.
  return Number(raw?.slice(0,64).match(/^\{"revision":(\d+),/)?.[1]??0)
}

interface SessionSave {
  game:Game|null; view:typeof freshView; prepared:Prepared|null; preCards:Card[];
  searchHistory?:SearchHistory; workspace?:SearchWorkspace; investigationWorkspace:InvestigationWorkspace;
  final:string; atEntrance:boolean; inIntake:boolean;
}

export function readSession(storage:Storage,id=legacyId,tab?:Storage){
  const raw=storage.getItem(sessionKey(id))
  if(!raw)return null
  const save=JSON.parse(raw)
  const savedGame=save.game?gameInput.parse(save.game):null
  const oldScreen:Screen=save.room?'evidence-room':savedGame?.phase==='investigation'?'investigation':savedGame?.phase==='verdict'?'verdict':'court'
  const storedWorkspace=searchWorkspaceSchema.optional().parse(save.workspace)
  const storedHistory=searchHistorySchema.optional().parse(save.searchHistory)
  const recent=storedHistory?.records.at(-1)
  const research=storedWorkspace?{
    ...freshView.research,place:storedWorkspace.place,keywords:storedWorkspace.keywords,mode:modesByDepth[storedWorkspace.depth],
    goal:recent?.goal??'',currentRecordId:recent?.id??null,
    dialog:storedWorkspace.result||storedWorkspace.error?'results' as const:null
  }:freshView.research
  const storedDraft=tab?.getItem(sessionDraftKey(id))??storage.getItem(sessionDraftKey(id))
  const move:Move={...emptyMove,...(storedDraft?JSON.parse(storedDraft):save.draft)}
  if(move.action==='举证')move.action='回应'
  const old=/^opponent-(\d+)$/.exec(move.target)
  if(old&&savedGame?.claims.some(c=>c.id==='opening-'+old[1]))move.target='opening-'+old[1]
  const view:typeof freshView={...freshView,research,
    ...(savedGame?{hasSession:true,screen:oldScreen,roomFrom:savedGame.phase==='investigation'?'investigation':'court'}:{}),...save.view}
  const local=tab?.getItem(screenKey(id))
  const presentation=local?JSON.parse(local) as Pick<SessionSave,'view'|'atEntrance'|'inIntake'>:null
  return {id,revision:Number(save.revision??0),view:{...view,...presentation?.view},game:savedGame,prepared:(save.prepared??null) as Prepared|null,preCards:(save.preCards??[]) as Card[],
    draft:{...move,cardIds:move.cardIds.slice(0,1)},final:(save.final??'') as string,history:storedHistory,workspace:storedWorkspace,
    investigationWorkspace:restoreInvestigationWorkspace(save.investigationWorkspace,view.research,{topic:savedGame?.topic??save.prepared?.definition?.question??initialState.activeCase.question,issue:savedGame?.issue}),
    atEntrance:presentation?.atEntrance??(save.atEntrance??!save.view) as boolean,inIntake:presentation?.inIntake??!!save.inIntake}
}

export function writeSession(storage:Storage,save:SessionSave,id=legacyId,revision=0){
  if(sessionRevision(storage,id)!==revision) return false
  storage.setItem(sessionKey(id),JSON.stringify({revision:revision+1,...save}))
  return true
}

export function writeSessionDraft(storage:Storage,draft:Move,id=legacyId){
  storage.setItem(sessionDraftKey(id),JSON.stringify(draft))
}

export function writeSessionScreen(tab:Storage,presentation:Pick<SessionSave,'view'|'atEntrance'|'inIntake'>,id:string){
  tab.setItem(screenKey(id),JSON.stringify(presentation))
}
