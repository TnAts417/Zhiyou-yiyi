import { useEffect, useRef, useState } from 'react';
import { GameDialog, PreviewTag, type ViewProps } from './components';
import { CaseDossier } from './EntranceView';
import CaseNotebook from './CaseNotebook';
import { skeletonAssets } from './assets';
import { ArchiveIcon, ArchivePlaque } from './archive-ui';
import { hallEntrances, hallGeometry, hallLightMask } from './hall-scene';
import type { SkeletonState } from './state';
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
  return reversal ? `逆转 · ${reversal.concession}` : '暂无已记录变化';
}

export default function CaseHubView({ state, dispatch, guideDismissed, onDismissGuide, overlayBlocked = false }: ViewProps & { guideDismissed: boolean; onDismissGuide: () => void; overlayBlocked?: boolean }) {
  const [panel, setPanel] = useState<'notes' | 'file' | null>(null);
  const scene = useRef<HTMLElement>(null);
  const noteButton = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [imageFailed, setImageFailed] = useState(false);
  const [pointerDoor, setPointerDoor] = useState<string | null>(null);
  const [keyboardDoor, setKeyboardDoor] = useState<string | null>(null);
  const leaveTimer = useRef<number | undefined>(undefined);
  const blocked = overlayBlocked || panel !== null;
  const activeDoor = blocked ? null : pointerDoor ?? keyboardDoor;
  function clearFocus() { window.clearTimeout(leaveTimer.current); setPointerDoor(null); setKeyboardDoor(null); }
  function enterDoor(screen: string) { window.clearTimeout(leaveTimer.current); if (!blocked) setPointerDoor(screen); }
  function leaveDoor() { leaveTimer.current = window.setTimeout(() => setPointerDoor(null), 110); }
  useEffect(() => { if (blocked) { window.clearTimeout(leaveTimer.current); setPointerDoor(null); setKeyboardDoor(null); } }, [blocked]);
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);
  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function closeNotes() {
    setPanel(null);
    // The native modal must leave the top layer before its trigger can receive focus.
    window.requestAnimationFrame(() => noteButton.current?.focus({ preventScroll: true }));
  }
  const geometry = hallGeometry(size.width, size.height);
  const compact = geometry.compact || imageFailed;
  const current = state.activeCase;
  const courtLabel = state.closed ? '重读判决书' : state.courtHasOpened ? '继续庭审' : '首次开庭';
  const courtStatus = state.closed ? '已归档' : state.courtHasOpened ? '庭审已暂停' : '尚未开庭';
  const freshEvidence = state.collectedIds.some(id => !state.seenEvidenceIds.includes(id));
  const hasDraft = Boolean(state.draft.trim());
  const nextStep = state.closed ? '本案已归档，可重读判决书与庭审笔录。'
    : hasDraft ? '草稿已保留，可继续庭审，恢复未提交的陈述。'
    : state.pendingQuestion ? '有待调查的问题，可前往调查取证核对材料。'
    : freshEvidence ? '新证物可用，可在证物管理室整理，或继续庭审选择附件。'
    : state.courtHasOpened ? '可继续庭审，或自行前往调查取证。'
    : '从中央法庭首次开庭，阅读双方理由后选择探索立场。';
  const status = {
    investigation: state.pendingQuestion ? '有待调查' : '查阅资料与线索',
    court: !state.closed && hasDraft ? '草稿已保留' : courtLabel,
    'evidence-room': `已收录 ${state.collectedIds.length} 件${freshEvidence ? ' · 新证物可用' : ''}`,
  };
  const prior = state.searchHistory.filter(item => item.origin === 'intake');
  return <section ref={scene} className={hub.hubScreen} aria-label="案件大厅" data-hall-scene data-compact={compact} data-hall-active={activeDoor ?? 'none'}>
    <div className={hub.world} data-hall-world data-scale={geometry.scale} data-dx={geometry.dx} data-dy={geometry.dy}
      style={{ width: geometry.width, height: geometry.height, left: geometry.dx, top: geometry.dy }} aria-hidden="true">
      {!imageFailed && <><img className={hub.baseExposure} src={skeletonAssets.hallInterior.src!} alt="" draggable={false} onError={() => setImageFailed(true)}/>
        {hallEntrances.map(door => <img key={door.screen} className={hub.localExposure} src={skeletonAssets.hallInterior.src!} alt="" draggable={false}
          data-hall-light={door.screen} data-active={activeDoor === door.screen} style={{ maskImage: hallLightMask(door.light), WebkitMaskImage: hallLightMask(door.light) }}/>)}</>}
    </div>
    <div className={hub.hubShade} aria-hidden="true" />
    <button ref={noteButton} className={hub.noteButton} onPointerEnter={clearFocus} onFocus={clearFocus} onClick={() => setPanel('notes')} aria-haspopup="dialog">
      <ArchiveIcon name="book"/><span><strong>本案手记</strong><small>{hasDraft && !state.closed ? '草稿已保留' : courtStatus}</small></span>
    </button>
    {imageFailed && <p className={hub.resourceNotice} role="status">主厅画面暂不可用，可通过下方地点继续探索。</p>}
    <nav className={hub.portals} aria-label="大厅三个地点" inert={blocked}>
      {hallEntrances.map(door => {
        const left = Math.min(geometry.dx + door.x * geometry.width, geometry.dx + door.anchor * geometry.width - geometry.plaqueWidth / 2);
        const top = geometry.dy + door.y * geometry.height;
        const right = Math.max(geometry.dx + (door.x + door.width) * geometry.width, geometry.dx + door.anchor * geometry.width + geometry.plaqueWidth / 2);
        return <button type="button" className={hub.portal} key={door.screen} data-door={door.screen}
        style={compact ? undefined : { left, top, width: right-left, height: geometry.anchorY + geometry.plaqueHeight / 2 - top }}
        onPointerEnter={() => enterDoor(door.screen)} onPointerLeave={leaveDoor} onPointerDown={() => setKeyboardDoor(null)}
        onFocus={event => { if (event.currentTarget.matches(':focus-visible') && !blocked) setKeyboardDoor(door.screen); }} onBlur={() => setKeyboardDoor(null)}
        aria-label={`${door.title}：${status[door.screen]}`} onClick={() => dispatch({ type: 'navigate', screen: door.screen })}>
        {!compact && <span className={hub.hotspot} data-hall-hotspot={door.screen} aria-hidden="true"
          style={{ left: geometry.dx + door.x * geometry.width - left, top: 0, width: door.width * geometry.width, height: door.height * geometry.height, clipPath: `polygon(${door.outline.split(' ').map(pair => pair.split(',').join('% ') + '%').join(',')})` }}>
        </span>}
        <span className={hub.sign} style={compact ? undefined : { left: geometry.dx + door.anchor * geometry.width-left, top: geometry.anchorY-top, width: geometry.plaqueWidth, height: geometry.plaqueHeight }}>
          <ArchivePlaque title={door.title} status={status[door.screen]} icon={door.icon}/>
        </span>
      </button>; })}
    </nav>
    <div className={hub.hubFooter} data-hall-guidance aria-live="polite">
      {(!guideDismissed || state.courtHasOpened) && <p>{nextStep}</p>}
      {!state.courtHasOpened && !guideDismissed && <button onClick={onDismissGuide} aria-label="收起首次开庭提示">知道了</button>}
    </div>
    {panel === 'notes' && <CaseNotebook state={state} courtStatus={courtStatus} nextStep={nextStep} latestChange={latestChange(state)} onClose={closeNotes} onExpand={() => setPanel('file')}/>}
    {panel === 'file' && <GameDialog title={current.title} subtitle={`案卷 ${current.number} / 案前参考`} onClose={closeNotes} className={hub.notebookDialog} wide>
      <CaseDossier current={current} />
      <section className={hub.priorSources}><h3>案前参考</h3>{prior.length ? prior.map(record => <article key={record.id}>
        <PreviewTag>案前搜索</PreviewTag><p>{record.goal} · {record.keywords}</p>
        {state.evidenceCards.filter(card => record.evidenceIds.includes(card.id)).map(card => <details key={card.id}><summary>{card.title}</summary><p>{card.summary}</p><p>{card.limit}</p><button className={styles.secondary} disabled={state.collectedIds.includes(card.id)} onClick={() => dispatch({ type: 'collect', id: card.id })}>{state.collectedIds.includes(card.id) ? '已收录' : '收录材料'}</button></details>)}
      </article>) : <p>本案没有案前搜索记录。</p>}</section>
      <button className={styles.secondary} onClick={() => setPanel('notes')}>← 回到本案手记</button>
    </GameDialog>}
  </section>;
}
