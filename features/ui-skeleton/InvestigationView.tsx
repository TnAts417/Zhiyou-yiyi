import {recordSearch,searchStamp,type SearchWorkspace} from '../../lib/search-history';
import {useLive} from './live-context';
import {depthsByMode, resolveCard} from './live-evidence';
import { useEffect, useRef, useState } from 'react';
import { AssetSlot, GameDialog, PreviewTag, Scene, type ViewProps } from './components';
import InvestigationEvidenceWall from './InvestigationEvidenceWall';
import WitnessInvestigationResults from './WitnessInvestigationResults';
import HallReturnBadge from './HallReturnBadge';
import { getSearchGuide, places } from './fixtures';
import type { InvestigationMode } from './state';
import styles from './ui-skeleton.module.css';
import wallStyles from './investigation-evidence-wall.module.css';

const modes: InvestigationMode[] = ['快速调查', '自主调查', '深度调查'];
const modeHelp = {
  快速调查: '采用当前待证问题建议的地点与检索词。',
  自主调查: '按你选择的地点和调查目标组织查询。',
  深度调查: '采用你编辑的关键词，可反复比较材料。',
};

export default function InvestigationView({ state, dispatch, onReturn, playSound }: ViewProps & { onReturn: () => void; playSound: (cue: 'footsteps') => void }) {
  const { place, mode, goal, keywords, dialog, selectedId, currentRecordId } = state.research;
  const {game,preCards,setHistory,setWorkspace,history} = useLive();
  const [searching, setSearching] = useState(false);
  const request = useRef<AbortController|null>(null);
  const guide = getSearchGuide(state);
  const currentPlace = places.find(item => item.id === place)!;
  const record = state.searchHistory.find(item => item.id === currentRecordId);
  const cards = state.evidenceCards.filter(card => record?.evidenceIds.includes(card.id));
  const witnessResults = dialog === 'results' && record?.place === 'witness' && record.outcome === 'success'
    ? record.evidenceIds.flatMap(id => {
      const card = resolveCard(id, game?.cards ?? preCards, history);
      return card ? [{ id, card }] : [];
    }) : [];
  function closeDialog() {
    request.current?.abort(); request.current=null;
    setSearching(false);
    dispatch({ type:'research', patch:{dialog:null} });
  }
  useEffect(()=>()=>request.current?.abort(),[]);
  async function runSearch() {
    if(request.current || state.closed)return;
    const controller=new AbortController(); request.current=controller; setSearching(true);
    const query=(mode==='快速调查'?guide.keywords[0]:keywords.trim() || goal.trim() || guide.keywords[0]).slice(0,160);
    const entry={origin:'investigation' as const,topic:game?.topic??state.activeCase.question,issue:game?.issue,goal:goal.trim()||guide.goal,place,depth:depthsByMode[mode],query};
    const stamp=searchStamp();
    let result:SearchWorkspace['result']=null,error='';
    try {
      const res=await fetch('/api/investigate',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(45000)]),body:JSON.stringify({...entry,keywords:query,argument:state.target.text,context:[entry.goal,game?.discussion?.summary,game?.discussion?.inference,...(game?.lines??[]).filter(l=>l.topic===entry.topic).slice(-2).map(l=>l.text)].filter(Boolean).join(' ').slice(0,6000)})});
      const data=await res.json();
      if(!res.ok)throw new Error(data.error||'调查未完成');
      result=data;
    }catch(e){error=e instanceof Error?e.message:'调查未完成，请重试。'}
    if(controller.signal.aborted)return;
    setWorkspace({place,depth:entry.depth,keywords:query,result,error});
    setHistory(previous=>recordSearch(previous,{...entry,query:result?.query??query,place:result?.place??place},result?.cards??[],stamp,error));
    request.current=null;setSearching(false);
    dispatch({type:'research',patch:{dialog:'results',currentRecordId:stamp.id,selectedId:null}});
  }

  return <section className={styles.investigationScreen} aria-label="调查取证">
    <Scene key={place} name={place} />
    <div className={styles.investigationPanel}>
      <header className={styles.investigationHead}>
        <div><span className={styles.locationBadge}>调查取证 · {state.closed ? '只读档案' : state.courtHasOpened ? '庭审已暂停' : '尚未开庭'}</span><h1>{currentPlace.title}</h1><p>{currentPlace.description}</p></div>
        <HallReturnBadge hintText="前往法庭继续辩论，或回看已收集证物" onReturn={onReturn} />
      </header>
      <div className={styles.investigationWorktable}>
        <nav className={styles.locationNav} aria-label="调查地点">{places.map(item => <button key={item.id} aria-pressed={place === item.id} onClick={() => {
          playSound('footsteps');
          dispatch({ type: 'research', patch: { place: item.id } });
        }}>
          <span><strong>{item.title}</strong><em>{item.kind}</em></span><b aria-hidden="true">→</b>
        </button>)}</nav>
        <article className={styles.investigationBrief}>
          <AssetSlot name="investigationHall" className={styles.briefBackdrop} />
          <div>
            <PreviewTag>调查</PreviewTag><h2>调查手记</h2>
            <p>{state.deepenedQuestion ?? state.activeCase.question}</p>
            <dl>
              <dt>当前争议</dt><dd>{state.courtHasOpened ? state.target.text : '首次开庭后形成争议焦点。'}</dd>
              <dt>待证问题</dt><dd>{state.pendingQuestion || goal || '可先了解地点策略，或自由设置调查目标。'}</dd>
              <dt>本次工作区</dt><dd>{record ? `${record.mode} · ${record.outcome === 'success' ? record.evidenceIds.length + ' 张材料' : record.outcome === 'empty' ? '空结果' : '服务失败'}` : '尚未搜索。进入地点后由你决定是否开始调查。'}</dd>
            </dl>
            <div className={styles.investigationActions}>
              {record && <button className={styles.secondary} onClick={() => dispatch({ type: 'research', patch: { dialog: 'results' } })}>查看上次结果</button>}
              {!state.closed && <button className={styles.primary} onClick={() => dispatch({ type: 'research', patch: { dialog: 'query' } })}>调查此处 →</button>}
            </div>
          </div>
        </article>
      </div>
    </div>
    {dialog === 'query' && !state.closed && <GameDialog title="准备调查" subtitle={currentPlace.title + ' / 查找材料'} onClose={closeDialog}>
      <form onSubmit={event => { event.preventDefault(); runSearch(); }} aria-busy={searching}>
        <fieldset disabled={searching} className={styles.queryFields}>
          <div className={styles.bookTabs} aria-label="调查方式">{modes.map(item => <button key={item} type="button" aria-pressed={mode === item} onClick={() => dispatch({ type: 'research', patch: { mode: item } })}>{item}</button>)}</div>
          <p className={styles.microcopy}>{modeHelp[mode]}</p>
          <label className={styles.fieldLabel} htmlFor="ui-research-goal">调查目标</label>
          <textarea id="ui-research-goal" rows={2} value={goal} onChange={event => dispatch({ type: 'research', patch: { goal: event.target.value } })} placeholder={state.pendingQuestion || guide.goal} />
          <div className={styles.searchGuide}><p>{guide.prompt}</p><div className={styles.keywordChips}>{guide.keywords.map(word => <button key={word} type="button" onClick={() => dispatch({ type: 'research', patch: { keywords: word, mode: '深度调查' } })}>{word}</button>)}</div></div>
          <label className={styles.fieldLabel} htmlFor="ui-research-keywords">检索关键词 <small>{mode === '快速调查' ? '自动建议' : '可编辑'}</small></label>
          <input id="ui-research-keywords" value={mode === '快速调查' ? guide.keywords.join(' / ') : keywords} readOnly={mode === '快速调查'} onChange={event => dispatch({ type: 'research', patch: { keywords: event.target.value } })} placeholder={guide.keywords.join(' / ')} />
        </fieldset>
        <div className={styles.composerBottom}><button className={styles.textButton} type="button" onClick={onReturn}>返回大厅</button><button className={styles.primary} type="submit" disabled={searching}>{searching ? '正在整理结果…' : '开始调查 →'}</button></div>
        <p className={styles.microcopy} role="status">{searching ? '正在查找材料。' : '关键词将写入本地记录。每张材料都标有出处。'}</p>
      </form>
    </GameDialog>}
    {dialog === 'results' && record && witnessResults.length > 0 && <WitnessInvestigationResults
      state={state} dispatch={dispatch} record={record} results={witnessResults} onClose={closeDialog} onReturn={onReturn}
    />}
    {dialog === 'results' && witnessResults.length === 0 && <GameDialog title="调查所得" subtitle={(places.find(item => item.id === record?.place)?.title ?? currentPlace.title) + ' / 结果'} onClose={closeDialog} className={wallStyles.dialog}>
      <InvestigationEvidenceWall
        cards={cards} selectedId={selectedId} collectedIds={state.collectedIds}
        argument={state.courtHasOpened ? state.target.text : state.activeCase.question}
        query={record?.keywords || '未填写'} error={history?.records.find(r=>r.id===record?.id)?.error || (record?.outcome === 'error' ? '调查未完成。目标与检索词已保留，可重试。' : undefined)}
        closed={state.closed}
        onSelect={id => dispatch({ type: 'research', patch: { selectedId: id } })}
        onCollect={id => dispatch({ type: 'collect', id })}
        onUncollect={id => dispatch({ type: 'uncollect', id })}
        onContinue={() => dispatch({ type: 'research', patch: { dialog: 'query' } })}
        onReturn={onReturn}
      />
    </GameDialog>}
  </section>;
}
