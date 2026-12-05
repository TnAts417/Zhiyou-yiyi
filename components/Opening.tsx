"use client";

import { useEffect, useRef, useState } from "react";
import { featuredCase, question, type Side } from "../lib/case";
import Intake,{type PreparedCase} from './Intake';

type IconName = "scale" | "book" | "folder" | "clock" | "talk" | "search" | "flip" | "play" | "close";
export function Emblem({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    scale: <><path d="M12 3v17M7 21h10M3 7l9-2 9 2M5 7l-3 8h6L5 7Zm14 0-3 8h6l-3-8Z"/><path d="M2 15q3 5 6 0m8 0q3 5 6 0"/></>,
    book: <><path d="M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2zM12 6v15"/></>,
    folder: <><path d="M2.5 7V5.5h7l2 2h10V20h-19z"/><path d="M3 10h18"/></>,
    clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
    talk: <><path d="M3 4h15v11H9l-5 4v-4H3zM18 8h3v11h-4v2l-3-2h-3"/></>,
    search: <><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></>,
    flip: <><path d="M19 8a8 8 0 0 0-13-1L3 10m0-5v5h5M5 16a8 8 0 0 0 13 1l3-3m0 5v-5h-5"/></>,
    play: <path fill="currentColor" stroke="none" d="m7 4 14 8-14 8z"/>,
    close:<path d="m5 5 14 14M19 5 5 19"/>
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

const playbook: {icon: IconName; title:string; text:string}[] = [
  { icon:"talk", title:"交叉质询", text:"追问对手的假设，或对具体论点提出异议。" },
  { icon:"search", title:"调查举证", text:"走访四处调查地点，把收录的证物带回法庭。" },
  { icon:"flip", title:"逆转与深化问题", text:"有力理由能让对手让步。发现原问题需要细化时，可以另选新题。" }
];
export function Opening({ onStart, resume, notice }: { onStart: (side:Side, initial:string,prepared?:PreparedCase)=>void; resume?:()=>void; notice?:string }) {
  const [stance, setStance] = useState(false);
  const [prepared,setPrepared]=useState<PreparedCase>();
  const definition=prepared?.result.definition??featuredCase;
  const [selected, setSelected] = useState<Side | "">("");
  const [initial, setInitial] = useState("");
  const guide = useRef<HTMLDialogElement>(null);
  const caseHeading = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(stance) caseHeading.current?.focus()},[stance]);
  return <div className="opening">
    <header className="masthead"><div className="masthead-inner">
      <div className="wordmark"><span className="seal"><Emblem name="scale" size={25}/></span><span>知有异议</span><i/><small>思辨法庭</small></div>
      <button className="guide-link" onClick={()=>guide.current?.showModal()}><Emblem name="book" size={17}/>玩法手册</button>
    </div></header>
    <main className="archive-home">{notice&&<p role="status">{notice}</p>}
      <div className="archive-heading"><div><div className="catalog-label"><span/>{stance?"开庭准备":"思辨探索游戏"} · 阶段 A · 演示体验</div><h1 ref={caseHeading} tabIndex={-1}>{stance?"选择探索立场":"案件档案室"}</h1></div>
        {stance?<button className="quiet-button" onClick={()=>{setStance(false);setSelected('');setPrepared(undefined)}}>返回档案室</button>:resume&&<button className="quiet-button" onClick={resume}>继续上次探索</button>}
      </div>
      <div hidden={stance}><Intake onConfirm={value=>{setPrepared(value);setStance(true)}}/></div>
      {!stance?<><section className="spotlight" aria-label="精选案件">
        <div aria-hidden="true" className="poster-art"/>
        <div className="feature-copy">
          <div className="case-meta"><span className="feature-flag">精选案件</span><span>案卷 02</span></div>
          <h2><em>{featuredCase.title}</em></h2>
          <p>{question}</p><p>{featuredCase.background}</p>
          <div className="launch-row"><button className="launch" onClick={()=>setStance(true)}><Emblem name="play" size={15}/>开始探索</button></div>
          <div className="feature-meta"><span>建议 3–5 轮</span></div>
        </div>
      </section>
      <section className="playbook"><div className="section-title"><Emblem name="book" size={20}/><h2>庭审手册</h2><span/></div>
        <div className="book-grid">{playbook.map(x=><article key={x.title}><span className="book-icon"><Emblem name={x.icon} size={24}/></span><div><h3>{x.title}</h3><p>{x.text}</p></div></article>)}</div>
      </section></>:<section className="stance-panel">
        <div className="stance-summary"><div className="case-meta"><span className="feature-flag">{definition.title}</span></div><h2>{definition.question}</h2><p>{definition.background}</p></div>
        <fieldset><legend>你想为哪一方展开论证？</legend><div className="side-options">{definition.positions.map<{side:Side;title:string;text:string}>(position=>({side:position.id==="pro"?"正方":"反方",title:position.label,text:position.summary})).map(x=><label key={x.side} className={selected===x.side?"chosen":""}><input name="side" type="radio" checked={selected===x.side} onChange={()=>setSelected(x.side)}/><small>{x.side}</small><strong>{x.title}</strong><span>{x.text}</span></label>)}</div></fieldset>
        <label className="initial-label">开庭前，你怎么想？ <small>选填</small><textarea value={initial} maxLength={1200} onChange={e=>setInitial(e.target.value)} placeholder="写下一句话，结案时可以回看。"/></label>
        <button className="primary" disabled={!selected} onClick={()=>selected&&onStart(selected,initial.trim(),prepared)}><Emblem name="play" size={14}/>进入法庭</button>
      </section>}
    </main>
    <dialog className="help-dialog" ref={guide} onClick={e=>{if(e.target===guide.current)guide.current?.close()}}><div className="dialog-title"><h2>玩法手册</h2><button aria-label="关闭手册" onClick={()=>guide.current?.close()}><Emblem name="close"/></button></div>{playbook.map(x=><article key={x.title}><h3>{x.title}</h3><p>{x.text}</p></article>)}<p>你也可以修正、撤回或搁置自己的观点。随时结束探索，领取记录本场发言与未决问题的认知判决书。</p><button className="primary" onClick={()=>guide.current?.close()}>返回案件</button></dialog>
  </div>;
}
export default Opening;
