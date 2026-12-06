import type { ReactNode } from 'react';
import { ArchiveIcon, type ArchiveIconName } from './ArchiveIcon';
import styles from './archive-ui.module.css';

/** Lightweight navigation variant; the enclosing semantic control owns interaction. */
export function ArchivePlaque({ title, status, icon, children }: { title: string; status: string; icon: ArchiveIconName; children?: ReactNode }) {
  return <span className={styles.plaque} data-archive-plaque>
    <svg className={styles.plaqueEdge} viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2H478L498 22V148H22L2 128Z"/><path d="M11 11H474L489 27V139H27L11 123Z"/></svg>
    <ArchiveIcon name={icon}/><span><strong>{title}</strong><small>{status}</small>{children}</span>
  </span>;
}
