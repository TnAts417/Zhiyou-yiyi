'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { StanceView } from './CaseViews';
import EntranceView, { CaseDossier } from './EntranceView';
import CaseHubView from './CaseHubView';
import CourtView from './CourtView';
import InvestigationView from './InvestigationView';
import EvidenceRoomView from './EvidenceRoomView';
import { DeepeningView, VerdictView } from './ReviewViews';
import EvidenceBook from './EvidenceBook';
import { GameDialog, PreviewTag } from './components';
import { screens } from './fixtures';
import TopicIntakeView from './TopicIntakeView';
import { useSession } from './use-session';
import { LiveContext } from './live-context';
import styles from './ui-skeleton.module.css';
import courtLayout from './court-layout.module.css';
import { ArchiveIcon } from './archive-ui/ArchiveIcon';
import archive from './archive-ui/archive-ui.module.css';
import hubLayout from './hub.module.css';

import { useEntranceSound } from './useEntranceSound';
import { useGameMusic } from './useGameMusic';
import { soundForSceneChange } from './sound-effects';
import { hallEntrances } from './hall-scene';
import type { Screen } from './state';
import entrance from './entrance.module.css';

const OPENING_DURATION = 2600;

function VolumeControl({ label, muted, volume, toggle, setVolume }: {
  label: string; muted: boolean; volume: number; toggle: () => void; setVolume: (volume: number) => void;
}) {
  return <div className={styles.audioControl}>
    <button type="button" aria-label={`${label}静音`} aria-pressed={muted} onClick={toggle}>
      {label}{muted && ' · 关'}
    </button>
    <input aria-label={`${label}音量`} aria-valuetext={`${Math.round(volume * 100)}%`}
      type="range" min="0" max="1" step="0.05" value={volume}
      onChange={event => setVolume(Number(event.target.value))} />
  </div>;
}

export default function UISkeleton({mode}:{mode:string}) {
  const {state,dispatch,returnToHall,newCase,loaded,notice:saveNotice,setNotice:setSaveNotice,atEntrance,setAtEntrance,inIntake,live}=useSession(mode);
  const [overlay,setOverlay]=useState<'menu'|'record'|'case'|null>(null);
  const [courtClosing,setCourtClosing]=useState(false);
  const [opening,setOpening]=useState(false);
  const [dossier,setDossier]=useState(false);
  const [guideDismissed,setGuideDismissed]=useState(false);
  const main=useRef<HTMLElement>(null);
  const atGate=!inIntake && (opening||atEntrance||state.screen==='entrance');
  const visibleScreen = inIntake ? 'intake' : atGate ? 'entrance' : state.screen;
  const checkpoint=state.hasSession?state:null;
  const sound = useEntranceSound();
  const music = useGameMusic();
  const { stop, stopRoomSound, playSound } = sound;
  const previousScreen = useRef<Screen>(null);
  const entering = useRef(false);
  const finishOpening = useCallback(() => {
    stop();
    setOpening(false);
  }, [stop]);
  function startOpening() {
    if (entering.current) return false;
    entering.current = true;
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.start(animate);
    setOpening(animate);
    return true;
  }
  useEffect(()=>{
    if(!opening)return;
    const timer=window.setTimeout(finishOpening, OPENING_DURATION);
    return ()=>window.clearTimeout(timer);
  },[opening, finishOpening]);
  useEffect(() => {
    if (visibleScreen === 'evidence-room') return stopRoomSound;
  }, [visibleScreen, stopRoomSound]);
  const archivalScreen = visibleScreen === 'court' || visibleScreen === 'hub';
  const atDestination = hallEntrances.some(entrance => entrance.screen === visibleScreen);
  useEffect(() => {
    if (!loaded) return;
    const from = previousScreen.current;
    previousScreen.current = visibleScreen;
    if (!from) return;
    const cue = soundForSceneChange(from, visibleScreen);
    if (cue) playSound(cue);
  }, [loaded, visibleScreen, playSound]);
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    setCourtClosing(false);
  }, [visibleScreen]);

  function confirmDossier() {
    if (!startOpening()) return;
    setDossier(false);setGuideDismissed(false);newCase('hub');
  }
  function returnToEntrance(){
    entering.current = false;
    setOverlay(null);setAtEntrance(true);setDossier(false);
  }
  function openRecord() {
    playSound('book-page-turn');
    setOverlay('record');
  }
  const soundControls = <>
    <button type="button" aria-label={atGate ? '入场音效静音' : '游戏音效静音'} aria-pressed={sound.muted} onClick={() => sound.setMuted(!sound.muted)}>{sound.muted ? '已静音' : '音效'}</button>
    <input aria-label={atGate ? '入场音量' : '游戏音量'} type="range" min="0" max="1" step="0.05" value={sound.volume} onChange={event => sound.setVolume(Number(event.target.value))} />
  </>;
  const props = { state, dispatch };
  const hallReturn = <button type="button" aria-label="返回大厅" onClick={returnToHall}><ArchiveIcon name="back"/><span>返回大厅</span></button>;
  return <LiveContext.Provider value={{...live, confirmIntake(result, searches) {
    if (!startOpening()) return;
    setGuideDismissed(false);
    live.confirmIntake(result, searches);
  }}}><div className={`${styles.root} ${archivalScreen ? courtLayout.shell + ' ' + archive.theme : ''} ${visibleScreen === 'hub' ? hubLayout.hallShell : ''}`} data-overlay={opening ? 'opening' : undefined}>
    <audio ref={music.player} hidden />
    <a className={styles.skipLink} href="#ui-main">跳到游戏内容</a>
    <header className={`${styles.gameHud} ${archivalScreen ? courtLayout.hud : ''} ${visibleScreen === 'hub' ? hubLayout.hallHud : ''}`} inert={opening}>
      {archivalScreen ? <>
        <div className={courtLayout.hudLeft}><button className={styles.brand} onClick={() => setOverlay('case')} aria-label="查看案件详情"><img src="/assets/entrance/emblem.webp" width="28" height="28" alt="" /><b>知有异议</b></button><button className={courtLayout.caseTitle} onClick={() => setOverlay('case')}>案卷 {state.activeCase.number} · {state.activeCase.title} <span aria-hidden="true">⌄</span></button></div>
        {visibleScreen === 'court' ? <span className={courtLayout.round} data-court-round>庭审 · 第 {state.round} 轮</span> : <span className={courtLayout.round} data-hall-title>案件大厅</span>}
        <nav className={styles.hudRight} aria-label={visibleScreen === 'court' ? '庭审流程' : '大厅功能'}>{atDestination && hallReturn}<button aria-label="庭审笔录" onClick={openRecord}><ArchiveIcon name="book"/><span>庭审笔录</span></button>{visibleScreen === 'court' && <button onClick={() => setCourtClosing(true)}><ArchiveIcon name="gavel"/><span>申请结案</span></button>}<button aria-label="菜单" onClick={() => setOverlay('menu')}><ArchiveIcon name="menu"/><span>菜单</span></button></nav>
      </> : <>
      <button className={styles.brand} onClick={() => setOverlay('menu')} aria-label="知有异议，打开游戏菜单"><img src="/assets/entrance/emblem.webp" width="28" height="28" alt="" /><b>知有异议</b></button>
      <div className={styles.hudCase}><small>{atGate ? '思辨法庭' : `案卷 ${state.activeCase.number}`}</small>{!atGate && <span>{state.activeCase.title}</span>}</div>
      <div className={`${styles.hudRight} ${atDestination ? styles.destinationControls : ''}`}><PreviewTag>{mode}</PreviewTag>{atDestination && hallReturn}{!atGate && !inIntake && <button onClick={openRecord}>笔录</button>}<button onClick={() => setOverlay('menu')}>菜单</button></div>
      </>}
    </header>
    {atGate && !opening && !dossier && !overlay && <div className={entrance.soundControls}>{soundControls}</div>}
    {saveNotice && <div className={styles.saveNotice} role="status">{saveNotice}<button onClick={() => setSaveNotice('')} aria-label="关闭存档提示">×</button></div>}
    <main id="ui-main" ref={main} tabIndex={-1} className={styles.gameViewport} aria-label={screens.find(item => item.id === visibleScreen)?.title} aria-busy={!loaded}>
      <div key={visibleScreen} className={styles.screenTransition}>
        {!loaded ? <div className={styles.bootStatus} role="status">正在读取本地案卷…</div> : <>
          {atGate && <EntranceView opening={opening} dossier={dossier} restoredCase={checkpoint}
            onShowDossier={()=>setDossier(true)} onCloseDossier={()=>setDossier(false)}
            onIntake={()=>newCase('intake')} onConfirm={confirmDossier} onSkip={finishOpening}
            onResume={()=>{ if (startOpening()) setAtEntrance(false); }} />}
          {visibleScreen==='intake' && <TopicIntakeView {...props}/>}
          {visibleScreen === 'hub' && <CaseHubView {...props} guideDismissed={guideDismissed} onDismissGuide={() => setGuideDismissed(true)} overlayBlocked={overlay !== null} />}
          {visibleScreen === 'stance' && <StanceView {...props} />}
          {visibleScreen === 'court' && <CourtView {...props} onReturn={returnToHall} playSound={playSound} closing={courtClosing} onCloseClosing={() => setCourtClosing(false)} />}
          {visibleScreen === 'investigation' && <InvestigationView {...props} onReturn={returnToHall} playSound={playSound} />}
          {visibleScreen === 'evidence-room' && <EvidenceRoomView {...props} onReturn={returnToHall} playSound={sound.playRoomSound} />}
          {visibleScreen === 'deepening' && <DeepeningView {...props} />}
          {visibleScreen === 'verdict' && <VerdictView {...props} />}
        </>}
      </div>
    </main>
    {overlay === 'case' && <GameDialog title={state.activeCase.title} subtitle={`案卷 ${state.activeCase.number}`} onClose={() => setOverlay(null)} wide><dl className={courtLayout.caseFacts}><div><dt>我方立场</dt><dd>{state.deepenedQuestion ? live.game?.side : state.activeCase.positions.find(item => item.id === state.side)?.name ?? '未选择'}</dd></div><div><dt>庭审笔录</dt><dd>{state.messages.length} 次陈述</dd></div></dl><CaseDossier current={state.activeCase} />{state.deepenedQuestion && <p>当前深化问题 · {state.deepenedQuestion}</p>}</GameDialog>}
    {overlay === 'record' && <EvidenceBook {...props} onClose={() => setOverlay(null)} />}
    {overlay === 'menu' && <GameDialog title="游戏菜单" subtitle="知有异议" onClose={() => setOverlay(null)}>
      <p>发言、举证和观点变化会保存在本案笔录中。</p>
      <div className={styles.audioControls} role="group" aria-label="声音设置">
        <VolumeControl label="音效" muted={sound.muted} volume={sound.volume}
          toggle={() => sound.setMuted(!sound.muted)} setVolume={sound.setVolume} />
        <VolumeControl label="背景音乐" muted={music.preferences.muted} volume={music.preferences.volume}
          toggle={music.toggleMusic} setVolume={music.setMusicVolume} />
      </div>
      <div className={styles.menuActions}>
        <button className={styles.primary} onClick={() => setOverlay(null)}>继续探索 →</button>
        {!atGate && !inIntake && <button className={styles.secondary} onClick={returnToEntrance}>保存并返回大门</button>}
      </div>
      <p className={styles.menuNote}>进度保存在当前浏览器。开始新案会替换本场存档。点击对白可显示全文，按 Esc 可关闭窗口。</p>
    </GameDialog>}
  </div></LiveContext.Provider>;
}
