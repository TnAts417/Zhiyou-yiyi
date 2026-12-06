import { ArchiveIcon } from './ArchiveIcon';
import styles from '../ui-skeleton.module.css';
import courtLayout from '../court-layout.module.css';

export type ArchivalHudScreen = 'court' | 'hub' | 'stance' | 'investigation' | 'verdict';

type Props = {
  screen: ArchivalHudScreen;
  caseNumber: string;
  caseTitle: string;
  round: number;
  evidenceCount: number;
  roomMode?: 'browse' | 'select';
  inert?: boolean;
  className?: string;
  onOpenCase: () => void;
  onReturnHub: () => void;
  onOpenRoom: () => void;
  onOpenRecord: () => void;
  onOpenClosing: () => void;
  onOpenMenu: () => void;
};

const navLabels: Record<ArchivalHudScreen, string> = {
  court: '庭审流程',
  stance: '庭前功能',
  hub: '大厅功能',
  investigation: '调查全局功能',
  verdict: '判决归档功能',
};

/**
 * Shared top HUD for all formal archival game scenes (Court, Hall, Pre-Court, Investigation).
 * Ensures continuous visual grammar and identical global icon controls across court spaces.
 */
export function ArchivalHud({
  screen,
  caseNumber,
  caseTitle,
  round,
  evidenceCount,
  roomMode,
  inert,
  className = '',
  onOpenCase,
  onReturnHub,
  onOpenRoom,
  onOpenRecord,
  onOpenClosing,
  onOpenMenu,
}: Props) {
  const roomActionTitle = roomMode === 'select' ? '返回本次选证' : '证物管理室';
  const roomActionLabel = roomMode === 'select' ? '返回选证' : '证物';

  return (
    <header className={`${styles.gameHud} ${courtLayout.hud} ${className}`} inert={inert}>
      <div className={courtLayout.hudLeft}>
        <button className={styles.brand} onClick={onOpenCase} aria-label="查看案件详情">
          <img src="/assets/entrance/emblem.webp" width="28" height="28" alt="" />
          <b>知有异议</b>
        </button>
        <button className={courtLayout.caseTitle} onClick={onOpenCase} title={`案卷 ${caseNumber} · ${caseTitle}`}>
          案卷 {caseNumber} · {caseTitle} <span aria-hidden="true">⌄</span>
        </button>
      </div>

      {screen === 'court' ? (
        <span className={courtLayout.round} data-court-round>庭审 · 第 {round} 轮</span>
      ) : screen === 'stance' ? (
        <span className={courtLayout.round} data-pre-court-title>庭前会读</span>
      ) : screen === 'investigation' ? (
        <span className={courtLayout.round} data-investigation-title>调查取证</span>
      ) : screen === 'verdict' ? (
        <span className={courtLayout.round} data-verdict-title>结案归档</span>
      ) : (
        <span className={courtLayout.round} data-hall-title>案件大厅</span>
      )}

      <nav className={styles.hudRight} aria-label={navLabels[screen]}>
        {(screen === 'court' || screen === 'stance' || screen === 'verdict') && (
          <button aria-label="← 返回大厅" onClick={onReturnHub}>
            <ArchiveIcon name="back" />
            <span>返回大厅</span>
          </button>
        )}
        {screen === 'investigation' && (
          <button
            aria-label={roomActionTitle}
            title={roomMode === 'select' ? '返回本次选证' : `打开证物管理室（已收录 ${evidenceCount} 件证物）`}
            onClick={onOpenRoom}
            data-hud-evidence
          >
            <ArchiveIcon name="folder" />
            <span>{roomActionLabel}</span>
            {evidenceCount > 0 && <em className={courtLayout.hudCount} aria-hidden="true">{evidenceCount}</em>}
          </button>
        )}
        {screen !== 'stance' && (
          <button aria-label="庭审笔录" title="查看庭审笔录与本案观点" onClick={onOpenRecord}>
            <ArchiveIcon name="book" />
            <span>庭审笔录</span>
          </button>
        )}
        {screen === 'court' && (
          <button onClick={onOpenClosing}>
            <ArchiveIcon name="gavel" />
            <span>申请结案</span>
          </button>
        )}
        <button aria-label="菜单" title="打开游戏菜单" onClick={onOpenMenu}>
          <ArchiveIcon name="menu" />
          <span>菜单</span>
        </button>
      </nav>
    </header>
  );
}
