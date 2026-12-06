import { useEffect, useRef, useState } from 'react';
import { AssetSlot, GameDialog, PreviewTag, Scene, type ViewProps } from './components';
import { evidenceAssets } from './assets';
import { getSearchGuide, places } from './fixtures';
import type { InvestigationMode, SearchRecord } from './state';
import styles from './ui-skeleton.module.css';

const modes: InvestigationMode[] = ['快速调查', '自主调查', '深度调查'];
const modeHelp = {
  快速调查: '采用当前待证问题建议的地点与检索词。',
  自主调查: '按你选择的地点和调查目标组织查询。',
  深度调查: '采用你编辑的关键词，可反复比较材料。',
};

export default function InvestigationView({ state, dispatch }: ViewProps) {
  const { place, mode, goal, keywords, dialog, selectedId, currentRecordId } = state.research;
  const [outcome, setOutcome] = useState<SearchRecord['outcome']>('success');
  const [searching, setSearching] = useState(false);
  const timer = useRef<number | null>(null);
  const guide = getSearchGuide(state);
  const currentPlace = places.find(item => item.id === place)!;
  const record = state.searchHistory.find(item => item.id === currentRecordId);
  const cards = state.evidenceCards.filter(card => record?.evidenceIds.includes(card.id));
  const card = cards.find(item => item.id === selectedId) ?? cards[0];
  const saved = Boolean(card && state.collectedIds.includes(card.id));
  const pause = () => dispatch({ type: 'navigate', screen: 'hub' });
  function closeDialog() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setSearching(false);
    dispatch({ type: 'research', patch: { dialog: null } });
  }
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  function runSearch() {
    if (timer.current !== null || state.closed) return;
    const quick = mode === '快速调查';
    dispatch({ type: 'research', patch: {
      goal: goal.trim() || state.pendingQuestion || guide.goal,
      keywords: quick ? guide.keywords.join(' / ') : keywords.trim() || guide.keywords.join(' / '),
      place: quick ? guide.place : place,
    } });
    setSearching(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setSearching(false);
      dispatch({ type: 'search', outcome, at: new Date().toISOString() });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 90 : 400);
  }

  return <section className={styles.investigationScreen} aria-label="调查取证">
    <Scene key={place} name={place} />
    <div className={styles.investigationPanel}>
      <header className={styles.investigationHead}>
        <div><span className={styles.locationBadge}>调查取证 · {state.closed ? '只读档案' : state.courtHasOpened ? '庭审已暂停' : '尚未开庭'}</span><h1>{currentPlace.title}</h1><p>{currentPlace.description}</p></div>
        <button className={styles.secondary} onClick={pause}>← 返回大厅</button>
      </header>
      <div className={styles.investigationWorktable}>
        <nav className={styles.locationNav} aria-label="调查地点">{places.map(item => <button key={item.id} aria-pressed={place === item.id} onClick={() => dispatch({ type: 'research', patch: { place: item.id } })}>
          <span><strong>{item.title}</strong><em>{item.kind}</em></span><b aria-hidden="true">→</b>
        </button>)}</nav>
        <article className={styles.investigationBrief}>
          <AssetSlot name="investigationHall" className={styles.briefBackdrop} />
          <div>
            <PreviewTag>模拟调查</PreviewTag><h2>调查手记</h2>
            <p>{state.deepenedQuestion ?? state.activeCase.question}</p>
            <dl>
              <dt>当前争议</dt><dd>{state.courtHasOpened ? state.target.text : '首次开庭后形成争议焦点。'}</dd>
              <dt>待证问题</dt><dd>{state.pendingQuestion || goal || '可先了解地点策略，或自由设置调查目标。'}</dd>
              <dt>本次工作区</dt><dd>{record ? `${record.mode} · ${record.outcome === 'success' ? record.evidenceIds.length + ' 张模拟材料' : record.outcome === 'empty' ? '模拟空结果' : '模拟服务失败'}` : '尚未搜索。进入地点后由你决定是否开始调查。'}</dd>
            </dl>
            <div className={styles.investigationActions}>
              {record && <button className={styles.secondary} onClick={() => dispatch({ type: 'research', patch: { dialog: 'results' } })}>查看上次结果</button>}
              {!state.closed && <button className={styles.primary} onClick={() => dispatch({ type: 'research', patch: { dialog: 'query' } })}>调查此处 →</button>}
            </div>
          </div>
        </article>
      </div>
    </div>
    {dialog === 'query' && !state.closed && <GameDialog title="准备调查" subtitle={currentPlace.title + ' / 本地演示'} onClose={closeDialog}>
      <form onSubmit={event => { event.preventDefault(); runSearch(); }} aria-busy={searching}>
        <fieldset disabled={searching} className={styles.queryFields}>
          <div className={styles.bookTabs} aria-label="调查方式">{modes.map(item => <button key={item} type="button" aria-pressed={mode === item} onClick={() => dispatch({ type: 'research', patch: { mode: item } })}>{item}</button>)}</div>
          <p className={styles.microcopy}>{modeHelp[mode]}</p>
          <label className={styles.fieldLabel} htmlFor="ui-research-goal">调查目标</label>
          <textarea id="ui-research-goal" rows={2} value={goal} onChange={event => dispatch({ type: 'research', patch: { goal: event.target.value } })} placeholder={state.pendingQuestion || guide.goal} />
          <div className={styles.searchGuide}><p>{guide.prompt}</p><div className={styles.keywordChips}>{guide.keywords.map(word => <button key={word} type="button" onClick={() => dispatch({ type: 'research', patch: { keywords: word, mode: '深度调查' } })}>{word}</button>)}</div></div>
          <label className={styles.fieldLabel} htmlFor="ui-research-keywords">检索关键词 <small>{mode === '快速调查' ? '自动建议' : '可编辑'}</small></label>
          <input id="ui-research-keywords" value={mode === '快速调查' ? guide.keywords.join(' / ') : keywords} readOnly={mode === '快速调查'} onChange={event => dispatch({ type: 'research', patch: { keywords: event.target.value } })} placeholder={guide.keywords.join(' / ')} />
          <label className={styles.fieldLabel} htmlFor="search-outcome">模拟调查结果</label>
          <select id="search-outcome" className={styles.previewSelect} value={outcome} onChange={event => setOutcome(event.target.value as SearchRecord['outcome'])}><option value="success">返回模拟卡片</option><option value="empty">没有相关结果</option><option value="error">服务调用失败</option></select>
        </fieldset>
        <div className={styles.composerBottom}><button className={styles.textButton} type="button" onClick={pause}>← 返回大厅</button><button className={styles.primary} type="submit" disabled={searching}>{searching ? '正在整理模拟结果…' : '开始模拟调查 →'}</button></div>
        <p className={styles.microcopy} role="status">{searching ? '正在整理本地样卡。' : '关键词将写入本地记录。材料来自固定演示样本。'}</p>
      </form>
    </GameDialog>}
    {dialog === 'results' && <GameDialog title="调查所得" subtitle={(places.find(item => item.id === record?.place)?.title ?? currentPlace.title) + ' / 模拟结果'} onClose={closeDialog} wide>
      <p className={styles.queryContext}>本次关键词 · {record?.keywords || '未填写'}</p>
      {card ? <div className={styles.bookLayout}>
        <div className={styles.evidenceTiles} aria-label="调查所得的材料">{cards.map(item => <button key={item.id} aria-pressed={card.id === item.id} onClick={() => dispatch({ type: 'research', patch: { selectedId: item.id } })}>
          <small>{state.collectedIds.includes(item.id) ? '已收录' : item.type}</small><AssetSlot name={evidenceAssets[item.id] ?? 'evidenceTime'} /><strong>{item.title}</strong>
        </button>)}</div>
        <article className={styles.evidenceDetail}>
          <AssetSlot name="evidencePaper" className={styles.paperTexture} />
          <PreviewTag>模拟材料 · 来源为本地示例</PreviewTag><h3>{card.title}</h3><p>{card.summary}</p><h4>适用范围</h4><p>{card.limit}</p>
          {!state.closed && <button className={saved ? styles.secondary : styles.primary} disabled={saved} onClick={() => dispatch({ type: 'collect', id: card.id })}>{saved ? '已收入卷宗 ✓' : '收录这件证物 ＋'}</button>}
          <p className={styles.collectionNotice} role="status">{saved ? '已收录。你可以在庭审行动中选择附证。' : '未收录的结果也会保存在搜索记录中。'}</p>
        </article>
      </div> : <div className={styles.emptyBook} role={record?.outcome === 'error' ? 'alert' : 'status'}><h3>{record?.outcome === 'error' ? '调查暂未完成' : '本次没有相关结果'}</h3><p>{record?.outcome === 'error' ? '本次模拟服务异常。目标与检索词已保留，可重试。' : '本次模拟没有返回材料。可换词、换地点或返回大厅。'}</p></div>}
      <div className={styles.resultsBottom}>{!state.closed && <button className={styles.textButton} onClick={() => { if (record?.outcome === 'error') setOutcome('success'); dispatch({ type: 'research', patch: { dialog: 'query' } }); }}>{record?.outcome === 'error' ? '重新调查' : '继续调查'}</button>}<button className={styles.primary} onClick={pause}>返回大厅 →</button></div>
    </GameDialog>}
  </section>;
}
