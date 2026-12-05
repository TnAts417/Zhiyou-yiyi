'use client'
import {useState} from 'react'
import type {Card,Game} from '../types'
import type {SearchHistory} from '../lib/search-history'
import {locations} from '../lib/locations'

export function Evidence({c,unverified=false}:{c:Card;unverified?:boolean}){
  if(unverified) return <article className="panel"><h3>{c.title}</h3><p>历史证物 · 来源未核验</p></article>
  return <article className="panel"><small>{c.type} · {c.source==='demo'?'演示材料':'知乎摘要'}</small><h3>{c.title}</h3><p>{c.summary}</p><small>{c.courtUse??c.relevance}</small>{c.limitation&&<p>{c.limitation}</p>}{c.readScope&&<p>读取范围 · {c.readScope}</p>}{c.argumentRole&&<p>我的初步用途 · {c.argumentRole}</p>}{c.excerpt&&<details><summary>查看搜索摘录</summary><p>{c.excerpt}</p></details>}{c.url&&<p><a href={c.url} target="_blank" rel="noreferrer">阅读原文 · {c.author||'知乎'}</a></p>}</article>
}

export default function EvidenceRoom({game,history,selected,target,action,from,onBack,onSelect,onCollect,onRemove}:{
  game:Game;history?:SearchHistory;selected?:string;target:string;action?:string;from:string;
  onBack:()=>void;onSelect:(id?:string)=>void;onCollect:(card:Card)=>void;onRemove:(id:string)=>void
}) {
  const [tab,setTab]=useState('本次选证')
  const current=game.cards.find(card=>card.id===selected)
  return <section className="panel stack" aria-labelledby="evidence-room-title">
    <div className="toolbar"><h1 id="evidence-room-title">证物管理室</h1><button onClick={onBack}>{from==='investigation'?'返回调查':'返回庭审'}</button></div>
    <nav className="toolbar" aria-label="证物管理">{['本次选证','已收集证物','搜索记录'].map(label=><button key={label} aria-pressed={tab===label} onClick={()=>setTab(label)}>{label}</button>)}</nav>
    {tab==='本次选证'&&<><h2>本次选证</h2>{action?<><p>{action}{target&&' · '+target}</p>
      {current?<><Evidence c={current}/><button onClick={()=>onSelect()}>移除当前附件</button></>:<p>尚未选择证物。</p>}
      <button onClick={()=>setTab('已收集证物')}>{current?'更换证物':'从已收集证物选取'}</button></>:<p>目前没有待提交的行动，可以查看和收录材料。</p>}</>}
    {tab==='已收集证物'&&<><h2>已收集证物</h2>{!game.cards.length&&<p>本场还没有收录证物。</p>}{game.cards.map(card=>{
      const used=game.lines.map((line,index)=>({line,index})).filter(({line})=>line.cardIds?.includes(card.id)||line.evidence?.cards.some(item=>item.id===card.id))
      return <div key={card.id} className="stack"><Evidence c={card}/>{card.id===selected&&<p>本次已选</p>}
        {used.length>0&&<details><summary>历史已使用 · {used.length} 次</summary>{used.map(({line,index})=><div key={index}>
          <p>第 {line.round} 轮 · {line.topic} · {line.action??'举证'}</p><p>{line.evidence?.target.text??game.claims.find(claim=>claim.id===line.target)?.text??line.target}</p><p>{line.text}</p>{game.lines[index+1]?.speaker==='judge'&&<p>{game.lines[index+1].text}</p>}
        </div>)}</details>}
        <div className="toolbar">{action&&card.id!==selected&&<button onClick={()=>{onSelect(card.id);setTab('本次选证')}}>选作附件</button>}
          {!used.some(({line})=>!line.evidence)&&<button onClick={()=>onRemove(card.id)}>取消收录</button>}</div>
      </div>
    })}</>}
    {tab==='搜索记录'&&<><h2>搜索记录</h2>{!history?.records.length&&<p>本场还没有搜索记录。</p>}
      {[...history?.records??[]].reverse().map(record=><details key={record.id} className="panel">
        <summary>{record.query||record.goal||'自动检索'} · {record.status==='success'?'找到材料':record.status==='empty'?'没有结果':'搜索失败'}</summary>
        <p>{record.origin==='intake'?'开庭前':'庭审调查'} · {new Date(record.time).toLocaleString()} · {record.topic}{record.issue&&' · '+record.issue}</p>
        <p>{record.goal} {locations.find(place=>place.id===record.place)?.name} {record.depth&&{quick:'快速调查',guided:'自主调查',deep:'深度调查'}[record.depth]}</p>
        {record.error&&<p>{record.error}</p>}
        {record.cardKeys.map(key=>{
          const card=history?.cards[key]
          if(!card)return null
          const collected=game.cards.some(item=>item.id===card.id&&(!card.receipt||item.receipt===card.receipt))
          return <div key={key}><Evidence c={card}/><button disabled={collected} onClick={()=>onCollect(card)}>{collected?'已收录':'收录证物'}</button></div>
        })}
      </details>)}</>}
  </section>
}
