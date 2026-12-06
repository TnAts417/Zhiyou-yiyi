import { useEffect, useRef, type CSSProperties } from 'react';
import CaseDocument from './CaseDocument';
import { mvpCase, type SkeletonState } from './state';
import styles from './ui-skeleton.module.css';
import { skeletonAssets } from './assets';
import entrance from './entrance.module.css';

export function Emblem({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <path d="M40 3 75 22v25c0 15-16 25-35 30C21 72 5 62 5 47V22L40 3Z" stroke="currentColor" />
    <path d="M40 9 68 25v21c0 12-13 21-28 25-15-4-28-13-28-25V25L40 9Z" stroke="currentColor" opacity=".45" />
    <path d="M40 20v36m-15 1h30M21 31l19-7 19 7M23 32l-7 13h14l-7-13Zm34 0-7 13h14l-7-13Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M36 18l4-4 4 4-4 4-4-4Z" fill="currentColor" />
  </svg>;
}

type EntranceProps = {
  opening: boolean;
  dossier: boolean;
  restoredCase: SkeletonState | null;
  onIntake: () => void;
  onShowDossier: () => void;
  onCloseDossier: () => void;
  onConfirm: () => void;
  onSkip: () => void;
  onResume: () => void;
};

export default function EntranceView({ opening, dossier, restoredCase, onIntake, onShowDossier, onCloseDossier, onConfirm, onSkip, onResume }: EntranceProps) {
  const skip = useRef<HTMLButtonElement>(null);
  const caseEntry = useRef<HTMLButtonElement>(null);
  const wasDossier = useRef(false);
  useEffect(() => {
    if (opening) skip.current?.focus({ preventScroll: true });
    if (!opening && !dossier && wasDossier.current) caseEntry.current?.focus({ preventScroll: true });
    wasDossier.current = dossier;
  }, [opening, dossier]);
  const status = restoredCase?.closed ? '已归档' : restoredCase?.courtHasOpened ? '庭审进度已保存' : '待开庭';

  return <section className={entrance.gate} data-opening={opening} style={{ '--hall-interior': `url("${skeletonAssets.hallInterior.src}")` } as CSSProperties} aria-label="知有异议大门">
    <div className={entrance.gateCamera} aria-hidden="true">
      <div className={entrance.stage} data-gate-stage>
        <div className={entrance.doorway}>
          <div className={entrance.glow} />
          <div className={entrance.leftLeaf} /><div className={entrance.rightLeaf} />
          <div className={entrance.seam} /><div className={entrance.lock}>◆</div>
        </div>
        <div className={entrance.frame} />
        <div className={entrance.floorLight} />
        <div className={entrance.dust}>{[0,1,2,3,4,5].map(i => <i key={i} style={{left: (32 + i * 7) + '%', top: (40 + (i * 17) % 42) + '%'}} />)}</div>
      </div>
    </div>
    <div className={entrance.gateFurniture} inert={opening}>
      <header className={entrance.gateTitle}>
        <img className={entrance.gateEmblem} src="/assets/entrance/emblem.webp" alt="" />
        <h1><img src="/assets/entrance/wordmark.webp" alt="知有异议 · Beyond the Verdict" /></h1>
      </header>
      <div className={entrance.entryDesk}>
        <div className={entrance.entryButtons}>
          <button className={entrance.entryPlate} onClick={onIntake} type="button">
            <span><strong>提出我的议题</strong><small>自主案件受理</small></span>
          </button>
          <button ref={caseEntry} className={entrance.entryPlate} data-featured="true" onClick={onShowDossier} type="button">
            <span><strong>选择已有案件</strong><small>案件 02 · {mvpCase.title}</small></span>
          </button>
        </div>
        {restoredCase && <button className={entrance.resume} onClick={onResume}>继续本案 <span>{restoredCase.activeCase.title} · {status}</span> →</button>}
      </div>
      <p className={entrance.gateFoot}>案件受理 <span>·</span> 调查与庭审</p>
    </div>
    {dossier && !opening && <CaseDocument current={mvpCase} onClose={onCloseDossier} onEnter={onConfirm} replacing={Boolean(restoredCase)}/>}
    {opening && <div className={entrance.openingLayer}>
      <p className={entrance.openingNotice} role="status">正在开启大门</p>
      <button ref={skip} className={styles.secondary} onClick={onSkip}>跳过开门动画 →</button>
    </div>}
  </section>;
}
