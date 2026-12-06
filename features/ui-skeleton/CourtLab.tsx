'use client';
import { useState } from 'react';
import CourtStage from './CourtStage';
import type { Identity, Semantic } from './court-presentation';
export default function CourtLab() {
  const [speaker, setSpeaker] = useState<Identity>('judge');
  const [semantic, setSemantic] = useState<Semantic>('judge_neutral');
  return <main style={{ background:'#25323d',color:'#eee5d3',height:'100dvh',display:'grid',gridTemplateRows:'auto 1fr' }}>
    <header style={{ padding:12,display:'flex',gap:16,flexWrap:'wrap' }}><strong>庭审 V3 校准台 · 仅开发环境</strong>
      <label>发言角色 <select aria-label="发言角色" value={speaker} onChange={e => setSpeaker(e.target.value as Identity)}>{['defense','prosecution','judge'].map(id=><option key={id}>{id}</option>)}</select></label>
      <label>语义状态 <select aria-label="语义状态" value={semantic} onChange={e => setSemantic(e.target.value as Semantic)}>{['neutral','question','answer','counter_question','objection','think','pressured','surprised','evidence','relieved','judge_neutral','judge_warning','judge_decision'].map(id=><option key={id}>{id}</option>)}</select></label>
      <a href="/" style={{color:'inherit'}}>返回游戏</a>
    </header>
    <CourtStage speaker={speaker} semantic={semantic} leftLabel="我方立场" rightLabel="对席立场" />
  </main>;
}
