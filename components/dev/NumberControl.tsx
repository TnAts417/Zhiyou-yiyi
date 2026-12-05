'use client'
import {useEffect,useId,useState} from 'react'
import styles from './dev.module.css'
export function NumberControl({label,value,min,max,step=1,onChange}:{label:string;value:number;min:number;max:number;step?:number;onChange:(value:number)=>void}) {
  const id=useId(),[invalid,setInvalid]=useState(false),[draft,setDraft]=useState(String(value))
  useEffect(()=>{setDraft(String(value));setInvalid(false)},[value])
  function update(text:string){setDraft(text);const next=Number(text);if(text.trim()===''||!Number.isFinite(next)||next<min||next>max){setInvalid(true);return}setInvalid(false);onChange(next)}
  return <div className={styles.numeric}><label htmlFor={id}>{label}</label><div><input aria-label={label+'滑块'} type="range" min={min} max={max} step={step} value={value} onChange={event=>update(event.target.value)}/><input id={id} aria-invalid={invalid} type="number" min={min} max={max} step={step} value={draft} onChange={event=>update(event.target.value)} onBlur={()=>{if(invalid){setDraft(String(value));setInvalid(false)}}}/></div>{invalid&&<small role="alert">请输入 {min} 至 {max} 的有效数值，预览保留上次值。</small>}</div>
}
