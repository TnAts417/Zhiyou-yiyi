import { useEffect, useRef, useState } from 'react';
import { Scene, type ViewProps } from './components';
import {ArchiveAction,ArchiveTool} from './archive-ui/ArchiveAction';
import {ArchiveIcon} from './archive-ui/ArchiveIcon';
import {CardSources} from './EvidenceSource';
import {recordSearch, searchStamp, type SearchHistory} from '../../lib/search-history';
import type {IntakeResult} from '../../lib/intake-types';
import {useLive} from './live-context';
import styles from './intake-book.module.css';
import archive from './archive-ui/archive-ui.module.css';

export default function TopicIntakeView({ state, dispatch }: ViewProps) {
  const {confirmIntake}=useLive();
  const [result,setResult]=useState<IntakeResult>();
  const [history,setSearches]=useState<SearchHistory>();
  const [partialSearch,setPartialSearch]=useState<IntakeResult['search']>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  const intake=state.intake;
  const signature=JSON.stringify([intake.topic,intake.personalSituation,intake.clarification]);
  const [analyzed,setAnalyzed]=useState('');
  const valid=Boolean(result)&&analyzed===signature;
  const visibleSearch=error&&partialSearch?partialSearch:result?.search;
  const [snapshot,setSnapshot]=useState({topic:'',personalSituation:''});
  function field(name:'topic'|'personalSituation'|'clarification',value:string){
    pending.current?.abort(); pending.current=null; setBusy(false);setError('');
    dispatch({type:'intake-field',name,value});
  }
  async function analyze(){
    if(pending.current)return;
    const c=new AbortController();pending.current=c;setBusy(true);setError('');
    const submittedSignature=signature,submitted={topic:intake.topic,personalSituation:intake.personalSituation};
    try{
      const response=await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([c.signal,AbortSignal.timeout(45000)]),body:JSON.stringify({topic:intake.topic,personal:intake.personalSituation,clarification:intake.clarification})});
      const data=await response.json();
      if(c.signal.aborted)return;
      if(data.search){
        setPartialSearch(data.search);
        const stamp=searchStamp();
        setSearches(h=>recordSearch(h,{origin:'intake',topic:intake.topic,goal:intake.topic,query:data.search.query},data.search.cards,stamp,data.search.error));
      }
      if(!response.ok)throw new Error(data.error||'稍后可重试。');
      setResult(data);setAnalyzed(submittedSignature);setSnapshot(submitted);
    }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'稍后可重试。');}
    finally{if(pending.current===c){pending.current=null;setBusy(false);}}
  }
  function cancel(){pending.current?.abort();pending.current=null;setBusy(false);}
  return <div className={`${archive.theme} ${styles.scene}`}>
   <Scene name="hallInterior"/>
   <section className={styles.book} aria-label="自主议题受理" data-intake-book>
    <form className={styles.left} onSubmit={event=>{event.preventDefault();void analyze()}}>
     <header><small>思辨法庭 · 议题受理所</small><h1>议题申请书</h1><p>把你的疑问，放到庭上。</p></header>
     <div className={styles.fields}>
      <label htmlFor="topic-input">申请讨论的议题</label><textarea id="topic-input" value={intake.topic} onChange={e=>field('topic',e.target.value)} placeholder="公共争议，或与你有关的选择。"/>
      <label htmlFor="personal-input">补充个人情况（选填）</label><textarea id="personal-input" value={intake.personalSituation} onChange={e=>field('personalSituation',e.target.value)} placeholder="背景、目标、比较的选择或现实限制。"/>
      {(result?.status==='needs_clarification'||intake.clarification)&&<><label htmlFor="topic-clarify">补充题意</label><textarea id="topic-clarify" value={intake.clarification} onChange={e=>field('clarification',e.target.value)} placeholder="补充需要比较的选择与条件。"/></>}
      <p className={styles.note}>个人情况可留空；分析将结合实际检索材料。</p>
     </div>
     <footer><ArchiveTool icon="back" onClick={()=>{cancel();dispatch({type:'navigate',screen:'entrance'})}}>返回入口</ArchiveTool><ArchiveAction className={styles.action} type="submit" label={error?'重新提交分析':'提交议题申请'} hint="" icon="folder" disabled={busy||!intake.topic.trim()}/></footer>
    </form>
    <section className={styles.right} aria-label="议题受理分析">
     <header><small>{busy?'检索与分析中':result?(valid?'受理记录':'此前输入的受理记录'):'待受理'}</small><h2>{!busy&&result?.status==='ready'?result.definition.title:'议题受理分析'}</h2></header>
     <div className={styles.reading} tabIndex={0} data-intake-reading aria-live="polite" key={busy?'busy':error?'error':result?'result':'waiting'}>
      {busy?<div className={styles.waiting}><ArchiveIcon name="search"/><p>正在整理议题材料……</p><button type="button" onClick={cancel}>取消分析</button></div>:<>
       {error&&<p role="alert" className={styles.warning}>{error}</p>}
       {result&&!valid&&<p role="status" className={styles.warning}>议题内容已修改，请重新分析。以下记录对应此前输入。</p>}
       {!result&&!error&&<div className={styles.waiting}><ArchiveIcon name="gavel"/><p>每个好问题，都有展开的可能。</p><p className={styles.note}>提交后，将检索材料并分析双方观点。</p></div>}
       {result?.status==='ready'?<>
        <h3>提交的原始议题</h3><p>{snapshot.topic}</p><h3>议题背景</h3><p>{result.definition.background}</p>
        <h3>核心争议</h3>{result.definition.issues.map((issue,i)=><p key={i}>{issue.title}</p>)}
        {snapshot.personalSituation&&<><h3>玩家补充情况</h3><p>{snapshot.personalSituation}</p></>}
        {result.discussion.summary&&<><h3>情况摘要</h3><p>{result.discussion.summary}</p></>}
        {result.discussion.inference&&<><h3>待确认的分析</h3><p>{result.discussion.inference}</p></>}
        <h3>双方代表性观点</h3>{result.definition.positions.map((position,i)=><section className={styles.position} data-side={position.id} key={position.id}><h4>{position.id==='pro'?'正方':'反方'} · {position.label}</h4><p>{position.summary}</p><p>{result.positions[i]?.conditions}</p>{result.search.cards.filter(card=>result.positions[i]?.cardIds.includes(card.id)).map(card=><p key={card.id}>{card.url?<a href={card.url} target="_blank" rel="noreferrer">{card.title}</a>:card.title}</p>)}</section>)}
        {!!result.discussion.directions?.length&&<><h3>建议调查方向</h3>{result.discussion.directions.map((text,i)=><p key={i}>{text}</p>)}</>}
       </>:result&&<><h3>{result.reason}</h3><p>{result.next}</p></>}
       {visibleSearch&&<><h3>最近一次实际检索材料与来源</h3>{visibleSearch.error&&<p className={styles.warning}>{visibleSearch.error}</p>}{!visibleSearch.cards.length&&<p>本次没有可展示的材料。</p>}{visibleSearch.cards.map(card=><details key={card.id}><summary>{card.title}</summary><p>{card.summary}</p>{card.excerpt&&<p>{card.excerpt}</p>}{card.limitation&&<p>适用范围 · {card.limitation}</p>}{card.readScope&&<p>读取范围 · {card.readScope}</p>}<CardSources card={card}/></details>)}</>}
      </>}
     </div>
     <footer>{busy?<p role="status">正在等待检索与分析返回。</p>:result?.status==='ready'?<ArchiveAction className={styles.action} label="确认题意与观点，准备开庭" hint="" icon="gavel" disabled={!valid} onClick={()=>{if(valid)confirmIntake(result,history)}}/>:error?<ArchiveAction className={styles.action} label="重试分析" hint="" icon="search" disabled={!intake.topic.trim()} onClick={()=>void analyze()}/>:<p className={styles.note}>材料与分析将在此记录。</p>}</footer>
    </section>
   </section>
  </div>;
}
