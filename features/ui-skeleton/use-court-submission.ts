import {debateRequest} from '../../lib/debate-context';
import {useCallback,useEffect,useRef,useState,type Dispatch} from 'react';
import type {Game,Reply} from '../../types';
import {applyMove,emptyMove,type Move} from '../../lib/game';
import type {SkeletonEvent} from './state';
import {useLive} from './live-context';
import {useCourtRequest} from './live-court-request';

type Pending={game:Game;move:Move;exited:boolean;failed:boolean;reply?:Reply;presentationId:string};
type Options={dispatch:Dispatch<SkeletonEvent>;onStart:(move:Move,id:string)=>void;onCancel:()=>void};
export function useCourtSubmission(options:Options){
  const {game,setGame,setDraft,conflict,requestIsCurrent}=useLive();
  const {run,error,cancel:cancelRequest}=useCourtRequest();
  const [phase,setPhase]=useState<'idle'|'exiting'|'waiting'|'committing'>('idle');
  const [showError,setShowError]=useState(true);
  const pending=useRef<Pending|null>(null),latestGame=useRef(game),handlers=useRef(options);
  latestGame.current=game;handlers.current=options;
  function valid(p:Pending){return pending.current===p&&latestGame.current===p.game&&requestIsCurrent()}
  function restore(p:Pending){
    if(pending.current!==p)return;
    pending.current=null;setPhase('idle');setDraft(p.move);
    handlers.current.onCancel();handlers.current.dispatch({type:'compose',action:p.move.action as '回应'|'追问'|'异议'});
  }
  function commit(p:Pending){
    if(!valid(p)||!p.reply||!p.exited)return;
    pending.current=null;setPhase('committing');
    setGame(applyMove(p.game,p.move,p.reply));setDraft(emptyMove);
    handlers.current.dispatch({type:'court-speaker',speaker:'opponent'});
  }
  function submit(move:Move){
    if(!game||pending.current||conflict||!requestIsCurrent()||!move.text.trim())return false;
    const snapshot={...move,cardIds:[...move.cardIds],text:move.text.trim()};
    const p:Pending={game,move:snapshot,exited:false,failed:false,presentationId:'start:'+crypto.randomUUID()};
    pending.current=p;setDraft(snapshot);setShowError(true);setPhase('exiting');
    void run<Reply>('debate',debateRequest({game,...snapshot}),reply=>{
      if(!valid(p))return;
      p.reply=reply;if(p.exited)commit(p);
    },JSON.stringify([game.lines.length,snapshot])).then(ok=>{if(!ok&&valid(p)){p.failed=true;if(p.exited)restore(p)}});
    return true;
  }
  function exited(){
    const p=pending.current;if(!p||!valid(p))return;
    p.exited=true;handlers.current.dispatch({type:'compose-exited'});
    if(p.failed){restore(p);return}
    handlers.current.onStart(p.move,p.presentationId);
    if(p.reply)commit(p);else setPhase('waiting');
  }
  const cancel=useCallback((reopen=false)=>{
    const p=pending.current;
    if(p){pending.current=null;cancelRequest()}
    setPhase('idle');setShowError(false);handlers.current.onCancel();
    if(reopen&&p){setDraft(p.move);handlers.current.dispatch({type:'compose',action:p.move.action as '回应'|'追问'|'异议'})}
  },[cancelRequest,setDraft]);
  useEffect(()=>{
    const p=pending.current;
    if(p&&game!==p.game){pending.current=null;cancelRequest();setPhase('idle')}
  },[game]);
  useEffect(()=>()=>{pending.current=null},[]);
  return {phase,error:showError?error:'',submit,exited,cancel,committed:()=>setPhase('idle')};
}
