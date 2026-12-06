import styles from './interview-background-preview.module.css';

// Approval stage: show only the artwork. Live interview components are kept separately.
export default function InterviewBackgroundPreview() {
  return <main className={styles.page} aria-label="证人访谈空背景底图预览">
    <img
      className={styles.background}
      src="/images/interview/interview-layout-bg.png"
      alt="证人访谈空背景：复古金色外框、深蓝绿色左右底板、顶部暖光和底部交互区底板，尚未叠加文字和交互"
    />
  </main>;
}
