import {createContext,useContext,type Dispatch,type SetStateAction} from 'react'
import type {Card,Game} from '../../types'
import type {Move} from '../../lib/game'
import type {SearchHistory,SearchWorkspace} from '../../lib/search-history'
import type {IntakeResult} from '../../lib/intake-types'
import type {Screen} from './state'
import type {CourtRequestGuard} from './court-request-guard'
import type {InvestigationWorkspace} from './investigation-workspace'

export type Prepared = Extract<IntakeResult,{status:'ready'}>
type Setter<T> = Dispatch<SetStateAction<T>>
export interface LiveSession {
  requests:CourtRequestGuard
  requestBusy:boolean
  cancelRequests:()=>void
  mode:string
  game:Game|null
  setGame:Setter<Game|null>
  draft:Move
  setDraft:Setter<Move>
  final:string
  setFinal:Setter<string>
  history:SearchHistory|undefined
  setHistory:Setter<SearchHistory|undefined>
  workspace:SearchWorkspace|undefined
  setWorkspace:Setter<SearchWorkspace|undefined>
  investigationWorkspace:InvestigationWorkspace
  setInvestigationWorkspace:Setter<InvestigationWorkspace>
  collectCard:(card:Card)=>void
  preCards:Card[]
  setPreCards:Setter<Card[]>
  prepared:Prepared|null
  setPrepared:Setter<Prepared|null>
  confirmIntake:(result:Prepared,history:SearchHistory|undefined)=>void
  go:(screen:Screen)=>void
}
export const LiveContext=createContext<LiveSession|null>(null)
export function useLive(){
  const value=useContext(LiveContext)
  if(!value)throw new Error('尚未进入案件')
  return value
}
