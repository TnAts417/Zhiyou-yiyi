'use client';

import { useEffect, useRef, useState } from 'react';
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
import TopicIntakeView from './TopicIntakeView';
import { useSession } from './use-session';
import { LiveContext } from './live-context';
import styles from './ui-skeleton.module.css';

const OPENING_DURATION = 2600;

export default function UISkeleton({mode}:{mode:string}) {
  const {state,dispatch,newCase,loaded,notice:saveNotice,setNotice:setSaveNotice,atEntrance,setAtEntrance,inIntake,live}=useSession(mode);
  const [overlay,setOverlay]=useState<'menu'|'record'|null>(null);
  const [opening,setOpening]=useState(false);
  const [dossier,setDossier]=useState(false);
  const [guideDismissed,setGuideDismissed]=useState(false);
  const main=useRef<HTMLElement>(null);
  const atGate=!inIntake && (opening||atEntrance||state.screen==='entrance');
  const checkpoint=state.hasSession?state:null;
  useEffect(()=>{
    if(!opening)return;
    const timer=window.setTimeout(()=>setOpening(false),matchMedia('(prefers-reduced-motion: reduce)').matches?220:OPENING_DURATION);
    return ()=>window.clearTimeout(timer);
  },[opening]);
  const visibleScreen = inIntake ? 'intake' : atGate ? 'entrance' : state.screen;
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
  }, [visibleScreen]);

  function confirmDossier() {
    setDossier(false);setGuideDismissed(false);setOpening(true);newCase('hub');
  }
  function returnToEntrance(){
    setOverlay(null);setAtEntrance(true);setDossier(false);
  }
  const props = { state, dispatch };
  return <LiveContext.Provider value={live}><div className={styles.root} data-overlay={opening ? 'opening' : undefined}>
    <a className={styles.skipLink} href="#ui-main">跳到游戏内容</a>
    <header className={styles.gameHud} inert={opening}>
      <button className={styles.brand} onClick={() => setOverlay('menu')} aria-label="知有异议，打开游戏菜单"><span>异</span><b>知有异议</b></button>
      <div className={styles.hudCase}><small>{atGate ? '思辨法庭' : `案卷 ${state.activeCase.number}`}</small>{!atGate && <span>{state.activeCase.title}</span>}</div>
      <div className={styles.hudRight}><PreviewTag>{mode}</PreviewTag>{!atGate && !inIntake && <button onClick={() => setOverlay('record')}>笔录</button>}<button onClick={() => setOverlay('menu')}>菜单</button></div>
    </header>
    {saveNotice && <div className={styles.saveNotice} role="status">{saveNotice}<button onClick={() => setSaveNotice('')} aria-label="关闭存档提示">×</button></div>}
    <main id="ui-main" ref={main} tabIndex={-1} className={styles.gameViewport} aria-label={screens.find(item => item.id === visibleScreen)?.title} aria-busy={!loaded}>
      <div key={visibleScreen} className={styles.screenTransition}>
        {!loaded ? <div className={styles.bootStatus} role="status">正在读取本地案卷…</div> : <>
          {atGate && <EntranceView opening={opening} dossier={dossier} restoredCase={checkpoint}
            onShowDossier={()=>setDossier(true)} onCloseDossier={()=>setDossier(false)}
            onIntake={()=>newCase('intake')} onConfirm={confirmDossier} onSkip={()=>setOpening(false)}
            onResume={()=>setAtEntrance(false)} />}
          {visibleScreen==='intake' && <TopicIntakeView {...props}/>}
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
      <p>发言、举证和观点变化会保存在本案笔录中。</p>
      <div className={styles.menuActions}>
        <button className={styles.primary} onClick={() => setOverlay(null)}>继续探索 →</button>
        {!atGate && !inIntake && <button className={styles.secondary} onClick={returnToEntrance}>保存并返回大门</button>}
      </div>
      <p className={styles.menuNote}>进度保存在当前浏览器。开始新案会替换本场存档。点击对白可显示全文，按 Esc 可关闭窗口。</p>
    </GameDialog>}
  </div></LiveContext.Provider>;
}
