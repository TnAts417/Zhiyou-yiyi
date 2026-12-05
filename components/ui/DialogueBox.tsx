'use client'
import {useEffect,useState} from 'react'
import type {CharacterIdentity} from '../../lib/assets'
import {useReducedMotion} from '../effects/useGameEffects'
import {GameButton} from './GameButton'
import styles from './ui.module.css'
export function SpeakerNameplate({name,identity='defense'}:{name?:string;identity?:CharacterIdentity}) {
  return name?<span className={styles.nameplate} data-identity={identity}>{name}</span>:null
}
export function DialogueBox({text,speaker,identity='defense',variant='speaker',typewriter=false,onContinue}:{text:string;speaker?:string;identity?:CharacterIdentity;variant?:'speaker'|'none'|'system';typewriter?:boolean;onContinue?:()=>void}) {
  const reduced=useReducedMotion(),[count,setCount]=useState(0)
  useEffect(()=>{
    setCount(0)
    if(!typewriter||reduced)return
    const timer=setInterval(()=>setCount(previous=>{const next=Math.min(text.length,previous+3);if(next===text.length)clearInterval(timer);return next}),28)
    return ()=>clearInterval(timer)
  },[text,typewriter,reduced])
  const typing=typewriter&&!reduced&&count<text.length
  return <section className={styles.dialogue} data-variant={variant} aria-label={variant==='system'?'系统提示':'角色对话'}>
    {variant==='speaker'&&<SpeakerNameplate name={speaker} identity={identity}/>}
    <div className={styles.dialogueText} tabIndex={0} aria-label={text||'暂无对话'}><p aria-hidden={typing||undefined}>{text?(typing?text.slice(0,count):text):'暂无对话'}</p></div>
    <div className={styles.dialogueActions}>{typing&&<GameButton variant="quiet" onClick={()=>setCount(text.length)}>显示全文</GameButton>}{onContinue&&<GameButton variant="quiet" onClick={()=>{if(typing)setCount(text.length);else onContinue()}}>继续</GameButton>}</div>
  </section>
}
