import {useEffect,useRef,useState} from 'react'
import type {SourceCard} from '../../types'
import {Emblem} from './EntranceView'
import type {InquiryTurn} from './investigation-workspace'
import styles from './ui-skeleton.module.css'

type Props={
  witness:SourceCard
  turns:InquiryTurn[]
  draft:string
  busy:string
  error:string
  closed:boolean
  onBack:()=>void
  onDraft:(value:string)=>void
  onSend:(question:string)=>void
  onCollect:(quote:string)=>void
  isCollected:(quote:string)=>boolean
}

function openingQuestions(witness:SourceCard){
  const text=witness.title+' '+witness.summary
  if(/转行|换工作|换岗/.test(text))return ['你是在什么情况下决定换方向的？','你之前的经历对转行有什么帮助？']
  if(/导师|论文|读研|研究生/.test(text))return ['读研期间，哪段经历最影响你的选择？','你当时获得了哪些指导或支持？']
  if(/项目|岗位|入职|工作/.test(text))return ['你当时具体负责哪些工作？','这段工作经历给你带来了哪些变化？']
  return ['这段经历是从什么情况开始的？','文中哪些条件影响了你的选择？']
}

function TestimonyActions({turn,witness,busy,closed,onCollect,isCollected}:Pick<Props,'witness'|'busy'|'closed'|'onCollect'|'isCollected'>&{turn:InquiryTurn}){
  const [selection,setSelection]=useState('')
  const quotes=turn.basis==='source'||turn.basis==='mixed'
    ? [...new Set(turn.quotes.filter(ref=>ref.sourceId===witness.id).map(ref=>ref.quote))]
    : []
  if(!quotes.length)return null
  const available=quotes.filter(quote=>!isCollected(quote))
  const preview=available.includes(selection)
  const collected=available.length<quotes.length
  return <div className={styles.testimonyActions}>
    <div className={styles.testimonyControls}>
      {!!available.length&&!closed&&<button type="button" className={styles.textButton} disabled={!!busy} aria-expanded={preview}
        onClick={()=>setSelection(preview?'':available[0])}>收录为证言</button>}
      {collected&&<small role="status">已收录</small>}
      <details><summary>查看依据</summary>{quotes.map(quote=><blockquote key={quote}>{quote}</blockquote>)}</details>
    </div>
    {preview&&<section className={styles.testimonyPreview} aria-label="证言预览">
      <strong>证言要点 · 原文节选</strong>
      {available.length>1
        ? <fieldset><legend>选择要收录的片段</legend>{available.map(quote=><label key={quote}>
          <input type="radio" checked={selection===quote} disabled={!!busy} onChange={()=>setSelection(quote)}/><span>{quote}</span>
        </label>)}</fieldset>
        : <blockquote>{selection}</blockquote>}
      <p><small>来源 · {witness.author?'知乎 · '+witness.author:'知乎'} · {witness.readScope??'仅搜索摘要'}</small></p>
      {witness.url&&<a href={witness.url} target="_blank" rel="noreferrer">查看原文 · {witness.title} ↗</a>}
      <div>
        <button type="button" className={styles.textButton} disabled={!!busy} onClick={()=>setSelection('')}>取消</button>
        <button type="button" className={styles.primary} disabled={!!busy||closed} onClick={()=>onCollect(selection)}>确认收录</button>
      </div>
    </section>}
  </div>
}

export default function WitnessInterview({witness,turns,draft,busy,error,closed,onBack,onDraft,onSend,onCollect,isCollected}:Props){
  const modal=useRef<HTMLDialogElement>(null)
  const timeline=useRef<HTMLDivElement>(null)
  const [sent,setSent]=useState('')
  const awaiting=busy==='正在回答'
  const {length}=turns

  useEffect(()=>{
    const element=modal.current
    const viewport=window.visualViewport
    function resize(){
      if(!viewport)return
      element?.style.setProperty('--interview-viewport',viewport.height+'px')
      element?.style.setProperty('--interview-offset',viewport.offsetTop+'px')
    }
    element?.showModal()
    resize()
    viewport?.addEventListener('resize',resize)
    viewport?.addEventListener('scroll',resize)
    return ()=>{
      viewport?.removeEventListener('resize',resize)
      viewport?.removeEventListener('scroll',resize)
      element?.close()
    }
  },[])
  useEffect(()=>{
    const current=timeline.current
    if(current)current.scrollTop=current.scrollHeight
  },[length,awaiting,error])

  function send(question:string){
    if(!question.trim()||busy||closed)return
    setSent(question.trim())
    onSend(question)
  }

  return <dialog ref={modal} className={styles.gameDialog+' '+styles.interviewDialog} aria-labelledby="witness-title"
    onCancel={event=>{event.preventDefault();onBack()}}>
    <header className={styles.interviewHeader}>
      <button className={styles.textButton} onClick={onBack} autoFocus>← 返回调查结果</button>
      <div className={styles.interviewIdentity}>
        <span className={styles.interviewBadge}>AI 模拟访谈</span>
        <h2 id="witness-title">{witness.title}</h2>
        {witness.url&&<a href={witness.url} target="_blank" rel="noreferrer">查看知乎来源 · {witness.readScope??'仅搜索摘要'} ↗</a>}
      </div>
    </header>
    <div ref={timeline} className={styles.interviewLog} role="log" aria-label="访谈聊天记录">
      {!length&&!awaiting&&<div className={styles.interviewStarter}><p>从这段经历开始聊</p>
        {openingQuestions(witness).map(question=><button key={question} disabled={!!busy||closed} onClick={()=>onDraft(question)}>{question} ↗</button>)}
      </div>}
      {turns.map((turn,index)=><div className={styles.interviewExchange} key={index}>
        <p className={styles.interviewQuestion}>{turn.question}</p>
        <div className={styles.interviewWitness}>
          <span className={styles.interviewAvatar}><Emblem/></span>
          <div className={styles.interviewBubble}>
            <p>{turn.answer}</p>
            {(turn.basis==='inference'||turn.basis==='mixed')&&<small>含角色推演</small>}
            <TestimonyActions turn={turn} witness={witness} busy={busy} closed={closed} onCollect={onCollect} isCollected={isCollected}/>
          </div>
        </div>
      </div>)}
      {awaiting&&<div className={styles.interviewExchange}><p className={styles.interviewQuestion}>{sent}</p>
        <div className={styles.interviewWitness}><span className={styles.interviewAvatar}><Emblem/></span><p className={styles.interviewBubble}>证人正在回答…</p></div>
      </div>}
    </div>
    <form className={styles.interviewComposer} onSubmit={event=>{event.preventDefault();send(draft)}}>
      {error&&<p role="alert">{error}</p>}
      {busy&&!awaiting&&<p role="status">{busy}…</p>}
      <div className={styles.interviewInput}>
        <textarea aria-label="给证人发消息" placeholder="输入你想问的问题" value={draft} rows={1} maxLength={1000}
          disabled={awaiting||closed} onChange={event=>onDraft(event.target.value)}/>
        <button className={styles.primary} disabled={!!busy||closed||!draft.trim()} type="submit">{error&&draft.trim()?'重试':'发送'}</button>
      </div>
    </form>
  </dialog>
}
