import type { ButtonHTMLAttributes } from 'react';
import { ArchiveIcon, type ArchiveIconName } from './ArchiveIcon';
import styles from './archive-ui.module.css';
export function ArchiveAction({ label, hint, icon, count, tone = 'blue', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; hint: string; icon: ArchiveIconName; count?: number; tone?: 'blue' | 'red' | 'charcoal' }) {
  return <button type="button" {...props} className={`${styles.action} ${className}`} data-tone={tone} data-archive-action>
    <svg className={styles.actionEdge} viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true"><path d="M25 3H481L497 28 483 139 11 147 2 120Z"/><path d="M31 10H475L488 31 477 132 18 139 11 118Z"/></svg>
    <ArchiveIcon name={icon}/><span className={styles.actionCopy}><strong>{label}{count !== undefined && <span className={styles.count}> {count}</span>}</strong><small>{hint}</small></span>
  </button>;
}
export function ArchiveTool({ icon, children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: ArchiveIconName }) {
  return <button type="button" {...props} className={`${styles.tool} ${className}`} data-archive-tool><ArchiveIcon name={icon}/><span>{children}</span></button>;
}
