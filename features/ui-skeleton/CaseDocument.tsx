import {useState,type ReactNode} from 'react';
import type {UICase} from './state';
import CourtOverlay from './CourtOverlay';
import {ArchiveAction,ArchiveTool} from './archive-ui/ArchiveAction';
import book from './case-document.module.css';

export default function CaseDocument({current,onClose,onEnter,replacing=false,children,footer}: {
 current:UICase;onClose:()=>void;onEnter?:()=>void;replacing?:boolean;children?:ReactNode;footer?:ReactNode;
}){
 const [page,setPage]=useState('case'),[confirming,setConfirming]=useState(false);
 return <CourtOverlay kind="dossier" className={`${book.dossier} ${page==='positions'?book.rightPage:''}`} title={current.title} subtitle={`思辨法庭 · 案卷 ${current.number}`} onClose={onClose}>
  <nav className={book.pager} aria-label="卷宗阅读页"><ArchiveTool icon="book" aria-pressed={page==='case'} onClick={()=>setPage('case')}>案件信息</ArchiveTool><ArchiveTool icon="speech" aria-pressed={page==='positions'} onClick={()=>setPage('positions')}>双方陈词</ArchiveTool></nav>
  <div className={book.columns}>
   <section className={book.case} data-book-page="left">
    <div className={book.reading} role="region" tabIndex={0} aria-label="案件信息">
     <div className={book.identity}><p>思辨法庭 · 案卷 {current.number}</p><h2>{current.title}</h2></div>
     <h3>原始辩题</h3><p className={book.question}>{current.question}</p><h3>案件背景</h3><p>{current.background}</p>{current.personalSituation&&<><h3>个人情况 · 玩家自述</h3><p>{current.personalSituation}</p></>}{children}
    </div>
    {(onEnter||footer)&&<div className={book.pageFooter}>
     {replacing && <p role={confirming?'alert':undefined}>{confirming?'确认替换当前本地存档并开启新场次？':'开启新场次将替换本地存档。'}</p>}
     {confirming && <button className={book.return} onClick={()=>setConfirming(false)}>保留原存档</button>}{footer}
    </div>}
   </section>
   <section className={book.positions} data-book-page="right" data-neutral={current.origin==='custom'}>
    <div className={book.reading} role="region" tabIndex={0} aria-label="双方陈词"><h3 className={book.positionTitle}>双方陈词</h3>{current.positions.map(position=><article key={position.id} data-side={position.id}><small>{position.name}</small><h4>{position.label}</h4><p>{position.summary}</p></article>)}</div>
    {onEnter&&<div className={book.pageFooter}>
     <div className={book.mobileWarning}>{replacing&&<p role={confirming?'alert':undefined}>{confirming?'确认替换当前本地存档并开启新场次？':'开启新场次将替换本地存档。'}</p>}{confirming&&<button className={book.return} onClick={()=>setConfirming(false)}>保留原存档</button>}</div>
     <ArchiveAction className={book.enter} aria-label={confirming?'确认替换并进入本案':'进入本案'} label={confirming?'确认替换并进入本案':'进入本案'} hint="" icon="folder" tone="charcoal" onClick={()=>{if(replacing&&!confirming)setConfirming(true);else onEnter()}}/></div>}
   </section>
  </div>
 </CourtOverlay>;
}
