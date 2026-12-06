import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { ViewProps } from './components';
import type { RoomTab } from './state';
import type { RoomSound } from './useEntranceSound';
import EvidenceDossier from './EvidenceDossier';
import styles from './evidence-room.module.css';
import {getSearchGuide} from './fixtures';
import HallReturnBadge from './HallReturnBadge';

const assets = '/assets/evidence-room/';
const areas = {
  collected: { title: '已收集证物', note: '已经归档的调查材料', unit: '份证物' },
  selected: { title: '本次选证', note: '为当前庭审准备的证物', unit: '份已选' },
  history: { title: '历史证物', note: '每次调查留下的线索', unit: '条记录' },
} as const;
type Area = RoomTab;
type Drawer = Exclude<Area, 'selected'>;
type PlaySound = (cue: RoomSound) => void;

type Drawers = { current: Area | null; target: Area | null; ledgerReady: boolean };
type DrawerAction = { type: 'toggle' | 'closed'; id: Area } | { type: 'dismiss' } | { type: 'ledger-ready' };
function drawerReducer(state: Drawers, action: DrawerAction): Drawers {
  if (action.type === 'dismiss') return { ...state, target: null };
  if (action.type === 'ledger-ready') {
    return state.current === 'selected' ? { ...state, ledgerReady: true } : state;
  }
  if (action.type === 'closed') {
    return state.current === action.id && state.target !== state.current
      ? { current: state.target, target: state.target, ledgerReady: false } : state;
  }
  const target = state.target === action.id ? null : action.id;
  return { ...state, current: state.current ?? target, target };
}

function EvidenceAreaLabel({ area, count, hint, evidenceTitle }: { area: Area; count: number; hint: string; evidenceTitle?: string }) {
  const { title, note, unit } = areas[area];
  return <label htmlFor={`evidence-room-${area}`} className={styles.plaque}>
    <strong>{title}</strong>
    <span className={styles.count}>{String(count).padStart(2, '0')} {unit}</span>
    <small>{evidenceTitle ?? note}</small>
    <span className={styles.hint} aria-hidden="true">{hint}</span>
  </label>;
}

function CabinetInteraction({ id, count, open, onClick, onClosed }: {
  id: Drawer; count: number; open: boolean; onClick: () => void; onClosed: () => void;
}) {
  const hint = open ? '点击收回' : '点击打开';
  return <div className={styles.area} data-area={id} data-open={open}>
    <button type="button" id={`evidence-room-${id}`} className={styles.hotspot}
      aria-label={`${areas[id].title}，${count} ${areas[id].unit}，${hint}`} aria-expanded={open}
      aria-controls={open ? 'room-dossiers' : undefined} onClick={onClick} />
    <img className={styles.drawer} id={`room-drawer-${id}`} alt="" draggable={false}
      onTransitionEnd={event => { if (!open && event.propertyName === 'opacity') onClosed(); }}
      src={assets + (id === 'collected' ? 'drawer-evidence-open.webp' : 'drawer-history-open.webp')} />
    <EvidenceAreaLabel area={id} count={count} hint={hint} />
  </div>;
}

function PageTurnLayer({ turning, folding }: { turning: boolean; folding: boolean }) {
  return <span aria-hidden="true" className={styles.binding}>
    <span className={styles.leaf} data-turning={turning} data-folding={folding}>
      <span className={styles.front}><img src={assets + 'ledger-page-front.webp'} alt="" draggable={false} /></span>
      <span className={styles.back}><img src={assets + 'ledger-page-back.webp'} alt="" draggable={false} /></span>
    </span>
  </span>;
}

function EvidenceLedger({ evidenceTitle, open, closing, ready, onClick, onReady }: {
  evidenceTitle?: string; open: boolean; closing: boolean; ready: boolean; onClick: () => void; onReady: () => void;
}) {
  const book = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open || ready) return;
    let live = true;
    const animation = book.current?.querySelector('[data-turning]')?.getAnimations()[0];
    // A reduced-motion setting (including a mid-turn change) may cancel the animation.
    Promise.resolve(animation?.finished).catch(() => {}).then(() => { if (live) onReady(); });
    return () => { live = false; };
  }, [open, ready, onReady]);

  const count = evidenceTitle ? 1 : 0;
  const hint = open ? '合上证物簿' : '翻开证物簿';
  return <div className={styles.area} data-area="selected">
    <button ref={book} id="evidence-room-selected" className={styles.book} type="button"
      aria-label={`本次选证，${count} 份已选，${hint}`} aria-expanded={open && ready}
      aria-controls={open && ready ? 'room-dossiers' : undefined} onClick={onClick}>
      <span className={styles.bookSurface}>
        <img className={styles.cover} src={assets + 'evidence-ledger-base.webp'} alt="" draggable={false} />
        <PageTurnLayer turning={open && !ready} folding={closing && ready} />
      </span>
    </button>
    <EvidenceAreaLabel area="selected" count={count} hint={hint} evidenceTitle={evidenceTitle} />
  </div>;
}

export default function EvidenceRoomView({ state, dispatch, onReturn, playSound }: ViewProps & { onReturn: () => void; playSound: PlaySound }) {
  const [drawers, change] = useReducer(drawerReducer, { current: null, target: null, ledgerReady: false });
  const { current, target, ledgerReady } = drawers;
  const selectedId = state.roomMode === 'select' ? state.roomCandidateId : state.selectedEvidenceId;
  const selectedCard = state.evidenceCards.find(card => card.id === selectedId);
  const room = useRef<HTMLElement>(null);
  const ledgerSettled = useCallback(() => change({ type: 'ledger-ready' }), []);
  const closing = current !== null && current !== target;
  useEffect(() => {
    if (!current) return;
    const openingSounds = { collected: 'drawer-open', history: 'drawer-history-open', selected: 'book-page-turn' } as const;
    playSound(closing && current !== 'selected' ? 'drawer-close' : openingSounds[current]);
    if (!closing) return;
    // Covers reduced motion, interrupted transitions and toggles before the first paint.
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = { collected: 520, history: 430, selected: 480 };
    const timer = window.setTimeout(() => change({ type: 'closed', id: current }), reduced ? 0 : duration[current]);
    return () => clearTimeout(timer);
  }, [current, closing, playSound]);
  const closeDossier = useCallback(() => {
    if (!current || closing) return;
    room.current?.querySelector<HTMLButtonElement>(`#evidence-room-${current}`)?.focus({ preventScroll: true });
    change({ type: 'dismiss' });
  }, [current, closing]);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (closing) change({ type: 'dismiss' });
      else closeDossier();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeDossier, closing]);

  function toggle(id: Area) {
    if (!closing && current === id) closeDossier();
    else change({ type: 'toggle', id });
  }

  function investigate(){
    const guide=getSearchGuide(state);
    dispatch({type:'pause-to-investigate',goal:guide.goal,keywords:guide.keywords.join(' '),place:guide.place});
  }

  function cabinet(id: Drawer, count: number) {
    return <CabinetInteraction id={id} count={count} open={current === id && !closing}
      onClick={() => toggle(id)} onClosed={() => change({ type: 'closed', id })} />;
  }
  return <section ref={room} className={styles.room} aria-labelledby="evidence-room-title">
    <div className={styles.scene}>
      <img className={styles.background} src={assets + 'evidence-room-background-v1.webp'} alt="" draggable={false} />
      <header className={styles.header}>
        <div><h1 id="evidence-room-title">证物管理室</h1><p>{state.deepenedQuestion ?? state.activeCase.question}</p></div>
      </header>
      {state.roomMode==='select' && <div className={styles.confirmSelection}><button type="button" onClick={investigate}>返回大厅查证</button>
        <button type="button" onClick={()=>dispatch({type:'confirm-room'})}>确认选证，返回大厅</button></div>}
      <HallReturnBadge className={styles.hallReturn} onReturn={onReturn} />
      {cabinet('collected', state.collectedIds.length)}
      <EvidenceLedger evidenceTitle={selectedCard?.title} open={current === 'selected' && !closing}
        closing={current === 'selected' && closing} ready={ledgerReady}
        onClick={() => toggle('selected')} onReady={ledgerSettled} />
      {cabinet('history', state.searchHistory.length)}
    </div>
    {current && (current !== 'selected' || ledgerReady) && <EvidenceDossier key={current} state={state} dispatch={dispatch}
      area={current} selectedId={selectedId ?? null} title={areas[current].title} closing={closing} onClose={closeDossier} />}
  </section>;
}
