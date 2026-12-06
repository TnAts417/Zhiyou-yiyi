'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { StanceView } from './CaseViews';
import EntranceView from './EntranceView';
import CaseHubView from './CaseHubView';
import CourtView from './CourtView';
import InvestigationView from './InvestigationView';
import EvidenceRoomView from './EvidenceRoomView';
import { DeepeningView, VerdictView } from './ReviewViews';
import EvidenceBook from './EvidenceBook';
import { GameDialog, PreviewTag } from './components';
import { screens } from './fixtures';
import { initialState, skeletonReducer, type SkeletonState } from './state';
import { SESSION_KEY, decodeSession, encodeSession } from './storage';
import styles from './ui-skeleton.module.css';

const OPENING_DURATION = 2600;

export default function UISkeleton() {
  const [state, dispatch] = useReducer(skeletonReducer, initialState);
  const [overlay, setOverlay] = useState<'menu' | 'record' | null>(null);
  const [opening, setOpening] = useState(false);
  const [checkpoint, setCheckpoint] = useState<SkeletonState | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [guideDismissed, setGuideDismissed] = useState(false);
  const main = useRef<HTMLElement>(null);
  const lastSaved = useRef<string | null>(null);
  const storageConflict = useRef(false);
  const confirmLock = useRef(false);
  const atGate = opening || ['entrance', 'case-file', 'intake'].includes(state.screen);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      lastSaved.current = raw;
      if (raw) {
        const saved = decodeSession(raw);
        if (!saved) setSaveNotice('上次的存档格式有误。你可以从大门进入新案件。');
        else if (saved.hasSession) setCheckpoint(saved);
        else dispatch({ type: 'restore-state', state: saved });
      }
    } catch {
      setSaveNotice('浏览器存储不可用，进度保留在本次页面中。');
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || checkpoint || state === initialState || storageConflict.current) return;
    try {
      if (localStorage.getItem(SESSION_KEY) !== lastSaved.current) {
        storageConflict.current = true;
        setSaveNotice('其他标签页已更新本地存档。此页的进度将保留在内存中。');
        return;
      }
      const raw = encodeSession(state);
      if (raw !== lastSaved.current) {
        localStorage.setItem(SESSION_KEY, raw);
        lastSaved.current = raw;
      }
    } catch {
      setSaveNotice('本地保存失败，当前进度仍保留。刷新可能丢失进度。');
    }
  }, [state, loaded, checkpoint]);

  useEffect(() => {
    if (!opening) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setOpening(false), reduced ? 220 : OPENING_DURATION);
    return () => window.clearTimeout(timer);
  }, [opening]);

  const visibleScreen = atGate ? 'entrance' : state.screen;
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
  }, [visibleScreen]);

  function confirmDossier() {
    if (confirmLock.current || state.screen !== 'case-file') return;
    confirmLock.current = true;
    setCheckpoint(null);
    setGuideDismissed(false);
    setOpening(true);
    dispatch({ type: 'prepare-mvp' });
  }

  function returnToEntrance() {
    setOverlay(null);
    if (state.hasSession) setCheckpoint(state);
    confirmLock.current = false;
    dispatch({ type: 'restore-state', state: { ...initialState, intake: state.intake } });
  }

  const props = { state, dispatch };
  return <div className={styles.root} data-overlay={opening ? 'opening' : undefined}>
    <a className={styles.skipLink} href="#ui-main">跳到游戏内容</a>
    <header className={styles.gameHud} inert={opening}>
      <button className={styles.brand} onClick={() => setOverlay('menu')} aria-label="知有异议，打开游戏菜单"><span>异</span><b>知有异议</b></button>
      <div className={styles.hudCase}><small>{atGate ? '思辨法庭' : `案卷 ${state.activeCase.number}`}</small>{!atGate && <span>{state.activeCase.title}</span>}</div>
      <div className={styles.hudRight}><PreviewTag>本地演示</PreviewTag>{!atGate && <button onClick={() => setOverlay('record')}>笔录</button>}<button onClick={() => setOverlay('menu')}>菜单</button></div>
    </header>
    {saveNotice && <div className={styles.saveNotice} role="status">{saveNotice}<button onClick={() => setSaveNotice('')} aria-label="关闭存档提示">×</button></div>}
    <main id="ui-main" ref={main} tabIndex={-1} className={styles.gameViewport} aria-label={screens.find(item => item.id === visibleScreen)?.title} aria-busy={!loaded}>
      <div key={visibleScreen} className={styles.screenTransition}>
        {!loaded ? <div className={styles.bootStatus} role="status">正在读取本地案卷…</div> : <>
          {atGate && <EntranceView opening={opening} dossier={state.screen === 'case-file'} restoredCase={checkpoint}
            intakeDraft={checkpoint?.intake.topic ?? state.intake.topic}
            onShowDossier={() => dispatch({ type: 'navigate', screen: 'case-file' })}
            onCloseDossier={() => dispatch({ type: 'navigate', screen: 'entrance' })}
            onConfirm={confirmDossier} onSkip={() => setOpening(false)}
            onResume={() => { if (checkpoint) { dispatch({ type: 'restore-state', state: checkpoint }); setCheckpoint(null); } }} />}
          {visibleScreen === 'hub' && <CaseHubView {...props} guideDismissed={guideDismissed} onDismissGuide={() => setGuideDismissed(true)} />}
          {visibleScreen === 'stance' && <StanceView {...props} />}
          {visibleScreen === 'court' && <CourtView {...props} />}
          {visibleScreen === 'investigation' && <InvestigationView {...props} />}
          {visibleScreen === 'evidence-room' && <EvidenceRoomView {...props} />}
          {visibleScreen === 'deepening' && <DeepeningView {...props} />}
          {visibleScreen === 'verdict' && <VerdictView {...props} />}
        </>}
      </div>
    </main>
    {overlay === 'record' && <EvidenceBook {...props} onClose={() => setOverlay(null)} />}
    {overlay === 'menu' && <GameDialog title="游戏菜单" subtitle="知有异议" onClose={() => setOverlay(null)}>
      <p>模拟调查和预写片段用于体验游戏流程。自由陈述保存到本地笔录。</p>
      <div className={styles.menuActions}>
        <button className={styles.primary} onClick={() => setOverlay(null)}>继续探索 →</button>
        {!atGate && <button className={styles.secondary} onClick={returnToEntrance}>保存并返回大门</button>}
      </div>
      <p className={styles.menuNote}>进度保存在当前浏览器。开始新案会替换本场存档。点击对白可显示全文，按 Esc 可关闭窗口。</p>
    </GameDialog>}
  </div>;
}
