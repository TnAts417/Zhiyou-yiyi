import {useEffect,useRef,useState} from 'react'
export function useCourtRequest(){
 const current=useRef<AbortController|null>(null)
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>()=>{current.current?.abort();current.current=null},[])
 async function run<T>(path:string,body:unknown,done:(result:T)=>void){
   if(current.current)return
   const controller=new AbortController();current.current=controller;setBusy(true);setError('')
   try{
     const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(45000)])})
     const data=await res.json()
     if(!res.ok)throw Error(data.error||'请求失败，请重试。')
     if(current.current===controller)done(data)
   }catch(e){if(current.current===controller)setError(e instanceof Error?e.message:'请求失败，请重试。')}
   finally{if(current.current===controller){current.current=null;setBusy(false)}}
 }
 return {run,busy,error}
}
