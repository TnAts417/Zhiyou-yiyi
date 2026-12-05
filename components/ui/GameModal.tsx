'use client'
import {useEffect,useId,useRef,type ReactNode} from 'react'
import {GameButton} from './GameButton'
import {GameIcon} from './GameIcon'
import styles from './ui.module.css'
export function GameModal({open,title,children,onClose,onConfirm,closeable=true}:{open:boolean;title:string;children:ReactNode;onClose:()=>void;onConfirm?:()=>void;closeable?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null),titleId=useId()
  useEffect(()=>{
    const dialog=ref.current
    if(!open||!dialog)return
    const previous=document.activeElement as HTMLElement|null
    dialog.showModal()
    return ()=>{dialog.close();if(previous?.isConnected)previous.focus()}
  },[open])
  return <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} onCancel={event=>{event.preventDefault();if(closeable)onClose()}}
    onKeyDown={event=>{
      if(event.key!=='Tab')return
      const elements=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')).filter(element=>element.getClientRects().length>0)
      if(!elements.length){event.preventDefault();event.currentTarget.focus();return}
      const current=elements.indexOf(document.activeElement as HTMLElement)
      const next=event.shiftKey?(current<=0?elements.length-1:current-1):(current+1)%elements.length
      event.preventDefault();elements[next].focus()
    }}>
    <header><h2 id={titleId}>{title}</h2>{closeable&&<GameButton aria-label="关闭弹窗" onClick={onClose}><GameIcon name="close"/></GameButton>}</header>
    <div className={styles.modalBody} tabIndex={0}>{children}</div><footer className={styles.actions}>{onConfirm&&<GameButton variant="primary" onClick={onConfirm}>确认</GameButton>}{closeable&&<GameButton onClick={onClose}>关闭</GameButton>}</footer>
  </dialog>
}
