import {useEffect,useEffectEvent,useRef,useState} from 'react'
import type {Card,Game} from '../../types'
import {begin,emptyMove,activeTargets,opponentTargets,type Move} from '../../lib/game'
import type {SearchHistory,SearchWorkspace} from '../../lib/search-history'
import {initialState,mvpCase,type Screen,type SkeletonEvent,type SkeletonState} from './state'
import type {Prepared} from './live-context'
import {dossierCase,displayCase} from './live-case'
import {projectCourt} from './live-court'
import {projectEvidence,resolveCard} from './live-evidence'
import type {InvestigationWorkspace} from './investigation-workspace'
import {activateSession,currentSession,freshView,readSession,rememberSession,sessionKey,sessionRevision,writeSession,writeSessionDraft,writeSessionScreen} from './session-storage'

export function useSession(mode:string){
  const [view,setView]=useState(freshView)
  const [game,setGame]=useState<Game|null>(null),[draft,setDraft]=useState<Move>(emptyMove)
  const [prepared,setPrepared]=useState<Prepared|null>(null),[preCards,setPreCards]=useState<Card[]>([])
  const [history,setHistory]=useState<SearchHistory>(),[workspace,setWorkspace]=useState<SearchWorkspace>()
  const [investigationWorkspace,setInvestigationWorkspace]=useState<InvestigationWorkspace>({})
  const [final,setFinal]=useState(''),[loaded,setLoaded]=useState(false),[notice,setNotice]=useState('')
  const [atEntrance,setAtEntrance]=useState(false),[inIntake,setInIntake]=useState(false)
  const [conflict,setConflict]=useState(false)
  const [sessionId,setSessionId]=useState('legacy')
  const cursor=useRef({id:'legacy',revision:0})
  const scene=useRef<AbortController|null>(null)
  const skipWrite=useRef(false)

  function leaveScene(){scene.current?.abort();scene.current=null}
  function requestSignal(){
    scene.current??=new AbortController()
    return scene.current.signal
  }
  function markConflict(){
    leaveScene()
    setConflict(true)
    setNotice('另一标签页已更新本案。')
  }
  function requestIsCurrent(){
    const {id,revision}=cursor.current
    try{return sessionRevision(localStorage,id)===revision}
    catch{return true}
  }

  function restore(save:NonNullable<ReturnType<typeof readSession>>,move=save.draft){
    cursor.current={id:save.id,revision:save.revision}
    setSessionId(save.id)
    skipWrite.current=true
    setView(save.view);setGame(save.game);setPrepared(save.prepared);setPreCards(save.preCards)
    setDraft(move);setFinal(save.final);setHistory(save.history);setWorkspace(save.workspace)
    setInvestigationWorkspace(save.investigationWorkspace);setAtEntrance(save.atEntrance);setInIntake(save.inIntake)
  }

  function resumeLatest(){
    try{
      const save=readSession(localStorage,cursor.current.id)
      if(!save)return
      leaveScene()
      const reopen=!!(view.composing&&draft.text.trim()&&save.game&&['court','investigation'].includes(save.game.phase))
      const cards=save.game?.cards??save.preCards
      const ownDraft={...draft,cardIds:draft.cardIds.filter(id=>cards.some(card=>card.id===id))}
      restore(reopen?{...save,game:save.game?{...save.game,phase:'court'}:null,view:{...save.view,screen:'court',composing:true},atEntrance:false}:save,ownDraft)
      setConflict(false);setNotice('')
    }catch{setNotice('无法读取最新进度。')}
  }

  useEffect(()=>{
    try{
      const id=currentSession(localStorage,sessionStorage)
      cursor.current={id,revision:0}
      setSessionId(id)
      rememberSession(sessionStorage,id)
      const save=readSession(localStorage,id,sessionStorage)
      if(save)restore(save)
    }catch{setNotice('无法读取上一次探索，可以从大门开始新案。')}
    setLoaded(true)
    function onStorage(event:StorageEvent){
      if(event.key===sessionKey(cursor.current.id)&&!requestIsCurrent())markConflict()
    }
    window.addEventListener('storage',onStorage)
    return ()=>window.removeEventListener('storage',onStorage)
  },[])
  const hasSave=!!(game||view.hasSession||view.screen!=='entrance'||view.intake.topic)
  const snapshot=useEffectEvent(()=>({game,final,searchHistory:history,workspace,investigationWorkspace,view,prepared,preCards,atEntrance,inIntake}))
  useEffect(()=>{
    if(!loaded||!hasSave||conflict)return
    if(skipWrite.current){skipWrite.current=false;return}
    const owner=cursor.current
    const {id}=owner
    const save=snapshot()
    const persist=()=>{
      if(cursor.current!==owner)return
      try{
        const revision=cursor.current.revision
        if(!writeSession(localStorage,save,id,revision)){markConflict();return}
        cursor.current.revision=revision+1
      }catch{setNotice('本机无法保存，当前进度保留在页面中。')}
    }
    if(navigator.locks)void navigator.locks.request(sessionKey(id),persist)
    else persist()
  },[loaded,hasSave,conflict,sessionId,game,final,history,workspace,investigationWorkspace,prepared,preCards])
  useEffect(()=>{
    if(!loaded||!hasSave)return
    try{writeSessionScreen(sessionStorage,{view,atEntrance,inIntake},cursor.current.id)}
    catch{setNotice('本机无法保存，当前进度保留在页面中。')}
  },[loaded,hasSave,sessionId,view,atEntrance,inIntake])
  useEffect(()=>{
    if(!loaded||!hasSave)return
    const {id,revision}=cursor.current
    try{
      writeSessionDraft(sessionStorage,draft,id)
      if(!conflict&&sessionRevision(localStorage,id)===revision)writeSessionDraft(localStorage,draft,id)
    }catch{setNotice('本机无法保存，当前进度保留在页面中。')}
  },[loaded,hasSave,sessionId,draft,conflict])
  const cards=game?.cards??preCards
  const definition=game?.case??prepared?.definition
  const base:SkeletonState={...initialState,...view,activeCase:definition?displayCase(definition,game?.discussion?.personal??prepared?.discussion.personal??''):mvpCase,
    draft:draft.text,action:draft.action as SkeletonState['action'],selectedEvidenceId:draft.cardIds[0]??null,
    finalThought:final,...projectEvidence(cards,history)}
  const persistedTarget=game?.claims.find(c=>c.id===draft.target && c.topic===game.topic && c.status==='有效')
  const state:SkeletonState=game?{...base,...projectCourt(game,base),...(persistedTarget?{target:persistedTarget}:{}),side:game.side==='正方'?'pro':'con',initialThought:game.initial,courtHasOpened:true,closed:game.phase==='verdict',deepeningStance:game.side}:base
  function go(screen:Screen){
    if(screen!==view.screen)leaveScene()
    if(inIntake && screen==='entrance'){setInIntake(false);setAtEntrance(true);return}
    setAtEntrance(false)
    setView(v=>({...v,hasSession:v.hasSession||screen==='hub',screen,
      roomFrom:screen==='evidence-room'&&v.screen!=='evidence-room'?v.screen:v.roomFrom,
      seenEvidenceIds:screen==='court'?cards.map(c=>c.id):v.seenEvidenceIds}))
    if(screen==='court'||screen==='investigation')setGame(g=>g&&g.phase!==screen&&['court','investigation'].includes(g.phase)?{...g,phase:screen}:g)
  }
  function confirmIntake(result:Prepared,searches:SearchHistory|undefined){
    newCase('hub');setPrepared(result);setHistory(searches)
  }
  function newCase(screen:Screen){
    leaveScene()
    if(screen==='intake'){setAtEntrance(false);setInIntake(true);return}
    const id=crypto.randomUUID()
    cursor.current={id,revision:0}
    setSessionId(id)
    skipWrite.current=false
    setConflict(false);setNotice('')
    try{activateSession(localStorage,sessionStorage,id)}catch{setNotice('本机无法保存，当前进度保留在页面中。')}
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
        setView(v=>({...v,roomMode:event.mode??v.roomMode,roomCandidateId:draft.cardIds[0]??null,room:{...v.room,tab:'collected'}}))
        return go('hub')
      case 'room-candidate':setView(v=>({...v,roomCandidateId:event.id}));return
      case 'confirm-room':
        if(view.roomMode==='select')setDraft(d=>({...d,cardIds:view.roomCandidateId&&cards.some(c=>c.id===view.roomCandidateId&&!c.lead)?[view.roomCandidateId]:[]}))
        setView(v=>({...v,roomMode:'browse'}));return go('hub')
      case 'compose-exited':setView(v=>({...v,composing:false}));return
      case 'close-room':setView(v=>({...v,roomMode:'browse'}));return go('hub')
      case 'pause-to-investigate':
        setView(v=>({...v,research:{...v.research,place:event.place}}))
        return go('hub')
      case 'compose':
        if(game && event.action){
          const action=event.action,opponents=opponentTargets(game)
          setDraft(d=>{
            const targets=action==='回应'?activeTargets(game):opponents
            const target=targets.find(c=>c.id===d.target)??opponents[0]??targets[0]
            return {...d,action,target:target?.id??''}
          })
        }
        setView(v=>({...v,composing:true}));return
      case 'show-reversal':setView(v=>({...v,activeReversalId:event.id}));return
      case 'acknowledge-reversal':setView(v=>({...v,activeReversalId:null}));if(event.viewDeepening)go('deepening');return
      case 'close-compose':setView(v=>({...v,composing:false}));return
      case 'draft':setDraft(d=>({...d,text:event.value}));return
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
      case 'select-evidence':setDraft(d=>({...d,cardIds:event.id&&cards.some(c=>c.id===event.id)?[event.id]:[]}));return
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
        setDraft(d=>({...d,cardIds:d.cardIds.filter(id=>id!==event.id)}))
        return
      }
    }
  }
  return {state,dispatch,go,newCase,view,setView,loaded,notice,setNotice,conflict,resumeLatest,leaveScene,atEntrance,setAtEntrance,inIntake,
    live:{mode,game,setGame,draft,conflict,resumeLatest,requestSignal,requestIsCurrent,setDraft,final,setFinal,history,setHistory,workspace,setWorkspace,investigationWorkspace,setInvestigationWorkspace,collectCard,preCards,setPreCards,prepared,setPrepared,go,confirmIntake}}
}
