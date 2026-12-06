import { useId } from 'react';
import styles from './hall-return-badge.module.css';

type Props = {
  className?: string;
  onReturn: () => void;
};

export default function HallReturnBadge({ className = '', onReturn }: Props) {
  const hintId = useId();
  return <button type="button" className={`${styles.badge} ${className}`} data-hall-return-badge
    aria-label="返回大厅" aria-describedby={hintId} onClick={onReturn}>
    <span className={styles.art}>
      <img src="/assets/ui/hall-return-badge.png" width="1254" height="1254" alt="" draggable={false} />
    </span>
    <span className={styles.title}>返回大厅</span>
    <span id={hintId} className={styles.hint}>从大厅选择下一处场景</span>
  </button>;
}
