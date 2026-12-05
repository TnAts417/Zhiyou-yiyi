'use client'
import {useId,useRef,type InputHTMLAttributes,type TextareaHTMLAttributes} from 'react'
import styles from './ui.module.css'
type Shared={label:string;error?:string;onSubmitValue?:(value:string)=>void}
export function GameInput({label,error,onSubmitValue,id,...props}:InputHTMLAttributes<HTMLInputElement>&Shared) {
  const generated=useId(),composing=useRef(false),inputId=id??generated
  return <div className={styles.field}><label htmlFor={inputId}>{label}</label><input {...props} id={inputId} aria-invalid={!!error} aria-describedby={error?inputId+'-error':undefined}
    onCompositionStart={event=>{composing.current=true;props.onCompositionStart?.(event)}} onCompositionEnd={event=>{composing.current=false;props.onCompositionEnd?.(event)}}
    onKeyDown={event=>{props.onKeyDown?.(event);if(!event.defaultPrevented&&event.key==='Enter'&&!composing.current&&!event.nativeEvent.isComposing&&event.keyCode!==229){event.preventDefault();onSubmitValue?.(event.currentTarget.value)}}}/>
    {error&&<span id={inputId+'-error'} role="alert" className={styles.error}>{error}</span>}</div>
}
export function GameTextarea({label,error,onSubmitValue,id,...props}:TextareaHTMLAttributes<HTMLTextAreaElement>&Shared) {
  const generated=useId(),composing=useRef(false),inputId=id??generated
  return <div className={styles.field}><label htmlFor={inputId}>{label}</label><textarea {...props} id={inputId} aria-invalid={!!error} aria-describedby={error?inputId+'-error':undefined}
    onCompositionStart={event=>{composing.current=true;props.onCompositionStart?.(event)}} onCompositionEnd={event=>{composing.current=false;props.onCompositionEnd?.(event)}}
    onKeyDown={event=>{props.onKeyDown?.(event);if(!event.defaultPrevented&&event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!composing.current&&!event.nativeEvent.isComposing&&event.keyCode!==229){event.preventDefault();onSubmitValue?.(event.currentTarget.value)}}}/>
    {error&&<span id={inputId+'-error'} role="alert" className={styles.error}>{error}</span>}</div>
}
