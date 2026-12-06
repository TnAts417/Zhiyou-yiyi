import {useEffect,useId,useRef,useState} from 'react';
import type {ViewProps} from './components';
import {getSearchGuide,places} from './fixtures';
import {useLive} from './live-context';
import {activeTargets,opponentTargets,type Move} from '../../lib/game';
import {ArchiveIcon} from './archive-ui/ArchiveIcon';
import panel from './court-action.module.css';

type Props=ViewProps&{exiting:boolean;error:string;onSubmit:(move:Move)=>boolean;onExited:()=>void;onClose:()=>void};
export default function ActionComposer({state,dispatch,exiting,error,onSubmit,onExited,onClose}:Props){
  const {game,draft,setDraft,conflict,resumeLatest}=useLive();
  const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLTextAreaElement>(null);
  const completed=useRef(false),callbacks=useRef({onExited,onClose});
  callbacks.current={onExited,onClose};
  const titleId=useId(),guideId=useId(),attachmentId=useId();
  const [changingTarget,setChangingTarget]=useState(false),[guideOpen,setGuideOpen]=useState(false);
  const [pickingEvidence,setPickingEvidence]=useState(false);
  const availableCards=game?.cards.filter(card=>!card.lead)??[];
  const opponents=game?opponentTargets(game):[];
  const targets=game&&state.action==='回应'?[...opponents,...activeTargets(game).filter(c=>c.owner==='user')]:opponents;
  const target=targets.find(c=>c.id===draft.target)??(!draft.target?targets[0]:undefined);
  const evidence=state.evidenceCards.find(c=>c.id===state.selectedEvidenceId);
  const guide=getSearchGuide(state,{target:target?.text});
  const invalid=conflict||Boolean(draft.target&&!target)||!draft.text.trim()||((state.action!=='回应'||!!evidence)&&!target);
  function completeExit(){if(!completed.current){completed.current=true;callbacks.current.onExited()}}
  useEffect(()=>{
    const element=dialog.current;element?.showModal();input.current?.focus({preventScroll:true});
    return()=>element?.close();
  },[]);
  useEffect(()=>{
    if(!exiting){completed.current=false;input.current?.focus({preventScroll:true});return}
    const element=dialog.current;if(!element)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const style=getComputedStyle(element);
    const duration=Math.max(...style.animationDuration.split(',').map(v=>parseFloat(v)*(v.trim().endsWith('ms')?1:1000)));
    const reduced=()=>{if(motion.matches)completeExit()};
    let cancelled=false;
    if(motion.matches||style.animationName==='none'||!duration)queueMicrotask(()=>{if(!cancelled)completeExit()});
    const fallback=window.setTimeout(completeExit,(duration||0)+100);
    motion.addEventListener('change',reduced);
    return()=>{cancelled=true;clearTimeout(fallback);motion.removeEventListener('change',reduced)};
  },[exiting]);
  function submit(){
    if(exiting||invalid||!game)return;
    onSubmit({...draft,action:state.action,target:target?.id??'',text:draft.text.trim(),cardIds:[...draft.cardIds]});
  }
  return <dialog ref={dialog} className={panel.panel} data-action-panel data-exiting={exiting} aria-labelledby={titleId}
    onCancel={e=>{e.preventDefault();callbacks.current.onClose()}}
    onAnimationEnd={e=>{if(exiting&&e.target===e.currentTarget)completeExit()}}>
    <div className={panel.frame} data-action-panel-frame aria-hidden="true"/>
    <form className={panel.form} onSubmit={e=>{e.preventDefault();submit()}}>
      <header className={panel.header} data-action-panel-header>
        <h2 id={titleId}>{state.action}陈述</h2>
        <button className={panel.close} type="button" onClick={onClose} aria-label={'关闭'+state.action+'陈述'}>×</button>
      </header>
      <div className={panel.paper} data-action-panel-paper>
        <div className={panel.body} data-action-panel-body tabIndex={0} aria-label="陈述内容">
          <section className={panel.targetGroup}>
            <div className={panel.sectionHeading}><span>{state.action}的论点</span>{targets.length>1&&<button className={panel.inline} type="button" disabled={exiting} aria-expanded={changingTarget} onClick={()=>setChangingTarget(v=>!v)}>{changingTarget?'收起目标选择':'更换目标论点'}</button>}</div>
            {changingTarget&&<select aria-label={state.action+'的论点'} disabled={exiting} value={target?.id??''} onChange={e=>setDraft({...draft,target:e.target.value})}>{targets.map(c=><option key={c.id} value={c.id}>{c.owner==='user'?'我方':'对方'} · {c.text}</option>)}</select>}
            <blockquote className={panel.target}>{target?.text??'当前没有可用论点'}</blockquote>
          </section>
          {conflict && <button type="button" onClick={resumeLatest}>回到最新进度</button>}
          <div className={panel.writing}>
            <label htmlFor="ui-draft">{state.action==='追问'?'你的问题':state.action==='异议'?'异议理由':'回应理由'}</label>
            <textarea ref={input} id="ui-draft" disabled={exiting} rows={5} value={state.draft} onChange={e=>dispatch({type:'draft',value:e.target.value})} placeholder={state.action==='追问'?'哪项定义、判断标准或依据需要进一步厘清？':state.action==='异议'?'指出需要检查的推理、遗漏的前提或反例……':'说明你的判断依据，以及材料与论点的关系……'}/>
          </div>
          <section className={panel.attachment} aria-label="行动内的可选证据">
            <div className={panel.supportBar} data-action-toolbar>
              <button type="button" disabled={exiting} className={panel.attach} aria-expanded={pickingEvidence} aria-controls={attachmentId} onClick={()=>setPickingEvidence(open=>!open)}><ArchiveIcon name="folder"/><span>{evidence?'更换证物（1/1）':'附加证物（0/1）'}</span></button>
              <button type="button" disabled={exiting} className={panel.guideToggle} aria-expanded={guideOpen} aria-controls={guideId} onClick={()=>setGuideOpen(v=>!v)}><ArchiveIcon name="search"/><span>调查提示</span><svg className={panel.chevron} viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>
            </div>
            <div id={attachmentId} className={panel.guideContent} hidden={!pickingEvidence}>
              {availableCards.length ? <>
                <label htmlFor={attachmentId+'-choice'}>选择已收录的证物</label>
                <select id={attachmentId+'-choice'} disabled={exiting} value={draft.cardIds[0]??''}
                  onChange={event=>{
                    dispatch({type:'select-evidence',id:event.target.value||null});
                    setPickingEvidence(false);
                  }}>
                  <option value="">不附加证物</option>
                  {availableCards.map(card=><option key={card.id} value={card.id}>{card.title}</option>)}
                </select>
              </> : <p>还没有收录证物。可以先查证，收录后再回庭附加。</p>}
              <button type="button" className={panel.inline} disabled={exiting}
                onClick={()=>dispatch({type:'open-room',mode:'select'})}>经大厅前往证物管理室</button>
            </div>
            {evidence&&<div className={panel.selected}><strong>{evidence.title}</strong><button className={panel.inline} type="button" disabled={exiting} onClick={()=>dispatch({type:'select-evidence',id:null})}>移除附件</button></div>}
            <section id={guideId} className={panel.guideContent} hidden={!guideOpen} aria-label="调查方向详情">
              <div><h3>待证问题</h3><p>{state.pendingQuestion||guide.goal}</p></div>
              <div><h3>调查方向</h3><p>{guide.prompt}</p></div>
              <div><h3>推荐检索词</h3><ul className={panel.keywords}>{guide.keywords.map(word=><li key={word}>{word}</li>)}</ul></div>
              <div><h3>推荐调查地点</h3><p>{places.find(p=>p.id===guide.place)?.title}</p></div>
              <div><h3>前往查证</h3><p className={panel.guideNote}>保留本次陈述与附件，返回大厅后可编辑检索词并继续调查。</p><button type="button" className={panel.inline} disabled={exiting} onClick={()=>dispatch({type:'pause-to-investigate',goal:guide.goal,keywords:guide.keywords.join(' '),place:guide.place})}>保存草稿，返回大厅查证</button></div>
            </section>
          </section>
          {error&&<p className={panel.error} role="alert">{error}</p>}
        </div>
      </div>
      <footer className={panel.footer} data-action-panel-footer>
        <div className={panel.returnOptions}>
          <button type="button" className={panel.back} onClick={onClose}><ArchiveIcon name="back"/><span>返回庭审</span></button>
          <button type="button" className={panel.back} onClick={()=>dispatch({type:'navigate',screen:'hub'})}>保存并返回大厅</button>
        </div>
        <button className={panel.submit} type="submit" disabled={exiting||invalid}>{exiting?'正在提交…':'提交'+state.action+(evidence?'（附证）':'')}</button>
      </footer>
    </form>
  </dialog>;
}
