'use client';
import {CourtFXLayer,CourtFXSettings,useCourtFX} from './CourtFX';
import CourtStage from './CourtStage';
import archive from './archive-ui/archive-ui.module.css';
import styles from './court-fx.module.css';
import {useState} from 'react';
import type {CourtFXKind} from './court-fx';
export default function CourtFXLab(){
  const [manual,setManual]=useState(false);
  const fx=useCourtFX(!manual),[side,setSide]=useState<'正方'|'反方'>('正方');
  const titles={objection:'测试异议',question:'测试追问',evidence:'测试举证',reversal:'测试逆转'} as const;
  return <main className={archive.theme+' '+styles.lab} style={{height:'100dvh',background:'#182027',color:'#eee3cd',position:'relative'}}>
    <CourtStage speaker={(fx.current?.kind==='reversal'?fx.current.affected:fx.current?.actor??side)==='正方'?'defense':'prosecution'} semantic={fx.current?.kind==='reversal'?'pressured':fx.current?.kind==='question'?'question':fx.current?.kind==='objection'?'objection':'neutral'} playerSide={side} leftLabel="正方 · 蓝席" rightLabel="反方 · 红席"/>
    <nav style={{position:'absolute',bottom:20,left:20,right:20,zIndex:50,display:'flex',gap:10,flexWrap:'wrap',padding:12,background:'#172027ee'}}>
      <strong style={{fontFamily:'var(--archive-display)'}}>仅供演出测试 · 不调用 AI、不写入庭审</strong>
      <button onClick={()=>setSide(s=>s==='正方'?'反方':'正方')}>测试发起方：{side}</button>
      {(Object.keys(titles) as (keyof typeof titles)[]).map(kind=><button key={kind} onClick={()=>fx.enqueue([{id:side+':'+kind,kind:kind as CourtFXKind,actor:side,affected:kind==='reversal'?(side==='正方'?'反方':'正方'):undefined,text:kind==='evidence'?'测试证据卡 · 仅供版式预览':kind==='reversal'?'测试让步：我撤回这项绝对判断。':'测试发言文本 · 仅供演出预览',mode:'测试演出'}])}>{titles[kind]}</button>)}
      <button onClick={fx.cancel}>取消队列</button><label><input type="checkbox" checked={manual} onChange={e=>setManual(e.target.checked)}/>逐帧核对（手动跳过）</label>
    </nav>
    <CourtFXLayer event={fx.current} onSkip={fx.skip} reduced={fx.reduced} flash={fx.settings.flash}/><CourtFXSettings fx={fx}/>
  </main>;
}
