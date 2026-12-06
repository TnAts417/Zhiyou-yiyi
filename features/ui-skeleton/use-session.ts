import {useCallback,useEffect,useRef,useState,type SetStateAction} from 'react'
import {CourtRequestGuard} from './court-request-guard'
import type {Card,Game} from '../../types'
import {begin,emptyMove,activeTargets,opponentTargets,type Move} from '../../lib/game'
import {gameInput} from '../../lib/game-input'
import {searchHistorySchema,searchWorkspaceSchema,type SearchHistory,type SearchWorkspace} from '../../lib/search-history'
import {initialState,mvpCase,type Screen,type SkeletonEvent,type SkeletonState} from './state'
import type {Prepared} from './live-context'
import {dossierCase,displayCase} from './live-case'
import {projectCourt} from './live-court'
import {projectEvidence,resolveCard,modesByDepth} from './live-evidence'
import {restoreInvestigationWorkspace,type InvestigationWorkspace} from './investigation-workspace'

const key='zhiyou-court-v2'
const freshView={
  screen:'entrance' as Screen,hasSession:false,side:initialState.side,initialThought:'',
  composing:false,activeReversalId:null as string|null,courtSpeaker:initialState.courtSpeaker,dialogueRead:false,
  intake:initialState.intake,research:initialState.research,room:initialState.room,roomFrom:'hub' as Screen,
  evidenceNotes:initialState.evidenceNotes,seenEvidenceIds:initialState.seenEvidenceIds,deepeningStance:'正方',
  roomMode:'browse' as 'browse'|'select',roomCandidateId:null as string|null
}
export function useSession(mode:string){
  const [view,setView]=useState(freshView)
  const [game,writeGame]=useState<Game|null>(null),[draft,setDraft]=useState<Move>(emptyMove)
  const gameRef=useRef<Game|null>(null)
  const [requestBusy,setRequestBusy]=useState(false)
  const [requests]=useState(()=>new CourtRequestGuard(setRequestBusy))
  const cancelRequests=useCallback(()=>requests.cancel(),[requests])
  const setGame=useCallback((value:SetStateAction<Game|null>)=>{
    const previous=gameRef.current,next=typeof value==='function'?value(previous):value
    if(next===previous)return
    requests.cancel()
    const updated=next?{...next,version:(previous?.version??next.version??0)+1}:null
    gameRef.current=updated;writeGame(updated)
  },[requests])
  const [prepared,setPrepared]=useState<Prepared|null>(null),[preCards,setPreCards]=useState<Card[]>([])
  const [history,setHistory]=useState<SearchHistory>(),[workspace,setWorkspace]=useState<SearchWorkspace>()
  const [investigationWorkspace,setInvestigationWorkspace]=useState<InvestigationWorkspace>({})
  const [final,setFinal]=useState(''),[loaded,setLoaded]=useState(false),[notice,setNotice]=useState('')
  const [atEntrance,setAtEntrance]=useState(false),[inIntake,setInIntake]=useState(false)
  useEffect(()=>{
    try{
      const raw=localStorage.getItem(key)
      if(raw){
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
        setView({...freshView,research,...(savedGame?{hasSession:true,screen:oldScreen,roomFrom:savedGame.phase==='investigation'?'investigation' as const:'court' as const}:{}),...save.view})
        setGame(savedGame);setPrepared(save.prepared??null);setPreCards(save.preCards??[])
        const move:Move={...emptyMove,...save.draft}
        if(move.action==='举证')move.action='回应'
        const old=/^opponent-(\d+)$/.exec(move.target)
        if(old&&savedGame?.claims.some(c=>c.id==='opening-'+old[1]))move.target='opening-'+old[1]
        setDraft({...move,cardIds:move.cardIds.slice(0,1)});setFinal(save.final??'')
        setHistory(storedHistory)
        setWorkspace(storedWorkspace)
        setInvestigationWorkspace(restoreInvestigationWorkspace(save.investigationWorkspace,{...research,...save.view?.research},
          {topic:savedGame?.topic??save.prepared?.definition?.question??dossierCase.question,issue:savedGame?.issue}))
        setAtEntrance(save.atEntrance??!save.view);setInIntake(!!save.inIntake)
      }
    }catch{setNotice('无法读取上一次探索，可以从大门开始新案。')}
    setLoaded(true)
  },[])
  function saveCheckpoint(returningToEntrance=false){
    try{
      localStorage.setItem(key,JSON.stringify({game,draft,final,searchHistory:history,workspace,investigationWorkspace,room:view.screen==='evidence-room',view,prepared,preCards,atEntrance:returningToEntrance||atEntrance,inIntake}))
      setNotice('');return true
    }catch{setNotice('本机无法保存，当前进度保留在页面中。请允许浏览器存储或释放空间后重试。');return false}
  }
  useEffect(()=>{
    if(!loaded||(!game&&!view.hasSession&&view.screen==='entrance'&&!view.intake.topic))return
    saveCheckpoint()
  },[loaded,game,draft,final,history,workspace,investigationWorkspace,view,prepared,preCards,atEntrance,inIntake])
  const cards=game?.cards??preCards
  const definition=game?.case??prepared?.definition
  const base:SkeletonState={...initialState,...view,activeCase:definition?displayCase(definition,game?.discussion?.personal??prepared?.discussion.personal??''):mvpCase,
    draft:draft.text,action:draft.action as SkeletonState['action'],selectedEvidenceId:draft.cardIds[0]??null,
    finalThought:final,...projectEvidence(cards,history)}
  const persistedTarget=game?.claims.find(c=>c.id===draft.target && c.topic===game.topic && c.status==='有效')
  const state:SkeletonState=game?{...base,...projectCourt(game,base),...(persistedTarget?{target:persistedTarget}:{}),side:game.side==='正方'?'pro':'con',initialThought:game.initial,courtHasOpened:true,closed:game.phase==='verdict',deepeningStance:game.side}:base
  function go(screen:Screen){
    requests.cancel()
    if(inIntake && screen==='entrance'){setInIntake(false);setAtEntrance(true);return}
    setAtEntrance(false)
    setView(v=>({...v,hasSession:v.hasSession||screen==='hub',screen,
      roomFrom:screen==='evidence-room'&&v.screen!=='evidence-room'&&v.roomMode!=='select'?v.screen:v.roomFrom,
      seenEvidenceIds:screen==='court'?cards.map(c=>c.id):v.seenEvidenceIds}))
    if(screen==='court'||screen==='investigation')setGame(g=>g&&['court','investigation'].includes(g.phase)?{...g,phase:screen}:g)
  }
  function confirmIntake(result:Prepared,searches:SearchHistory|undefined){
    newCase('hub');setPrepared(result);setHistory(searches)
  }
  function newCase(screen:Screen){
    requests.cancel()
    if(screen==='intake'){setAtEntrance(false);setInIntake(true);return}
    setInIntake(false)
    setGame(null);setPrepared(null);setPreCards([]);setHistory(undefined);setWorkspace(undefined);setInvestigationWorkspace({});setFinal('');setDraft(emptyMove)
    setAtEntrance(false);setView({...freshView,screen,hasSession:screen==='hub'})
  }
  function collectCard(card:Card){
    if(card.lead||state.closed)return
    const update=(list:Card[])=>{
      const old=list.find(item=>item.id===card.id)
      if(old&&game?.lines.some(line=>!line.evidence&&line.cardIds?.includes(card.id)))return list
      return [...list.filter(item=>item.id!==card.id),card]
    }
    if(game)setGame(g=>g?{...g,cards:update(g.cards)}:g)
    else setPreCards(update)
  }

  function dispatch(event:SkeletonEvent){
    switch(event.type){
      case 'navigate': return go(event.screen==='court'?(game?(state.closed?'verdict':'court'):'stance'):event.screen)
      case 'start':{
        if(!view.side||game)return
        const g=begin(view.side==='pro'?'正方':'反方',view.initialThought,prepared?.definition??dossierCase)
        setGame({...g,cards:preCards,discussion:prepared?.discussion});setPreCards([]);setPrepared(null);go('court');return
      }
      case 'open-room':
        setView(v=>({...v,roomMode:event.mode??v.roomMode,roomCandidateId:v.roomMode==='select'?v.roomCandidateId:draft.cardIds[0]??null,roomFrom:v.roomMode==='select'&&event.mode!=='browse'?v.roomFrom:v.screen,room:{...v.room,tab:'collected'}}))
        return go('evidence-room')
      case 'room-candidate':setView(v=>({...v,roomCandidateId:event.id}));return
      case 'confirm-room':
        if(view.roomMode==='select')setDraft(d=>({...d,id:undefined,cardIds:view.roomCandidateId&&cards.some(c=>c.id===view.roomCandidateId&&!c.lead)?[view.roomCandidateId]:[]}))
        setView(v=>({...v,roomMode:'browse'}));return go(view.roomFrom)
      case 'close-room':setView(v=>({...v,roomMode:'browse'}));return go(view.roomFrom)
      case 'pause-to-investigate':
        setView(v=>({...v,research:{...v.research,place:event.place}}))
        return go('hub')
      case 'compose':
        if(game && event.action){
          const action=event.action,opponents=opponentTargets(game)
          setDraft(d=>{
            const targets=action==='回应'?activeTargets(game):opponents
            const target=targets.find(c=>c.id===d.target)??opponents[0]??targets[0]
            return {...d,id:action===d.action&&target?.id===d.target?d.id:undefined,action,target:target?.id??''}
          })
        }
        setView(v=>({...v,composing:true}));return
      case 'show-reversal':setView(v=>({...v,activeReversalId:event.id}));return
      case 'acknowledge-reversal':setView(v=>({...v,activeReversalId:null}));if(event.viewDeepening)go('deepening');return
      case 'compose-exited':setView(v=>({...v,composing:false}));return
      case 'close-compose':requests.cancel();setView(v=>({...v,composing:false}));return
      case 'draft':setDraft(d=>({...d,id:undefined,text:event.value}));return
      case 'side':setView(v=>({...v,side:event.side}));return
      case 'initial-thought':setView(v=>({...v,initialThought:event.value}));return
      case 'final-thought':setFinal(event.value);return
      case 'deepening-stance':setView(v=>({...v,deepeningStance:event.value}));return
      case 'court-speaker':setView(v=>({...v,courtSpeaker:event.speaker,dialogueRead:true}));return
      case 'read-dialogue':setView(v=>v.dialogueRead?v:{...v,dialogueRead:true});return
      case 'research':setView(v=>({...v,research:{...v.research,...event.patch}}));return
      case 'room-tab':setView(v=>({...v,room:{...v.room,tab:event.tab}}));return
      case 'room-read':setView(v=>({...v,room:{...v.room,recordId:event.recordId??v.room.recordId,cardId:event.cardId}}));return
      case 'intake-field':setView(v=>({...v,intake:{...v.intake,[event.name]:event.value,status:null}}));return
      case 'preview-intake':setView(v=>({...v,intake:{...v.intake,status:event.status}}));return
      case 'evidence-note':setView(v=>({...v,evidenceNotes:{...v.evidenceNotes,[event.id]:event.value}}));return
      case 'select-evidence':setDraft(d=>({...d,id:undefined,cardIds:event.id&&cards.some(c=>c.id===event.id&&!c.lead)?[event.id]:[]}));return
      case 'collect':{
        const card=resolveCard(event.id,cards,history)
        if(card)collectCard(card)
        return
      }
      case 'uncollect':{
        if(game?.lines.some(line=>!line.evidence&&line.cardIds?.includes(event.id)))return
        const remove=(list:Card[])=>list.filter(card=>card.id!==event.id)
        if(game)setGame(g=>g?{...g,cards:remove(g.cards)}:g)
        else setPreCards(remove)
        setDraft(d=>({...d,id:undefined,cardIds:d.cardIds.filter(id=>id!==event.id)}));setView(v=>({...v,roomCandidateId:v.roomCandidateId===event.id?null:v.roomCandidateId}))
        return
      }
    }
  }
  return {state,dispatch,go,newCase,view,setView,loaded,notice,setNotice,saveCheckpoint,atEntrance,setAtEntrance,inIntake,
    live:{mode,requests,requestBusy,cancelRequests,game,setGame,draft,setDraft,final,setFinal,history,setHistory,workspace,setWorkspace,investigationWorkspace,setInvestigationWorkspace,collectCard,preCards,setPreCards,prepared,setPrepared,go,confirmIntake}}
}
