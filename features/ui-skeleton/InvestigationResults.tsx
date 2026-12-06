import type {ReactNode} from 'react'
import type {Card,SourceCard} from '../../types'
import {CardSources} from './EvidenceSource'
import WitnessInvestigationResults from './WitnessInvestigationResults'
import InvestigationEvidenceWall from './InvestigationEvidenceWall'
import type {PlaceWorkspace,InquiryResult} from './investigation-workspace'
import styles from './ui-skeleton.module.css'
import wallStyles from './investigation-evidence-wall.module.css'

type Props={
  area:PlaceWorkspace
  result:InquiryResult
  collected:string[]
  busy:boolean
  closed:boolean
  legacyCardIds:string[]
  patch:(change:Partial<PlaceWorkspace>)=>void
  collect:(card:Card)=>void
  uncollect:(id:string)=>void
  ask:(sources:SourceCard[],key:string)=>void
  openInterview:(id:string)=>void
  caseTitle:string
  onClose:()=>void
  actions:ReactNode
}

export default function InvestigationResults({area,result,collected,busy,closed,legacyCardIds,patch,collect,uncollect,ask,openInterview,actions,caseTitle,onClose}:Props){
  const cases=result.candidates??[]
  const cards=cases.length?cases:result.cards.length?result.cards:result.sources.map(card=>({...card,lead:true}))
  const caseIds=new Set(cases.map(c=>c.id))
  function renderAction(card:Card){
    if(caseIds.has(card.id)){
      const started=!!(area.turns[card.id]?.length||area.witnessDrafts?.[card.id]?.trim())
      return <button type="button" onClick={()=>openInterview(card.id)} disabled={busy||closed}>{started?'继续访谈':'开始访谈'}</button>
    }
    if(card.lead)return <small>这条线索可继续阅读，待查证完成后再收录。</small>
    if(closed)return collected.includes(card.id)&&<small>已收录</small>
    if(collected.includes(card.id))return <>
      <button type="button" disabled={busy||legacyCardIds.includes(card.id)} onClick={()=>uncollect(card.id)}>取消收录</button>
      <small>已收录，取消后材料仍保留在搜索记录中。</small>
    </>
    return <button type="button" disabled={busy} onClick={()=>collect(card)}>收录{card.investigation?card.type:'资料卡'}</button>
  }

  function details(card:Card){
    const investigation=card.investigation
    if(investigation?.kind==='comparison'){
      const pair=investigation.sources
      const turns=area.turns[card.id]??[]
      return <>
        <section aria-label="双方观点对照">
          <h4>双方观点对照</h4>
          <div className={wallStyles.comparison}>{pair.map(({card:side,quote},i)=><article key={side.id}>
            <h4>{i===0?'观点 A':'观点 B'} · {investigation.details[i*4]}</h4>
            <p>依据 · {investigation.details[i*4+1]}</p><p>条件 · {investigation.details[i*4+2]}</p><p>看重 · {investigation.details[i*4+3]}</p>
            <CardSources card={{...side,excerpt:quote}}/>
          </article>)}</div>
          <h4>对比发现</h4>{investigation.details.slice(8).map((item,i)=><p key={i}>{item}</p>)}
        </section>
        <section aria-label="对照追问">
          <h4>追问这对观点</h4>
          {turns.map((turn,i)=><article key={i}><h4>{turn.question}</h4>
            <small>{turn.basis==='source'?'依据原文':turn.basis==='inference'?'AI 推断':'材料未说明'}</small>
            <p>{turn.answer}</p>
            {turn.quotes.map(({quote},i)=><details key={i}><summary>查看支持片段</summary><blockquote>{quote}</blockquote></details>)}
          </article>)}
          {!closed&&<form onSubmit={event=>{event.preventDefault();ask(pair.map(({card})=>card),card.id)}}>
            <label className={styles.fieldLabel} htmlFor="inquiry-question">继续提问</label>
            <input id="inquiry-question" maxLength={1000} value={area.question} onChange={event=>patch({question:event.target.value})}/>
            <button className={styles.primary} disabled={busy||!area.question.trim()}>发送问题</button>
          </form>}
        </section>
      </>
    }
    return <>
      {investigation?.target&&<blockquote>{investigation.target.id.startsWith('manual:')?'待检验原句':'对手原话'} · {investigation.target.text}</blockquote>}
      <section><h4>材料要点</h4><p>{card.summary}</p>{card.materialType&&<small>{card.materialType}</small>}</section>
      {!!investigation?.details.length&&<section><h4>AI 分析</h4>{investigation.details.map((item,i)=><p key={i}>{item}</p>)}</section>}
      {card.courtUse&&<section><h4>庭审用途</h4><p>{card.courtUse}</p></section>}
      {card.limitation&&<section><h4>使用限制</h4><p>{card.limitation}</p></section>}
      <CardSources card={card} showLink={!!card.investigation||!card.url}/>
    </>
  }

  if(cases.length)return <WitnessInvestigationResults caseTitle={caseTitle} topic={area.scope?.topic??''} query={result.query}
    cases={cases} selectedId={area.selectedCard} onSelect={id=>patch({selectedCard:id})} onClose={onClose} action={renderAction} footer={actions}/>
  return <section aria-label="调查结果">
    <InvestigationEvidenceWall cards={cards} selectedId={area.selectedCard} collectedIds={collected}
      argument={result.breakdown?.claim??area.scope?.argument??area.goal} query={result.query}
      emptyMessage={result.reason??(busy?'正在整理查证所得。':'本次没有相关结果')}
      onSelect={id=>patch({selectedCard:id})} renderDetails={details} renderAction={renderAction} actions={actions}/>
    <div className={wallStyles.record}>
      <p>本次检索词 · {result.query}{area.scope&&' · '+area.scope.topic}</p>
      {result.breakdown&&<dl><dt>待检验判断</dt><dd>{result.breakdown.claim}</dd><dt>前提</dt><dd>{result.breakdown.premise}</dd><dt>适用范围</dt><dd>{result.breakdown.scope}</dd></dl>}
      {result.reason&&cards.length>0&&<p role="status">{result.reason}</p>}
      {result.status==='unprocessed'&&!busy&&<p>材料已找到，可以继续整理。</p>}
    </div>
  </section>
}
