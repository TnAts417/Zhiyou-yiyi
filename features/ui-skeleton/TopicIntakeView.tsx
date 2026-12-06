import { useEffect, useRef, useState } from 'react';
import { PreviewTag, Scene, type ViewProps } from './components';
import {recordSearch, searchStamp, type SearchHistory} from '../../lib/search-history';
import type {IntakeResult} from '../../lib/intake-types';
import {useLive} from './live-context';
import styles from './ui-skeleton.module.css';

export default function TopicIntakeView({ state, dispatch }: ViewProps) {
  const {confirmIntake}=useLive();
  const [result,setResult]=useState<IntakeResult>();
  const [history,setSearches]=useState<SearchHistory>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  const intake=state.intake;
  function field(name:'topic'|'personalSituation'|'clarification',value:string){
    pending.current?.abort(); pending.current=null; setBusy(false);setError('');setResult(undefined);
    if(name==='topic')setSearches(undefined);
    dispatch({type:'intake-field',name,value});
  }
  async function analyze(){
    if(pending.current)return;
    const c=new AbortController();pending.current=c;setBusy(true);setError('');setResult(undefined);
    try{
      const response=await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([c.signal,AbortSignal.timeout(45000)]),body:JSON.stringify({topic:intake.topic,personal:intake.personalSituation,clarification:intake.clarification})});
      const data=await response.json();
      if(c.signal.aborted)return;
      if(data.search){
        const stamp=searchStamp();
        setSearches(h=>recordSearch(h,{origin:'intake',topic:intake.topic,goal:intake.topic,query:data.search.query},data.search.cards,stamp,data.search.error));
      }
      if(!response.ok)throw new Error(data.error||'稍后可重试。');
      setResult(data);
    }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'稍后可重试。');}
    finally{if(pending.current===c){pending.current=null;setBusy(false);}}
  }
  return <div className={styles.intakeScreen}>
    <Scene name="titleBackdrop" />
    <section className={styles.intakeDesk} aria-label="自主议题受理">
      <header className={styles.paperTop}><span>INTAKE / 议题受理所</span><button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'entrance' })}>← 返回入口</button></header>
      <div className={styles.intakeLayout}>
        <div className={styles.intakeForm}>
          <p className={styles.eyebrow}>不是从答案开始</p><h1>把你的疑问，<br />放到庭上。</h1>
          <p>公共争议，或只与你有关的选择。先说说你想弄清什么。</p>
          <label className={styles.fieldLabel} htmlFor="topic-input">你想讨论的议题</label>
          <textarea id="topic-input" rows={3} value={intake.topic} onChange={event => field('topic', event.target.value)} placeholder="例如：小团队应该实行每周四天工作制吗？" />
          <label className={styles.fieldLabel} htmlFor="personal-input">补充我的情况 <small>选填</small></label>
          <textarea id="personal-input" rows={3} value={intake.personalSituation} onChange={event => field('personalSituation', event.target.value)} placeholder="你的背景、目标、正在比较的选择，或现实中的限制。不填写也可以讨论。" />
          <small className={styles.intakeHint}>这些情况将影响双方理由、检索方向与结案总结。</small>
          {(result?.status === 'needs_clarification' || intake.clarification) && <div className={styles.clarificationBox}><label className={styles.fieldLabel} htmlFor="topic-clarify">补充题意</label><p>你具体在比较哪些选择？最希望解决哪一个分歧？</p><textarea id="topic-clarify" rows={2} value={intake.clarification} onChange={event => field('clarification', event.target.value)} placeholder="补充影响讨论的条件，也可回到上方修改原题。" /></div>}
          <div className={styles.previewControls}><button className={styles.primary} disabled={busy||!intake.topic.trim()} onClick={analyze}>{busy?'正在检索与分析…':error?'重试开庭分析':'开始开庭分析 →'}</button>{error&&<p role="alert">{error}</p>}</div>
        </div>
        <div className={styles.intakeReport} aria-live="polite">
          <div className={styles.intakeSteps}><span>01 提出问题</span><i>→</i><span>02 检索与分析</span><i>→</i><span>03 确认开庭</span></div>
          {!result ? <div className={styles.intakeWaiting}><span>？</span><h2>每个好问题，<br />都有展开的可能。</h2><p>法庭会检索知乎，结合你的情况归纳两方观点；能澄清的先澄清，尽量让讨论发生。</p><div className={styles.documentLines} aria-hidden="true"><i /><i /><i /></div><small>议题受理所</small></div> : result.status === 'ready' ? <>
            <PreviewTag>开庭分析</PreviewTag><h2>{result.definition.title}</h2><blockquote>{intake.topic}</blockquote>
            <p>{result.definition.background}</p>
            {intake.personalSituation&&<div className={styles.personalNote}><small>玩家自述</small><p>{intake.personalSituation}</p><small>情况摘要</small><p>{result.discussion.summary}</p></div>}
            {result.discussion.inference&&<p>待确认的分析 · {result.discussion.inference}</p>}
            <div className={styles.intakePositions}>{result.definition.positions.map((p,i)=><section key={p.id}><h3>{p.label}</h3><p>{p.summary}</p><p>{result.positions[i].conditions}</p>{result.search.cards.filter(c=>result.positions[i].cardIds.includes(c.id)).map(c=><p key={c.id}><a href={c.url} target="_blank" rel="noreferrer">{c.title}</a></p>)}</section>)}</div>
            <button className={styles.primary} onClick={()=>confirmIntake(result,history)}>确认题意与观点，准备开庭 →</button>
          </> : <div className={styles.intakeOutcome}><span className={styles.outcomeSeal}>{result.status==='needs_clarification'?'澄清':'待完善'}</span><h2>{result.reason}</h2><p>{result.next}</p></div>}
        </div>
      </div>
    </section>
  </div>;
}
