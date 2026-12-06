import {useCallback,useEffect,useRef,useState} from 'react';
import {courtFXDuration,type CourtFX} from './court-fx';
import styles from './court-fx.module.css';
const settingKey='zhiyou-court-fx-v31';
const defaults={reduce:false,flash:false,sound:false};
export function useCourtFX(autoAdvance=true){
  const [queue,setQueue]=useState<CourtFX[]>([]),[settings,setSettings]=useState(defaults);
  const seen=useRef(new Set<string>()),soundRef=useRef<AudioContext|null>(null);
  useEffect(()=>{try{setSettings({...defaults,...JSON.parse(localStorage.getItem(settingKey)??'{}')})}catch{}},[]);
  const [systemReduce,setSystemReduce]=useState(false);
  useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setSystemReduce(m.matches);change();m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[]);
  const enqueue=useCallback((events:CourtFX[])=>{const fresh=events.filter(e=>!seen.current.has(e.id));fresh.forEach(e=>seen.current.add(e.id));if(fresh.length)setQueue(q=>[...q,...fresh])},[]);
  const skip=useCallback(()=>setQueue(q=>q.slice(1)),[]);
  const cancel=useCallback(()=>{setQueue([]);void soundRef.current?.close();soundRef.current=null},[]);
  const current=queue[0],reduced=settings.reduce||systemReduce;
  useEffect(()=>{
    if(!current)return;
    const timer=autoAdvance?setTimeout(skip,reduced?250:courtFXDuration[current.kind]):undefined;
    if(settings.sound&&!reduced){
      const context=new AudioContext();soundRef.current=context;
      const tone=context.createOscillator(),gain=context.createGain();tone.frequency.value=current.kind==='reversal'?196:320;
      gain.gain.setValueAtTime(.025,context.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.12);tone.connect(gain);gain.connect(context.destination);tone.start();tone.stop(context.currentTime+.12);
    }
    return()=>{clearTimeout(timer);void soundRef.current?.close();soundRef.current=null};
  },[current,reduced,settings.sound,skip,autoAdvance]);
  useEffect(()=>()=>{void soundRef.current?.close()},[]);
  function configure(patch:Partial<typeof defaults>){setSettings(s=>{const next={...s,...patch};try{localStorage.setItem(settingKey,JSON.stringify(next))}catch{}return next})}
  return {current,enqueue,skip,cancel,settings,configure,reduced,pending:queue.length};
}
const labels={question:'追问',objection:'异议',evidence:'出示证物',ruling:'法官裁定',reply:'对席回应',reversal:'逆转',deepening:'发现深化问题'};
export function CourtFXLayer({event,onSkip,reduced=false,flash=false}:{event?:CourtFX;onSkip:()=>void;reduced?:boolean;flash?:boolean}){
  if(!event)return null;
  return <aside key={event.id} className={styles.fx} data-court-fx={event.kind} data-fx-actor={event.actor} data-fx-affected={event.affected} data-reduced={reduced} data-flash={flash&&!reduced&&event.kind==='objection'} role="status">
    <div className={styles.word}><svg className={styles.geometry} viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">{event.kind==='question'?<path d="M0 30H200L250 80 200 130H0M600 30H400L350 80 400 130H600M300 0V45M300 115V160"/>:event.kind==='reversal'?<><path d="M20 20H260V135H20ZM340 25H580V140H340ZM260 80H340"/><path d="M75 5H285V120H75M315 40H525V155H315"/></>:event.kind==='evidence'?<path d="M80 10H520V150H80ZM100 30H500M100 130H500"/>:<path d="M0 80 70 20 115 40 160 0 210 30H420L470 5 500 40 560 30 600 80 545 140 495 115 450 160 405 130H185L125 150 90 120 40 130Z"/>}</svg><small>{event.actor} · {event.mode??'行动准备'}</small><strong>{labels[event.kind]}</strong><p>{event.text}</p><button onClick={onSkip}>跳过演出</button></div>
  </aside>;
}
export function CourtFXSettings({fx}:{fx:ReturnType<typeof useCourtFX>}){
  return <details className={styles.settings}><summary>演出设置</summary>{([['reduce','减少动态效果'],['flash','允许短暂明暗反馈'],['sound','启用提示音']] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={fx.settings[key]} onChange={e=>fx.configure({[key]:e.target.checked})}/>{label}</label>)}</details>;
}
