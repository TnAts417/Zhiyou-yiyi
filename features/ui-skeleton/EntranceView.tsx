import { useEffect, useRef, useState } from 'react';
import { AssetSlot, GameDialog, PreviewTag, Scene } from './components';
import { skeletonAssets } from './assets';
import { mvpCase, type SkeletonState, type UICase } from './state';
import styles from './ui-skeleton.module.css';
import entrance from './entrance.module.css';

export function Emblem({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <path d="M40 3 75 22v25c0 15-16 25-35 30C21 72 5 62 5 47V22L40 3Z" stroke="currentColor" />
    <path d="M40 9 68 25v21c0 12-13 21-28 25-15-4-28-13-28-25V25L40 9Z" stroke="currentColor" opacity=".45" />
    <path d="M40 20v36m-15 1h30M21 31l19-7 19 7M23 32l-7 13h14l-7-13Zm34 0-7 13h14l-7-13Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M36 18l4-4 4 4-4 4-4-4Z" fill="currentColor" />
  </svg>;
}

export function CaseDossier({ current }: { current: UICase }) {
  return <div className={entrance.dossierSpread}>
    <section className={entrance.dossierPage}>
      <AssetSlot name="evidencePaper" className={entrance.pageArt} />
      <div className={entrance.pageCopy}>
        <p className={entrance.fileIndex}>案卷 {current.number} / CASE FILE</p>
        <h3>原始辩题</h3><p className={entrance.dossierQuestion}>{current.question}</p>
        <h4>案件背景</h4><p>{current.background}</p>
        {current.personalSituation && <><h4>个人情况 · 玩家自述</h4><p>{current.personalSituation}</p></>}
      </div>
    </section>
    <section className={entrance.dossierPage}>
      <AssetSlot name="evidencePaper" className={entrance.pageArt} />
      <div className={entrance.pageCopy}>
        <p className={entrance.fileIndex}>双方陈词 / POSITIONS</p>
        {current.positions.map(position => <div className={entrance.dossierPosition} key={position.id}>
          <small>{position.name}</small><h3>{position.label}</h3><p>{position.summary}</p>
        </div>)}
      </div>
    </section>
  </div>;
}

type EntranceProps = {
  opening: boolean;
  dossier: boolean;
  restoredCase: SkeletonState | null;
  intakeDraft: string;
  onShowDossier: () => void;
  onCloseDossier: () => void;
  onConfirm: () => void;
  onSkip: () => void;
  onResume: () => void;
};

export default function EntranceView({ opening, dossier, restoredCase, intakeDraft, onShowDossier, onCloseDossier, onConfirm, onSkip, onResume }: EntranceProps) {
  const [topicNotice, setTopicNotice] = useState(false);
  const skip = useRef<HTMLButtonElement>(null);
  const caseEntry = useRef<HTMLButtonElement>(null);
  const wasDossier = useRef(false);
  useEffect(() => {
    if (opening) skip.current?.focus({ preventScroll: true });
    if (!opening && !dossier && wasDossier.current) caseEntry.current?.focus({ preventScroll: true });
    wasDossier.current = dossier;
  }, [opening, dossier]);
  const status = restoredCase?.closed ? '已归档' : restoredCase?.courtHasOpened ? '庭审进度已保存' : '待开庭';

  return <section className={entrance.gate} data-opening={opening} aria-label="知有异议大门">
    <Scene name="titleBackdrop" />
    <div className={entrance.gateCamera} aria-hidden="true">
      <div className={entrance.gateArch}>
        <div className={entrance.hallBeyond}><AssetSlot name="caseHall" /></div>
        <div className={entrance.doorLighting} />
        <div className={entrance.doorway}>
          <div className={entrance.leftLeaf} data-asset-slot="gateLeftLeaf">{skeletonAssets.gateLeftLeaf.src ? <AssetSlot name="gateLeftLeaf" className={entrance.gateArt} /> : <><i /><i /><i /></>}</div>
          <div className={entrance.rightLeaf} data-asset-slot="gateRightLeaf">{skeletonAssets.gateRightLeaf.src ? <AssetSlot name="gateRightLeaf" className={entrance.gateArt} /> : <><i /><i /><i /></>}</div>
          <div className={entrance.lock} data-asset-slot="gateLock">{skeletonAssets.gateLock.src ? <AssetSlot name="gateLock" className={entrance.gateArt} /> : <i />}</div>
        </div>
      </div>
      <div className={entrance.gateLamp} data-side="left"><i /></div>
      <div className={entrance.gateLamp} data-side="right"><i /></div>
    </div>
    <div className={entrance.gateFurniture} inert={opening}>
      <header className={entrance.gateTitle}>
        <Emblem className={entrance.gateEmblem} />
        <h1>知有异议</h1>
        <p>思辨法庭</p>
      </header>
      <div className={entrance.entryDesk}>
        <div className={entrance.entryButtons}>
          <button className={entrance.entryPlate} onClick={() => setTopicNotice(true)} type="button">
            <span aria-hidden="true" className={entrance.plateGlyph}>◇</span>
            <span><strong>提出我的议题</strong><small>后续开放</small></span>
          </button>
          <button ref={caseEntry} className={entrance.entryPlate} data-featured="true" onClick={onShowDossier} type="button">
            <span aria-hidden="true" className={entrance.plateGlyph}>▤</span>
            <span><strong>选择已有案件</strong><small>案件 02 · {mvpCase.title}</small></span><span aria-hidden="true">→</span>
          </button>
        </div>
        {restoredCase && <button className={entrance.resume} onClick={onResume}>继续本案 <span>{restoredCase.activeCase.title} · {status}</span> →</button>}
      </div>
      <p className={entrance.gateFoot}>本地演示 <span>·</span> 模拟调查与预写交锋</p>
    </div>
    {dossier && !opening && <GameDialog title={mvpCase.title} subtitle="思辨法庭 / 案件 02" className={entrance.dossierDialog} wide onClose={onCloseDossier} footer={<div className={entrance.dossierFooter}>
        <span>{restoredCase ? '进入本案将开始新场次并替换本地存档。' : '进入大厅后，可由法庭入口选择探索立场。'}</span>
        <button className={styles.primary} onClick={onConfirm}>进入本案 <span aria-hidden="true">→</span></button>
      </div>}>
      <CaseDossier current={mvpCase} />
    </GameDialog>}
    {topicNotice && !opening && <GameDialog title="提出我的议题" subtitle="后续开放" onClose={() => setTopicNotice(false)}>
      <p>自主议题受理将在后续开放。本地演示可体验案件 02「消失的三年」。</p>
      {intakeDraft && <details className={entrance.oldDraft}><summary>上次保留的议题草稿</summary><p>{intakeDraft}</p></details>}
      <div className={entrance.dossierFooter}><button className={styles.primary} onClick={() => { setTopicNotice(false); onShowDossier(); }}>翻开案件 02 →</button></div>
    </GameDialog>}
    {opening && <div className={entrance.openingLayer}>
      <div className={entrance.closingDossier} aria-hidden="true">
        <AssetSlot name="caseCover" />
        <span>{skeletonAssets.dossierSeal.src ? <AssetSlot name="dossierSeal" /> : '卷宗已确认'}</span>
      </div>
      <p className={entrance.openingNotice} role="status">卷宗已确认 · 正在开启大门</p>
      <button ref={skip} className={styles.secondary} onClick={onSkip}>跳过开门动画 →</button>
    </div>}
  </section>;
}
