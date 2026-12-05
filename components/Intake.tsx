'use client'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {recordSearch,searchStamp,type SearchHistory} from '../lib/search-history'
import type {IntakeResult} from '../lib/intake-types'

export type PreparedCase={result:Extract<IntakeResult,{status:'ready'}>;history?:SearchHistory}

export default function Intake({onConfirm}:{onConfirm:(prepared:PreparedCase)=>void}){
  const [topic,setTopic]=useState('')
  const [personal,setPersonal]=useState('')
  const [clarification,setClarification]=useState('')
  const [result,setResult]=useState<IntakeResult>()
  const [history,setHistory]=useState<SearchHistory>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])

  function editInput(update:()=>void){
    update()
    setResult(undefined)
    setError('')
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(request.current||!topic.trim())return
    const controller=new AbortController()
    request.current=controller
    setBusy(true)
    setError('')
    setResult(undefined)
    try{
      const response=await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({topic,personal,clarification}),
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(45000)])})
      const data=await response.json()
      if(controller.signal.aborted)return
      if(data.search){
        const {query,cards,error:searchError}=data.search
        const stamp=searchStamp()
        setHistory(previous=>recordSearch(previous,{origin:'intake',topic,goal:topic,query},cards,stamp,searchError))
      }
      if(!response.ok) throw new Error(data.error||'请稍后重试。')
      setResult(data)
    }catch(reason){
      if(!controller.signal.aborted) setError('分析暂未完成，可重试。'+(reason instanceof Error&&reason.name!=='TimeoutError'?reason.message:''))
    }finally{
      if(request.current===controller){request.current=null;setBusy(false)}
    }
  }

  return <section className="panel stack">
    <h2>发起自主议题</h2>
    <form className="stack" onSubmit={submit}>
      <label>想讨论的议题<input required maxLength={300} value={topic} disabled={busy} onChange={event=>editInput(()=>{
        setTopic(event.target.value);setClarification('');setHistory(undefined)
      })}/></label>
      <label>补充我的情况（选填）<textarea maxLength={1200} rows={2} value={personal} disabled={busy} onChange={event=>editInput(()=>setPersonal(event.target.value))}/></label>
      {(result?.status==='needs_clarification'||clarification)&&<label>补充说明<textarea maxLength={1000} rows={2} disabled={busy} value={clarification} onChange={event=>setClarification(event.target.value)}/></label>}
      <button className="primary" disabled={busy||!topic.trim()}>{busy?'正在查找知乎材料并分析…':error?'重试开庭分析':result?.status==='needs_clarification'?'重新分析':'开始开庭分析'}</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {result?.status==='ready'?<div className="stack">
      <h3>{result.definition.title}</h3><p>待确认议题 · {result.definition.question}</p><p>{result.definition.background}</p>
      <details>
        <summary>查看五个候选案名</summary>
        <p>推荐理由 · {result.naming.reason}</p>
        <ol>{result.naming.candidates.map((candidate,index)=><li key={index}>
          <strong>{candidate.title}</strong> · {candidate.style}{index+1===result.naming.recommended&&' · 推荐'}
          <p>{candidate.subtitle}</p><p>{candidate.imagery}</p>
        </li>)}</ol>
      </details>
      {result.discussion.personal&&<p>你的补充 · {result.discussion.personal}</p>}
      {result.discussion.summary&&<p>情况摘要 · {result.discussion.summary}</p>}
      {result.discussion.inference&&<p>待确认的分析 · {result.discussion.inference}</p>}
      {result.definition.positions.map((position,index)=><article key={position.id} className="panel">
        <h4>{position.label}</h4><p>{position.summary}</p><p>成立条件 · {result.positions[index].conditions}</p>
        {result.positions[index].cardIds.length?<ul>{result.search.cards.filter(card=>result.positions[index].cardIds.includes(card.id)).map(card=><li key={card.id}><a href={card.url} target="_blank" rel="noreferrer">{card.title}</a> · 知乎搜索摘要</li>)}</ul>:<p>这方暂未找到直接材料，开庭后可继续查证。</p>}
      </article>)}
      <p>建议争点 · {result.definition.issues.map(issue=>issue.title).join('、')}</p>
      {result.discussion.directions.length>0&&<p>调查方向 · {result.discussion.directions.join('、')}</p>}
      <button className="primary" onClick={()=>onConfirm({result,history})}>确认案件并选择立场</button>
    </div>:result&&<div role="status"><h3>{result.status==='needs_clarification'?'开庭前请补充一点':'暂不能开庭'}</h3><p>{result.reason}</p><p>{result.next}</p></div>}
  </section>
}
