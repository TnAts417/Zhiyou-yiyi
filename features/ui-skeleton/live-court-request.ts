import {useEffect,useRef,useState} from 'react'
import {useLive} from './live-context'
import type {CourtRequestTicket} from './court-request-guard'
export function useCourtRequest(){
  const {requests,requestBusy}=useLive()
  const owned=useRef<CourtRequestTicket|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>()=>{if(owned.current&&requests.accepts(owned.current))requests.cancel()},[requests])
  async function run<T>(path:string,body:unknown,done:(result:T)=>void){
    const input=body as {actionId?:string;id?:string;game?:{version?:number}}
    const ticket=requests.begin(input.actionId??input.id??crypto.randomUUID())
    if(!ticket)return false
    owned.current=ticket;setError('')
    try{
      const payload={...input,actionId:ticket.id,baseVersion:input.game?.version??0}
      const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
        signal:AbortSignal.any([ticket.controller.signal,AbortSignal.timeout(45000)])})
      const data=await res.json()
      if(!res.ok)throw Error(data.error||'请求失败，请重试。')
      if(!requests.accepts(ticket))return false
      if(data.actionId!==undefined&&data.actionId!==ticket.id)throw Error('行动回执不匹配，请重试。')
      if(data.baseVersion!==undefined&&data.baseVersion!==payload.baseVersion)throw Error('庭审版本已变化，请重试。')
      requests.finish(ticket);owned.current=null;done(data)
      return true
    }catch(e){if(requests.accepts(ticket))setError(e instanceof Error?e.message:'请求失败，请重试。');return false}
    finally{requests.finish(ticket);if(owned.current===ticket)owned.current=null}
  }
  return {run,busy:requestBusy,error}
}
