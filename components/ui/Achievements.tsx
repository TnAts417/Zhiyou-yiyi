'use client'
import {useEffect} from 'react'
import {GameIcon} from './GameIcon'
import {GameButton} from './GameButton'
import styles from './ui.module.css'
export const achievementNames=['发现者','求证者','自省者','开放思考者'] as const
export function AchievementBadge({name,reason,unlocked=false}:{name:typeof achievementNames[number];reason?:string;unlocked?:boolean}) {
  return <article className={styles.achievement}><GameIcon name={name==='求证者'?'investigate':'book'} size={26}/><div><strong>{name}</strong><small>{unlocked?'已记录':'尚未解锁'}</small><p>{reason||'由实际认知事件提供依据'}</p></div></article>
}
export function AchievementToast({open,name,reason,onDismiss,durationMs=3500}:{open:boolean;name:typeof achievementNames[number];reason:string;onDismiss:()=>void;durationMs?:number}) {
  useEffect(()=>{if(!open)return;const timer=setTimeout(onDismiss,durationMs);return()=>clearTimeout(timer)},[open,onDismiss,durationMs])
  return open?<div className={styles.toast} role="status"><AchievementBadge name={name} reason={reason} unlocked/><GameButton aria-label="关闭成就提示" onClick={onDismiss}>关闭</GameButton></div>:null
}
