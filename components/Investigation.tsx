"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Card, Game } from "../types";
import { locations, type Depth, type Place } from "../lib/locations";
import "./investigation.css";

function Landmark({place}:{place:Place}) {
  const drawing = {
    archive: <><path d="M22 44 76 20l54 24ZM27 48h98M21 92h110M17 97h119"/>{[34,54,78,101,118].map(x=><path key={x} d={`M${x} 49v37m4-37v37`}/>)}</>,
    witness: <><path d="M52 44a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm50 3a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM28 76l12-23h15l12 13h14m40 11-13-22H95l-11 12M40 75h70m-63 0-5 19m57-19 6 19M24 82h18m70 0h17M31 83l-4 13m96-13 4 13"/></>,
    counterexample: <><path d="M48 21h24m-20 0v29L30 84q-3 7 7 7h46q8 0 4-7L66 50V21M43 66h33m15-29h18m-15 0v42q1 15 12 3V37M22 96h108"/><circle cx="56" cy="74" r="2"/><circle cx="69" cy="82" r="3"/><circle cx="100" cy="68" r="2"/></>,
    forum: <><path d="M27 45h53v26H53L40 81V71H27Zm47-20h54v27h-12v10l-14-10H82M36 54h34m-34 8h22m25-29h36m-36 8h24M20 91h113"/></>,
  };
  return <svg className="landmark" viewBox="0 0 152 108" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">{drawing[place]}</svg>;
}

type Result = {mode:"demo";place:Place;query:string;cards:Card[]};
const depths = [{id:"quick",label:"快速调查"},{id:"guided",label:"自主调查"},{id:"deep",label:"深度调查"}] as const;

export default function Investigation({game,action,target,question,onCollect,onBack}:{game:Game;action:string;target:string;question:string;onCollect:(card:Card)=>void;onBack:()=>void}) {
  const recommended:Place=action==='异议'?'counterexample':action==='追问'?'witness':'archive';
  const directions=[game.issue+' 行业样本',locations.find(item=>item.id===recommended)!.strategy];
  const [depth,setDepth] = useState<Depth>('guided');
  const [place,setPlace] = useState<Place>(recommended);
  const [keywords,setKeywords] = useState(directions[0]);
  const [result,setResult] = useState<Result|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const currentArgument = target;
  const request = useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);

  async function search(event:FormEvent) {
    event.preventDefault();
    if (request.current) return;
    const active = new AbortController();
    request.current = active;
    setResult(null);
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/investigate",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.any([active.signal,AbortSignal.timeout(30000)]),body:JSON.stringify({depth,place,keywords,topic:game.topic,argument:currentArgument,context:question+" "+game.lines.filter(l => l.topic === game.topic).slice(-2).map(l=>l.text).join(" ")})});
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error || "调查未完成，请重试。");
      }
      const data:Result = await response.json();
      if (!active.signal.aborted) setResult(data);
    } catch (reason) { if(!active.signal.aborted)setError(reason instanceof Error && reason.name!=="TimeoutError" ? reason.message : "调查未完成，请重试。"); } finally { if(!active.signal.aborted){request.current=null;setBusy(false);} }
  }

  return <section className="investigate-view">
    <header className="iv-heading"><div><span className="iv-kicker">庭审已暂停 · 第 {game.round} 轮</span><h1>调查地图</h1></div><button className="iv-back" onClick={onBack}>返回法庭 · 已收录 {game.cards.length} 件</button></header>
    <div className="iv-claim"><b>{game.issue}</b><span>{currentArgument}</span>{question&&<span>庭审草稿 · {question}</span>}</div>
    <form onSubmit={search}>
      <p>待证问题 · 哪些材料能支持或限制「{currentArgument||game.issue}」？</p>
      <p>推荐地点 · {locations.find(item=>item.id===recommended)?.name}</p>
      <div className="iv-controls">{directions.map(direction=><button key={direction} type="button" disabled={busy} onClick={()=>{setKeywords(direction);if(depth==='quick')setDepth('guided')}}>{direction}</button>)}</div>
      <nav className="iv-tabs" aria-label="调查方式">{depths.map(d=><button type="button" key={d.id} aria-pressed={depth===d.id} disabled={busy} onClick={()=>setDepth(d.id)}>{d.label}</button>)}</nav>
      <div className="iv-map">{locations.map((loc)=><button type="button" key={loc.id} className={`iv-place iv-${loc.id}`} aria-pressed={depth!=="quick" && place===loc.id} disabled={busy} onClick={()=>{setPlace(loc.id);if(depth==="quick")setDepth("guided");}}><Landmark place={loc.id}/><span className="iv-place-type">{loc.focus}</span><strong>{loc.name}</strong><span>{loc.hint}</span></button>)}</div>
      {depth!=="quick" && <label className="iv-deep">{depth==="deep"?"检索关键词":"调查目标（选填）"}<input required={depth==="deep"} disabled={busy} value={keywords} onChange={e=>setKeywords(e.target.value)} placeholder="例如：导师反馈与工作项目" maxLength={160}/></label>}
      <div className="iv-controls"><span>{depth==="quick"?"根据当前论点自动选择地点":`调查地点 · ${locations.find(p=>p.id===place)?.name}`}</span><button className="iv-search" disabled={busy || (depth==="deep" && !keywords.trim())}>{busy?"正在调查…":depth==="quick"?"一键调查":"开始检索"}</button></div>
    </form>
    <p className="iv-disclosure"><b>证据演示</b> 以下材料为案件模拟素材，供练习论证。真实知乎检索尚未接入。</p>
    {error && <p role="alert">{error}</p>}
    {result && <section className="iv-results" aria-live="polite"><h2>{locations.find(p=>p.id===result.place)?.name} · 调查结果</h2><p className="iv-query">检索词　{result.query}</p>
      {result.cards.length===0 && <p>演示资料库中没有匹配材料。可调整关键词，或选择其他调查地点。</p>}
      <div className="iv-grid">{result.cards.map(card=>{
        const saved = game.cards.some(c=>c.id===card.id);
        return <article className="iv-card" key={card.id}><small>{card.type} · {card.source==="demo"?"模拟材料":"知乎摘要"}</small><h3>{card.title}</h3><p>{card.summary}</p><p className="iv-rel"><b>论证边界</b>　{card.relevance}</p>{card.url && <a href={card.url} target="_blank" rel="noreferrer">阅读原文{card.author && " · "+card.author}</a>}<button type="button" disabled={saved} onClick={()=>onCollect(card)}>{saved?"已收录":"收录证物"}</button></article>
      })}</div></section>}
  </section>;
}
