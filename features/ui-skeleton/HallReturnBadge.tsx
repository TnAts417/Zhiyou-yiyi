import { useId } from 'react';
import styles from './hall-return-badge.module.css';

type Props = {
  hintText: string;
  className?: string;
  onReturn: () => void;
};

export default function HallReturnBadge({ hintText, className = '', onReturn }: Props) {
  const hintId = useId();
  return <button type="button" className={`${styles.badge} ${className}`} data-hall-return-badge
    aria-label="返回大厅" aria-describedby={hintId} onClick={onReturn}>
    <span className={styles.art}>
      <img src="/assets/ui/hall-return-badge.png" width="1254" height="1254" alt="" draggable={false} />
    </span>
    <span className={styles.title}>返回大厅</span>
    <span id={hintId} className={styles.hint}>{hintText}</span>
  </button>;
}
