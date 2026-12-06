import {AsyncLocalStorage} from 'node:async_hooks'
import {randomUUID} from 'node:crypto'
import {ModelError} from './ai'

const trace=new AsyncLocalStorage<{operation:string; attempt:number; route:string}>()

export async function traceRequest(route:string,request:Request,run:()=>Promise<Response>){
  const operation=request.headers.get('x-zhiyou-operation')??''
  const attempt=Number(request.headers.get('x-zhiyou-attempt')??1)
  return trace.run({
    route,operation:/^[\w-]{1,80}$/.test(operation)?operation:randomUUID(),
    attempt:Number.isSafeInteger(attempt)&&attempt>0?attempt:1,
  },async()=>{
    const started=performance.now()
    const response=await run()
    console.info({...trace.getStore(),stage:'请求结束',status:response.status,elapsedMs:Math.round(performance.now()-started)})
    return response
  })
}

export function logStage(stage:string,details:Record<string,unknown>,failed=false){
  const log=failed?console.warn:console.info
  log({...trace.getStore(),stage,...details})
}

export async function timedStage<T>(stage:string,run:()=>Promise<T>|T):Promise<T>{
  const started=performance.now()
  try{
    const result=await run()
    logStage(stage,{kind:'ok',elapsedMs:Math.round(performance.now()-started)})
    return result
  }catch(error){
    logStage(stage,{kind:error instanceof ModelError?error.kind:error instanceof Error?error.name:'unexpected',
      reason:error instanceof ModelError?error.reason:undefined,elapsedMs:Math.round(performance.now()-started)},true)
    throw error
  }
}
