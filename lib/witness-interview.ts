import type {SourceCard} from '../types'
import {modelSignal} from './ai'
import {signSource} from './source-receipt'

export const witnessPrompt=`你正在一场明确标为 AI 模拟访谈的对话里扮演这份真实案例的作者。先读完整的可用案例，理解我经历了什么、何时作了选择、前后看法怎样变化。然后接着前面的聊天，用第一人称「我」来答玩家实际问的事，像当事人在聊天，一到三句即可。日常回答不要念出处或说「根据材料」。
关于真实经历，只讲案例正文或摘录明确说过的事。知乎回答的标题可能是提问者的话，标题只用于识别来处，不能写进回答者本人的经历。遇到「如果重来」，根据我已经表达的态度推演，用「我可能会」等语气，basis 用 inference。没写过的收入、学校、日期等细节不能补写，用「我当时没细说这个」一类自然的话答，basis 用 unknown。先前模拟台词只用于保持对话连贯，不能成为新事实。
把角色台词放在 answer。全是有原文支持的经历时用 source；同时讲到有据经历与角色推演时用 mixed；只有推演时用 inference；原文未说明时用 unknown。source 和 mixed 的 quotes 只摘录支持经历的对应原句，最多两段。带「如果重来」的推演台词不能进入 quotes。inference 和 unknown 使用空数组。返回 JSON {"answer":"我当时……","basis":"source","quotes":[{"sourceId":"案例 ID","quote":"案例原句"}]}。`

type PageIdentity={kind:'answer'|'article';id:string}
function pageIdentity(value:string):PageIdentity|undefined{
  try{
    const url=new URL(value,'https://www.zhihu.com')
    if(url.protocol!=='https:')return
    const answer=url.hostname==='www.zhihu.com'&&url.pathname.match(/^\/(?:question\/\d+\/)?answer\/(\d+)\/?$/)
    if(answer)return {kind:'answer',id:answer[1]}
    const article=url.hostname==='zhuanlan.zhihu.com'&&url.pathname.match(/^\/p\/(\d+)\/?$/)
    if(article)return {kind:'article',id:article[1]}
  }catch{return}
}

function bodyText(value:string){
  const entities:Record<string,string>={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '}
  return value.replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,(match,key:string)=>{
    if(key[0]!=='#')return entities[key.toLowerCase()]??match
    const point=key[1].toLowerCase()==='x'?Number.parseInt(key.slice(2),16):Number(key.slice(1))
    return point<=0x10ffff?String.fromCodePoint(point):match
  }).replace(/\s+/g,' ').trim()
}

function matchingBody(node:unknown,page:PageIdentity):string|undefined{
  if(Array.isArray(node)){
    for(const item of node){const text=matchingBody(item,page);if(text)return text}
    return
  }
  if(!node||typeof node!=='object')return
  const item=node as Record<string,unknown>
  const type=String(item['@type']??'')
  const isBody=page.kind==='answer'?type==='Answer':/Article|BlogPosting/.test(type)
  const body=page.kind==='answer'?item.text:item.articleBody
  const matches=[item.url,item['@id'],item.mainEntityOfPage].some(ref=>{
    if(typeof ref!=='string')return false
    const identity=pageIdentity(ref)
    return identity?.kind===page.kind&&identity.id===page.id
  })
  if(isBody&&matches&&typeof body==='string')return bodyText(body)
  for(const key of ['@graph','mainEntity','acceptedAnswer','suggestedAnswer']){
    const text=matchingBody(item[key],page)
    if(text)return text
  }
}

export async function readWitnessSource(source:SourceCard,signal:AbortSignal):Promise<SourceCard>{
  if(source.readScope==='原文正文'||source.readScope==='原文片段')return source
  const page=source.url&&pageIdentity(source.url)
  const secret=process.env.SOURCE_RECEIPT_SECRET?.trim()
  if(!page||!secret)return source
  const url=page.kind==='answer'?'https://www.zhihu.com/answer/'+page.id:'https://zhuanlan.zhihu.com/p/'+page.id
  // Use the precise question/answer URL when the search returned it.
  const pathname=new URL(source.url!).pathname
  const address=page.kind==='answer'&&pathname.startsWith('/question/')?'https://www.zhihu.com'+pathname:url
  try{
    const response=await fetch(address,{signal:modelSignal(signal,6500),redirect:'error',cache:'no-store'})
    if(!response.ok||!response.body)return source
    const decoder=new TextDecoder()
    let html='',size=0
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>){
      size+=chunk.byteLength
      if(size>2_500_000)return source
      html+=decoder.decode(chunk,{stream:true})
    }
    html+=decoder.decode()
    for(const [,value] of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
      let data:unknown
      try{data=JSON.parse(value)}catch{continue}
      const text=matchingBody(data,page)
      if(text&&text.length>(source.excerpt?.length??0)){
        return signSource({...source,excerpt:text.slice(0,16000),readScope:text.length>16000?'原文片段':'原文正文'},secret)
      }
    }
  }catch{signal.throwIfAborted()}
  return source
}
