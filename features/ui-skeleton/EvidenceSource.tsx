import type {Card} from '../../types'
import {useLive} from './live-context'
import {resolveCard} from './live-evidence'

export function CardSources({card,label='阅读原文 ↗',showLink=true}:{card:Card;label?:string;showLink?:boolean}){
  const sources=card.investigation?.sources??[{card,quote:card.excerpt}]
  return <>{sources.map(({card:source,quote})=><div key={source.id}>
    <p>{source.source==='zhihu'?'知乎':'演示材料'} · {source.author||source.sourceType||source.type} {source.readScope}</p>
    {showLink&&source.url&&<a href={source.url} target="_blank" rel="noreferrer">{card.investigation?source.title+' · ':''}{label}</a>}
    {quote&&<details><summary>查看来源摘录</summary><blockquote>{quote}</blockquote></details>}
  </div>)}</>
}

export default function EvidenceSource({id}:{id:string}){
  const {game,preCards,history}=useLive()
  const card=resolveCard(id,game?.cards??preCards,history)
  if(!card)return null
  return <div>
    {card.investigation&&<div><strong>AI 分析</strong>{card.investigation.target&&<p>调查目标 · {card.investigation.target.text}</p>}
      {card.investigation.details.map((detail,i)=><p key={i}>{detail}</p>)}</div>}
    {card.courtUse&&<p>庭审用途 · {card.courtUse}</p>}
    {!card.investigation&&<>{card.materialType&&<p>材料类型 · {card.materialType}</p>}{card.updatedAt&&<p>来源更新时间 · {card.updatedAt}</p>}{card.fetchedAt&&<p>检索时间 · {card.fetchedAt}</p>}<p>材料摘要，未经独立事实核验。</p></>}
    <CardSources card={card}/>
  </div>
}
