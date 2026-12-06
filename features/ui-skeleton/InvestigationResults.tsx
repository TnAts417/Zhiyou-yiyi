import type {Card,SourceCard} from '../../types'
import {CardSources} from './EvidenceSource'
import {type PlaceWorkspace,type InquiryResult} from './investigation-workspace'
import styles from './ui-skeleton.module.css'

type Props={
  area:PlaceWorkspace
  result:InquiryResult
  collected:string[]
  busy:boolean
  patch:(change:Partial<PlaceWorkspace>)=>void
  collect:(card:Card)=>void
  ask:(sources:SourceCard[],key:string)=>void
  testimony:(card:SourceCard,quote?:string)=>void
}

export default function InvestigationResults({area,result,collected,busy,patch,collect,ask,testimony}:Props){
  const current=result.cards.find(c=>c.id===area.selectedCard)??result.cards[0]
  const cases=result.candidates??[]
  const witness=cases.find(c=>c.id===area.selectedSource)
  const pair=current?.investigation?.kind==='comparison'?current.investigation.sources:undefined
  const followupSources=witness?[witness]:pair?.map(({card})=>card)
  const followupKey=witness?.id??current?.id
  const turns=followupKey?area.turns[followupKey]??[]:[]
  const collectButton=(card:Card)=><button className={styles.primary} disabled={busy||collected.includes(card.id)} onClick={()=>collect(card)}>
    {collected.includes(card.id)?'已收录':'收录'+(card.investigation?card.type:'资料卡')}
  </button>
  return <div className={styles.inquiryResults}>
    <p>本次检索词 · {result.query}</p>
    {result.breakdown&&<dl><dt>待检验判断</dt><dd>{result.breakdown.claim}</dd><dt>前提</dt><dd>{result.breakdown.premise}</dd><dt>适用范围</dt><dd>{result.breakdown.scope}</dd></dl>}
    {result.reason&&<p role="status">{result.reason}</p>}
    {result.status==='unprocessed'&&!busy&&<p>材料已找到，可以继续整理。</p>}
    {cases.length>0&&<section aria-label="可访谈案例"><h3>选择真实案例</h3><div className={styles.bookTabs}>{cases.map(card=><button key={card.id} aria-pressed={witness?.id===card.id} onClick={()=>patch({selectedSource:card.id,question:''})}>{card.title}</button>)}</div>
      {!witness&&cases.map(card=><details key={card.id}><summary>{card.title}</summary><p>{card.summary}</p><CardSources card={card}/></details>)}
    </section>}
    {witness&&<article className={styles.inquiryPaper}><small>AI 模拟访谈 · 基于单个真实案例</small><h3>{witness.title}</h3><p>{witness.summary}</p><CardSources card={witness}/>
      <button className={styles.secondary} disabled={busy||!witness.excerpt} onClick={()=>testimony(witness)}>收录案例摘录</button>
    </article>}
    {pair&&current?.investigation&&<section aria-label="双方观点对照">
      <h3>双方观点对照</h3>
      <div className={styles.inquiryVersus}>{pair.map(({card,quote},i)=><article className={styles.inquiryPaper} key={card.id}>
        <small>{i===0?'观点 A':'观点 B'}</small><h4>{current.investigation!.details[i*4]}</h4>
        <p>依据 · {current.investigation!.details[i*4+1]}</p><p>条件 · {current.investigation!.details[i*4+2]}</p><p>看重 · {current.investigation!.details[i*4+3]}</p>
        <CardSources card={{...card,excerpt:quote}}/>
      </article>)}</div>
      <div className={styles.inquiryPaper}><h4>对比发现</h4>{current.investigation.details.slice(8).map(item=><p key={item}>{item}</p>)}{collectButton(current)}</div>
    </section>}
    {current&&!pair&&<section aria-label="可收录材料">
      {result.cards.length>1&&<div className={styles.bookTabs}>{result.cards.map(c=><button key={c.id} aria-pressed={current.id===c.id} onClick={()=>patch({selectedCard:c.id})}>{c.title}</button>)}</div>}
      <article className={styles.inquiryPaper}><small>{current.investigation?current.type:current.source==='demo'?'演示资料卡':'资料卡'}</small><h3>{current.title}</h3>
        {current.investigation?.target&&<blockquote>{current.investigation.target.id.startsWith('manual:')?'待检验原句':'对手原话'} · {current.investigation.target.text}</blockquote>}
        <p>{current.summary}</p>{current.materialType&&<small>{current.materialType}</small>}
        {current.investigation&&<><h4>AI 分析</h4>{current.investigation.details.map(item=><p key={item}>{item}</p>)}</>}
        {current.courtUse&&<p>庭审用途 · {current.courtUse}</p>}{current.limitation&&<p>适用范围 · {current.limitation}</p>}
        <CardSources card={current}/>{collectButton(current)}
      </article>
    </section>}
    {followupSources&&followupKey&&<section aria-label={witness?'模拟访谈对话':'对照追问'}>
      <h3>{witness?'继续访谈':'追问这对观点'}</h3>
      {turns.map((turn,i)=><article className={styles.inquiryPaper} key={i}><h4>{turn.question}</h4>
        <small>{turn.basis==='source'?'依据原文':turn.basis==='inference'?'AI 推断':'材料未说明'}</small>
        <p>{turn.answer}</p>
        {turn.quotes.map(({quote,sourceId},i)=><details key={i}><summary>查看支持片段</summary><blockquote>{quote}</blockquote>
          {witness&&sourceId===witness.id&&turn.basis==='source'&&<button className={styles.secondary} disabled={busy} onClick={()=>testimony(witness,quote)}>收录这段证言</button>}
        </details>)}
      </article>)}
      <form onSubmit={event=>{event.preventDefault();ask(followupSources,followupKey)}}>
        <label className={styles.fieldLabel} htmlFor="inquiry-question">继续提问</label>
        <input id="inquiry-question" maxLength={1000} value={area.question} onChange={event=>patch({question:event.target.value})}/>
        <button className={styles.primary} disabled={busy||!area.question.trim()}>发送问题</button>
      </form>
    </section>}
    {!current&&!cases.length&&result.sources.length>0&&<section aria-label="已找到的线索"><h3>已找到的线索</h3>
      {result.sources.map(card=><details key={card.id}><summary>{card.title}</summary><p>{card.summary}</p><CardSources card={card}/></details>)}
    </section>}
  </div>
}
