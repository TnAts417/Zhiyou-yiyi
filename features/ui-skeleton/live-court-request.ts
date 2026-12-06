import {useLive} from './live-context'
import {useCallback,useEffect,useRef,useState} from 'react'
export function useCourtRequest(){
 const {requestSignal,requestIsCurrent,conflict}=useLive()
 const current=useRef<AbortController|null>(null)
 const retry=useRef<{key:string;id:string;attempt:number}|null>(null)
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>()=>{current.current?.abort();current.current=null},[])
 async function run<T>(path:string,body:unknown,done:(result:T)=>void,key=path){
   if(current.current||conflict||!requestIsCurrent())return false
   const controller=new AbortController();current.current=controller;setBusy(true);setError('')
   const previous=retry.current
   const trace=previous?.key===key?{...previous,attempt:previous.attempt+1}:{key,id:crypto.randomUUID(),attempt:1}
   retry.current=trace
   const scope=requestSignal()
   try{
     const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-zhiyou-operation':trace.id,'x-zhiyou-attempt':String(trace.attempt)},body:JSON.stringify(body),signal:AbortSignal.any([controller.signal,scope,AbortSignal.timeout(45000)])})
     const data=await res.json()
     if(!res.ok)throw Error(data.error||'请求失败，请重试。')
     if(current.current===controller&&!controller.signal.aborted&&!scope.aborted&&requestIsCurrent()){done(data);retry.current=null;return true}
   }catch(e){if(current.current===controller&&!scope.aborted)setError(e instanceof Error?e.message:'请求失败，请重试。')}
   finally{if(current.current===controller){current.current=null;setBusy(false)}}
   return false
 }
 const cancel=useCallback(()=>current.current?.abort(),[])
 return {run,busy,error,cancel}
}
