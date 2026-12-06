'use client';

import NewCaseConfirm from './NewCaseConfirm';

import { useCallback, useEffect, useRef, useState } from 'react';
import { StanceView } from './CaseViews';
import EntranceView from './EntranceView';
import CaseDocument from './CaseDocument';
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
import archive from './archive-ui/archive-ui.module.css';
import hubLayout from './hub.module.css';
import CourtOverlay from './CourtOverlay';
import overlayUI from './court-overlay.module.css';
import { ArchiveAction, ArchivalHud, type ArchivalHudScreen } from './archive-ui';

import { useEntranceSound } from './useEntranceSound';
import { useGameMusic } from './useGameMusic';
import { soundForSceneChange } from './sound-effects';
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
  const {state,dispatch,newCase,loaded,notice:saveNotice,setNotice:setSaveNotice,leaveScene,conflict,resumeLatest,atEntrance,setAtEntrance,inIntake,live}=useSession(mode);
  const [overlay,setOverlay]=useState<'menu'|'record'|'case'|null>(null);
  const [courtClosing,setCourtClosing]=useState(false);
  const [opening,setOpening]=useState(false);
  const [dossier,setDossier]=useState(false);
  const [guideDismissed,setGuideDismissed]=useState(false);
  const [confirmNewCase,setConfirmNewCase]=useState(false);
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
  const archivalScreen = ['court','hub','stance','investigation','verdict'].includes(visibleScreen);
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
    leaveScene();

    entering.current = false;
    setOverlay(null);setAtEntrance(true);setDossier(false);
  }
  const soundControls = <>
    <button type="button" aria-label="入场音效静音" aria-pressed={sound.muted} onClick={() => sound.setMuted(!sound.muted)}>{sound.muted ? '已静音' : '音效'}</button>
    <input aria-label="入场音量" type="range" min="0" max="1" step="0.05" value={sound.volume} onChange={event => sound.setVolume(Number(event.target.value))} />
  </>;
  const props = { state, dispatch };
  return <LiveContext.Provider value={{...live, confirmIntake(result, searches) {
    if (!startOpening()) return;
    setGuideDismissed(false);
    live.confirmIntake(result, searches);
  }}}><div className={`${styles.root} ${archivalScreen ? courtLayout.shell + ' ' + archive.theme : ''} ${visibleScreen === 'hub' ? hubLayout.hallShell : ''}`} data-overlay={opening ? 'opening' : undefined}>
    <audio ref={music.player} hidden />
    <a className={styles.skipLink} href="#ui-main">跳到游戏内容</a>
    {archivalScreen ? (
      <ArchivalHud
        screen={visibleScreen as ArchivalHudScreen}
        caseNumber={state.activeCase.number}
        caseTitle={state.activeCase.title}
        round={state.round}
        evidenceCount={state.collectedIds.length}
        roomMode={state.roomMode}
        inert={opening}
        className={visibleScreen === 'hub' ? hubLayout.hallHud : (visibleScreen === 'investigation' || visibleScreen === 'verdict') ? courtLayout.investigationHud : ''}
        onOpenCase={() => setOverlay('case')}
        onReturnHub={() => dispatch({ type: 'navigate', screen: 'hub' })}
        onOpenRoom={() => { leaveScene(); dispatch({ type: 'open-room' }); }}
        onOpenRecord={() => { leaveScene(); playSound('book-page-turn'); setOverlay('record'); }}
        onOpenClosing={() => { leaveScene(); setCourtClosing(true); }}
        onOpenMenu={() => { leaveScene(); setOverlay('menu'); }}
      />
    ) : (
      <header className={styles.gameHud} inert={opening}>
        <button className={styles.brand} onClick={() => { leaveScene(); setOverlay('menu'); }} aria-label="知有异议，打开游戏菜单"><img src="/assets/entrance/emblem.webp" width="28" height="28" alt="" /><b>知有异议</b></button>
        <div className={styles.hudCase}><small>{atGate ? '思辨法庭' : `案卷 ${state.activeCase.number}`}</small>{!atGate && <span>{state.activeCase.title}</span>}</div>
        <div className={styles.hudRight}><PreviewTag>{mode}</PreviewTag>{!atGate && !inIntake && <button onClick={() => { leaveScene(); playSound('book-page-turn'); setOverlay('record'); }}>笔录</button>}<button onClick={() => { leaveScene(); setOverlay('menu'); }}>菜单</button></div>
      </header>
    )}
    {atGate && !opening && !dossier && !overlay && <div className={entrance.soundControls}>{soundControls}</div>}
    {(saveNotice||conflict) && <div className={styles.saveNotice} role="status">{conflict?<>另一标签页已更新本案。<button onClick={resumeLatest}>回到最新进度</button></>:saveNotice}<button onClick={() => setSaveNotice('')} aria-label="关闭存档提示">×</button></div>}
    <main id="ui-main" ref={main} tabIndex={-1} className={styles.gameViewport} aria-label={screens.find(item => item.id === visibleScreen)?.title} aria-busy={!loaded}>
      <div key={visibleScreen} className={styles.screenTransition}>
        {!loaded ? <div className={styles.bootStatus} role="status">正在读取本地案卷…</div> : <>
          {atGate && <EntranceView opening={opening} dossier={dossier} restoredCase={checkpoint}
            onShowDossier={()=>setDossier(true)} onCloseDossier={()=>setDossier(false)}
            onIntake={()=>checkpoint?setConfirmNewCase(true):newCase('intake')} onConfirm={confirmDossier} onSkip={finishOpening}
            onResume={()=>{ if (startOpening()) setAtEntrance(false); }} />}
          {visibleScreen==='intake' && <TopicIntakeView {...props}/>}
          {visibleScreen === 'hub' && <CaseHubView {...props} guideDismissed={guideDismissed} onDismissGuide={() => setGuideDismissed(true)} overlayBlocked={overlay !== null} />}
          {visibleScreen === 'stance' && <StanceView {...props} />}
          {visibleScreen === 'court' && <CourtView {...props} playSound={playSound} suspended={overlay!==null} closing={courtClosing} onCloseClosing={() => setCourtClosing(false)} />}
          {visibleScreen === 'investigation' && <InvestigationView {...props} playSound={playSound} />}
          {visibleScreen === 'evidence-room' && <EvidenceRoomView {...props} onReturn={() => dispatch({type:'close-room'})} playSound={sound.playRoomSound} />}
          {visibleScreen === 'deepening' && <DeepeningView {...props} />}
          {visibleScreen === 'verdict' && <VerdictView {...props} />}
        </>}
      </div>
    </main>
    {overlay === 'case' && <CaseDocument current={state.activeCase} onClose={() => setOverlay(null)}><dl className={courtLayout.caseFacts}><div><dt>我方立场</dt><dd>{state.deepenedQuestion ? live.game?.side : state.activeCase.positions.find(item => item.id === state.side)?.name ?? '未选择'}</dd></div><div><dt>庭审笔录</dt><dd>{state.messages.length} 次陈述</dd></div></dl>{state.deepenedQuestion && <p>当前深化问题 · {state.deepenedQuestion}</p>}</CaseDocument>}
    {overlay === 'record' && <EvidenceBook {...props} onClose={() => setOverlay(null)} />}
    {overlay === 'menu' && <CourtOverlay kind="menu" title="游戏菜单" subtitle="知有异议" onClose={() => setOverlay(null)} footer={<p className={overlayUI.menuNote}>进度保存在当前浏览器；清除网站数据或更换浏览器后，无法读取本机存档。</p>}>
      {close=><><div className={styles.audioControls} role="group" aria-label="声音设置">
        <VolumeControl label="音效" muted={sound.muted} volume={sound.volume} toggle={()=>sound.setMuted(!sound.muted)} setVolume={sound.setVolume}/>
        <VolumeControl label="背景音乐" muted={music.preferences.muted} volume={music.preferences.volume} toggle={music.toggleMusic} setVolume={music.setMusicVolume}/>
      </div><div className={overlayUI.menuActions}>
        <ArchiveAction className={`${overlayUI.compactAction} ${overlayUI.menuAction}`} aria-label="继续探索" label="继续探索" hint="" icon="back" tone="blue" onClick={close}/>
        {!atGate && !inIntake && <ArchiveAction className={`${overlayUI.compactAction} ${overlayUI.menuAction}`} aria-label="保存并返回大门" label="保存并返回大门" hint="" icon="folder" tone="charcoal" onClick={returnToEntrance}/>}
      </div>
      {saveNotice && <p className={overlayUI.menuError} role="status">{saveNotice}</p>}</>}
    </CourtOverlay>}
    {confirmNewCase && <NewCaseConfirm onClose={()=>setConfirmNewCase(false)} onConfirm={()=>{setConfirmNewCase(false);newCase('intake')}}/>}
  </div></LiveContext.Provider>;
}
