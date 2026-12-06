import { useState } from 'react';
import { AssetSlot, GameDialog, PreviewTag, Scene, type ViewProps } from './components';
import { CaseDossier, Emblem } from './EntranceView';
import { skeletonAssets, type AssetName } from './assets';
import type { Screen, SkeletonState } from './state';
import hub from './hub.module.css';
import styles from './ui-skeleton.module.css';

function latestChange(state: SkeletonState) {
  const reversal = state.reversals.at(-1);
  const decision = state.deepeningRecords.at(-1);
  const decisionIndex = state.messages.findIndex(item => item.id === decision?.messageId);
  const reversalIndex = state.messages.findIndex(item => item.id === reversal?.messageId);
  const claimEdit = state.claimEdits.at(-1);
  if (claimEdit && claimEdit.afterMessages > Math.max(decisionIndex, reversalIndex)) {
    const label = { revise: '已修正观点', withdraw: '已撤回观点', defer: '已暂时搁置观点' }[claimEdit.kind];
    return `${label} · ${claimEdit.after || claimEdit.before}`;
  }
  if (decision && decisionIndex >= reversalIndex) {
    const label = { accept: '已接受深化', keep: '已保留原题', defer: '已搁置建议' }[decision.decision];
    return `${label} · ${decision.question}`;
  }
  return reversal ? `示例逆转 · ${reversal.concession}` : '暂无已记录变化';
}

export default function CaseHubView({ state, dispatch, guideDismissed, onDismissGuide }: ViewProps & { guideDismissed: boolean; onDismissGuide: () => void }) {
  const [panel, setPanel] = useState<'notes' | 'file' | null>(null);
  const current = state.activeCase;
  const courtLabel = state.closed ? '重读判决书' : state.courtHasOpened ? '继续庭审' : '首次开庭';
  const courtStatus = state.closed ? '已归档' : state.courtHasOpened ? '庭审已暂停' : '尚未开庭';
  const freshEvidence = state.collectedIds.some(id => !state.seenEvidenceIds.includes(id));
  const recommendation = !state.courtHasOpened && !guideDismissed || freshEvidence && !state.closed ? 'court'
    : state.courtHasOpened && !state.closed && state.pendingQuestion ? 'investigation' : null;
  const hasDraft = Boolean(state.draft.trim());
  const prior = state.searchHistory.filter(item => item.origin === 'intake');
  const doors: { screen: Screen; title: string; sub: string; icon: string; art: AssetName }[] = [
    { screen: 'investigation', title: '调查取证', sub: state.pendingQuestion ? '有待证问题' : '四处调查地点', icon: '▥', art: 'hubInvestigation' },
    { screen: 'court', title: '法庭', sub: courtLabel, icon: '⚖', art: 'hubCourt' },
    { screen: 'evidence-room', title: '证物管理室', sub: `已收录 ${state.collectedIds.length} 件证物`, icon: '▤', art: 'hubEvidenceRoom' },
  ];
  return <section className={hub.hubScreen} aria-label="案件大厅">
    <Scene name="caseHall" />
    <div className={hub.hubShade} aria-hidden="true" />
    <header className={hub.hubHeader}>
      <div><small>案卷 {current.number} / {current.title}</small><h1>案件大厅</h1></div>
      <button className={hub.noteButton} onClick={() => setPanel('notes')} aria-haspopup="dialog">
        <AssetSlot name="courtNotebook" /><span>本案手记</span><small>{courtStatus}{hasDraft && ' · 草稿已保留'}</small><b aria-hidden="true">↗</b>
      </button>
    </header>
    <nav className={hub.portals} aria-label="大厅三个地点">
      {doors.map(door => <button className={hub.portal} key={door.screen} data-door={door.screen} data-suggested={recommendation === door.screen}
        onClick={() => dispatch({ type: 'navigate', screen: door.screen })}>
        {skeletonAssets[door.art].src ? <AssetSlot name={door.art} className={hub.portalArt} /> : <span className={hub.portalFrame} aria-hidden="true" data-asset-slot={door.art} />}
        <span className={hub.portalSign}><span className={hub.portalIcon} aria-hidden="true">{door.icon}</span>
          <span><strong>{door.title}</strong><small>{door.sub}</small></span><b aria-hidden="true">→</b>
        </span>
      </button>)}
    </nav>
    <div className={hub.hubFooter}>
      {!state.courtHasOpened && !guideDismissed && <div className={hub.hubGuide} role="status"><Emblem /><p>从中央法庭首次开庭，阅读双方理由后选择探索立场。</p><button className={styles.textButton} onClick={onDismissGuide}>知道了</button></div>}
      {state.courtHasOpened && !state.closed && freshEvidence && <div className={hub.hubGuide} role="status"><Emblem /><p>有新收录的材料，继续庭审时可选作附件。</p></div>}
      {state.courtHasOpened && !state.closed && !freshEvidence && state.pendingQuestion && <div className={hub.hubGuide} role="status"><Emblem /><p>待证问题已记入手记，可前往调查取证。</p></div>}
      {hasDraft && <span className={hub.savedDraft}>已保留「{state.action}」草稿</span>}
    </div>
    {panel === 'notes' && <GameDialog title="本案手记" subtitle={`案卷 ${current.number} / ${current.title}`} onClose={() => setPanel(null)} wide>
      <dl className={hub.notebook}>
        <dt>当前辩题</dt><dd>{state.deepenedQuestion ?? current.question}</dd>
        <dt>庭审状态</dt><dd>{courtStatus}{state.courtHasOpened && ` · 第 ${state.round} 轮`}</dd>
        <dt>争议焦点</dt><dd>{state.courtHasOpened ? state.target.text : '首次开庭后形成争议焦点。'}</dd>
        <dt>待证问题</dt><dd>{state.pendingQuestion || '暂无待证问题。'}</dd>
        <dt>已收录证物</dt><dd>{state.collectedIds.length ? `${state.collectedIds.length} 件` : '0 件。调查后可主动收录。'}</dd>
        <dt>未提交草稿</dt><dd>{hasDraft ? `「${state.action}」${state.draft}` : '暂无未提交草稿。'}</dd>
        <dt>最近认知变化</dt><dd>{latestChange(state)}</dd>
      </dl>
      <button className={styles.secondary} onClick={() => setPanel('file')}>展开本案卷宗与案前参考 →</button>
    </GameDialog>}
    {panel === 'file' && <GameDialog title={current.title} subtitle={`案卷 ${current.number} / 案前参考`} onClose={() => setPanel(null)} wide>
      <CaseDossier current={current} />
      <section className={hub.priorSources}><h3>案前参考</h3>{prior.length ? prior.map(record => <article key={record.id}>
        <PreviewTag>旧版模拟准备记录</PreviewTag><p>{record.goal} · {record.keywords}</p>
        {state.evidenceCards.filter(card => record.evidenceIds.includes(card.id)).map(card => <details key={card.id}><summary>{card.title}</summary><p>{card.summary}</p><p>{card.limit}</p><button className={styles.secondary} disabled={state.collectedIds.includes(card.id)} onClick={() => dispatch({ type: 'collect', id: card.id })}>{state.collectedIds.includes(card.id) ? '已收录' : '收录演示材料'}</button></details>)}
      </article>) : <p>本案没有案前搜索记录。</p>}</section>
      <button className={styles.secondary} onClick={() => setPanel('notes')}>← 回到本案手记</button>
    </GameDialog>}
  </section>;
}
