import type { ReactNode } from 'react';
import styles from './interview.module.css';

type Props = {
  caseTitle: string;
  topic: string;
  title: string;
  subtitle?: string;
  className?: string;
  workspaceClassName?: string;
  onClose?: () => void;
  children: ReactNode;
};

export default function InterviewFrame({
  caseTitle, topic, title, subtitle, className = '', workspaceClassName = '', onClose, children,
}: Props) {
  const Heading = onClose ? 'h2' : 'h1';

  return <div className={className ? styles.frame + ' ' + className : styles.frame}>
    <img className={styles.layoutBackground} src="/images/interview/interview-layout-bg.png" alt="" />
    <header className={styles.topbar}>
      <div className={styles.caseTitle}>{caseTitle}</div>
      <div className={styles.titleBlock}><Heading>{title}</Heading>{subtitle && <span>{subtitle}</span>}</div>
      <div className={styles.topbarRight}>
        <span className={styles.debateTitle}>{topic}</span>
        {onClose
          ? <button type="button" className={styles.closeButton} onClick={onClose} aria-label={'关闭' + title}>×</button>
          : <a className={styles.closeButton} href="/" aria-label={'关闭' + title + '并返回首页'}>×</a>}
      </div>
    </header>
    <div className={workspaceClassName ? styles.workspace + ' ' + workspaceClassName : styles.workspace}>
      {children}
    </div>
  </div>;
}
