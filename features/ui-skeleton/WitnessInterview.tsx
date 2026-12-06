import {useEffect,useRef,useState} from 'react'
import type {SourceCard} from '../../types'
import InterviewFrame from '../../components/interview/InterviewFrame'
import ChatMessage from '../../components/interview/ChatMessage'
import RecommendedQuestions from '../../components/interview/RecommendedQuestions'
import chat from '../../components/interview/interview.module.css'
import type {InquiryTurn} from './investigation-workspace'
import styles from './ui-skeleton.module.css'

type Props={
  caseTitle:string
  topic:string
  witness:SourceCard
  suggestions:string[]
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

export default function WitnessInterview({caseTitle,topic,witness,suggestions,turns,draft,busy,error,closed,onBack,onDraft,onSend,onCollect,isCollected}:Props){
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

  return <dialog ref={modal} className={chat.liveDialog} aria-label="AI 模拟访谈"
    onCancel={event=>{event.preventDefault();onBack()}}>
    <InterviewFrame caseTitle={caseTitle} topic={topic} title="证人访谈室" subtitle="AI 模拟访谈" onClose={onBack}>
      <aside className={chat.directory}>
        <div className={chat.sourceProfile}>
          <small>本次知乎案例</small><h3>{witness.title}</h3><p>{witness.author} · {witness.readScope??'仅搜索摘要'}</p>
          <p>{witness.summary}</p>
          <button type="button" onClick={onBack}>← 返回调查结果</button>
        </div>
      </aside>
      <section className={chat.chatPanel}>
        <header className={chat.chatHeader}><div className={chat.chatTitle}><h2>与案例证人的访谈</h2><p>AI 模拟访谈</p></div>
          {witness.url&&<a className={chat.sourceButton} href={witness.url} target="_blank" rel="noreferrer">查看原始材料（知乎） ↗</a>}
        </header>
        <div ref={timeline} className={chat.transcript} role="log" aria-label="访谈聊天记录"><div className={chat.transcriptInner}>
          {turns.map((turn,index)=><div key={index}>
            <ChatMessage message={{id:'q'+index,role:'player',text:turn.question}}/>
            <ChatMessage message={{id:'a'+index,role:'witness',text:turn.answer}}>
              {(turn.basis==='inference'||turn.basis==='mixed')&&<small>含角色推演</small>}
              <TestimonyActions turn={turn} witness={witness} busy={busy} closed={closed} onCollect={onCollect} isCollected={isCollected}/>
            </ChatMessage>
          </div>)}
          {awaiting&&<><ChatMessage message={{id:'sending',role:'player',text:sent}}/><p role="status">证人正在回答…</p></>}
          {error&&<p role="alert">{error}</p>}
          {busy&&!awaiting&&<p role="status">{busy}…</p>}
        </div></div>
        {!length&&!busy&&!closed&&suggestions.length>0&&<RecommendedQuestions questions={suggestions} onAsk={onDraft}/>}
        <form className={chat.composer} onSubmit={event=>{event.preventDefault();send(draft)}}>
          <div className={chat.composerRow}><input aria-label="给证人发消息" placeholder="输入你想询问的问题……" value={draft} maxLength={1000}
            disabled={!!busy||closed} onChange={event=>onDraft(event.target.value)}/>
            <button disabled={!!busy||closed||!draft.trim()} type="submit">{error&&draft.trim()?'重试':'发送'}</button></div>
        </form>
      </section>
    </InterviewFrame>
  </dialog>
}
