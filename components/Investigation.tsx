"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { ArgumentRole, Card, Game } from "../types";
import { locations, type Depth, type Place } from "../lib/locations";
import type {SearchHistory, SearchWorkspace} from "../lib/search-history";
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

type Result = NonNullable<SearchWorkspace['result']>;
const depths = [{id:"quick",label:"快速调查"},{id:"guided",label:"自主调查"},{id:"deep",label:"深度调查"}] as const;
const argumentRoles: ArgumentRole[] = ["待判断", "可能支持", "可能质疑", "可能限定"];

export default function Investigation({game,action,target,question,onCollect,onBack,workspace,onWorkspace,onSearch,onRoom}:{
  game:Game;action:string;target:string;question:string;onCollect:(card:Card)=>void;onBack:()=>void;
  workspace?:SearchWorkspace;onWorkspace:(workspace:SearchWorkspace)=>void;
  onSearch:(query:Omit<SearchHistory['records'][number],'id'|'time'|'status'|'cardKeys'|'error'>,cards:Card[],error?:string)=>void;
  onRoom:()=>void
}) {
  const recommended:Place=action==='异议'?'counterexample':action==='追问'?'witness':'archive';
  const directions=game.discussion?.directions.length?game.discussion.directions:[game.issue+' 行业样本',locations.find(item=>item.id===recommended)!.strategy];
  const [depth,setDepth] = useState<Depth>(workspace?.depth??'guided');
  const [place,setPlace] = useState<Place>(workspace?.place??recommended);
  const [keywords,setKeywords] = useState(workspace?.keywords??directions[0]);
  const [result,setResult] = useState<Result|null>(workspace?.result??null);
  const [roles,setRoles] = useState<Record<string,ArgumentRole>>({});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(workspace?.error??"");
  useEffect(()=>onWorkspace({depth,place,keywords,result,error}),[depth,place,keywords,result,error,onWorkspace]);
  const currentArgument = target;
  const request = useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);

  async function search(event:FormEvent) {
    event.preventDefault();
    if (request.current) return;
    const active = new AbortController();
    request.current = active;
    setResult(null);
    const entry={origin:'investigation' as const,topic:game.topic,issue:game.issue,goal:question||currentArgument,place,depth,query:keywords};
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/investigate",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.any([active.signal,AbortSignal.timeout(45000)]),body:JSON.stringify({depth,place,keywords,topic:game.topic,argument:currentArgument,context:[question,game.discussion?.summary,game.discussion?.inference,...game.lines.filter(l=>l.topic===game.topic).slice(-2).map(l=>l.text)].filter(Boolean).join(" ").slice(0,6000)})});
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        if(!active.signal.aborted){
          const message=failure?.error||"调查未完成，请重试。";
          setError(message);
          onSearch({...entry,query:failure?.query??entry.query,place:failure?.place??entry.place},[],message);
        }
        return;
      }
      const data:Result = await response.json();
      if (!active.signal.aborted) {
        setResult(data);
        onSearch({...entry,place:data.place,query:data.query},data.cards);
      }
    } catch (reason) {
      if (!active.signal.aborted) {
        const message=reason instanceof Error && reason.name!=="TimeoutError"?reason.message:"调查未完成，请重试。";
        setError(message);
        onSearch(entry,[],message);
      }
    } finally { if(!active.signal.aborted){request.current=null;setBusy(false);} }
  }

  return <section className="investigate-view">
    <header className="iv-heading"><div><span className="iv-kicker">庭审已暂停 · 第 {game.round} 轮</span><h1>调查地图</h1></div><button type="button" onClick={onRoom}>证物管理室</button><button className="iv-back" onClick={onBack}>返回法庭 · 已收录 {game.cards.length} 件</button></header>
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
    <p className="iv-disclosure">{result?.mode === "zhihu" ? <><b>知乎搜索结果</b> 摘要仅供寻找线索，举证前请阅读原文并核对出处。</> : result?.mode === "demo" ? <><b>证据演示</b> 当前调查使用虚构材料供练习论证。</> : <>调查结果会标明材料来源；真实摘要需打开原文核对。</>}</p>
    {error && <p role="alert">{error}</p>}
    {result && <section className="iv-results" aria-live="polite"><h2>{locations.find(p=>p.id===result.place)?.name} · 调查结果</h2><p className="iv-query">检索词　{result.query}</p>{result.organizationIncomplete&&<p>材料未完成整理，当前显示搜索摘录。</p>}
      {result.cards.length===0 && <p>{result.mode === "zhihu" ? "知乎搜索没有找到可用材料，请调整关键词。" : "演示资料库中没有匹配材料。可调整关键词，或选择其他调查地点。"}</p>}
      <div className="iv-grid">{result.cards.map(card=>{
        const savedCard = game.cards.find(c=>c.id===card.id&&(!card.receipt||c.receipt===card.receipt));
        const role = roles[card.id] ?? savedCard?.argumentRole ?? "待判断";
        const isZhihu = card.source === "zhihu";
        const displayTitle = card.title.replace(/\s*-\s*知乎\s*$/u, "").trimEnd();
        return <article className="iv-card" key={card.id}>
          <small>{isZhihu ? "知乎搜索结果" : "模拟材料"}</small><h3>{displayTitle}</h3>
          <dl className="iv-card-meta">
            <div><dt>来源形式</dt><dd>{card.sourceType ?? (isZhihu ? card.type : "演示材料")}</dd></div>
            {isZhihu&&<div><dt>读取范围</dt><dd>{card.readScope}</dd></div>}
            {isZhihu && <div><dt>作者</dt><dd>{card.author || "未提供"}</dd></div>}
            {card.updatedAt && <div><dt>更新时间</dt><dd>{card.updatedAt}</dd></div>}
          </dl>
          <p><b>材料要点</b>　{card.summary}</p>
          <p className="iv-rel"><b>庭审用途</b>　{card.courtUse ?? card.relevance}</p>
          {card.limitation && <p className="iv-limit"><b>使用限制</b>　{card.limitation}</p>}
          {card.excerpt && card.excerpt.length > 120 && <details className="iv-excerpt"><summary>查看搜索摘录</summary><p>{card.excerpt}</p></details>}
          <label className="iv-role">我认为这条材料可能用于
            <select value={role} disabled={!!savedCard} onChange={e=>setRoles({...roles,[card.id]:e.target.value as ArgumentRole})}>
              {argumentRoles.map(value=><option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          {card.url && <a href={card.url} target="_blank" rel="noreferrer">阅读原文</a>}
          <button type="button" disabled={!!savedCard} onClick={()=>onCollect({...card,argumentRole:role})}>{savedCard?"已收录":"收录证物"}</button>
        </article>
      })}</div></section>}
  </section>;
}
