import type { InterviewMessage } from './interview.types';
import styles from './interview.module.css';

type Props = { message: InterviewMessage; collected: boolean; onCollect: () => void; onBasis: () => void };

export default function ChatMessage({ message, collected, onCollect, onBasis }: Props) {
  const witness = message.role === 'witness';
  return <article className={`${styles.message} ${witness ? styles.witnessMessage : styles.playerMessage}`}>
    {witness && <span className={styles.messageSeal} aria-hidden="true">⚖</span>}
    <div className={styles.messageContent}><span className={styles.messageLabel}>{witness ? '证人 · 模拟回答' : '你的提问'}</span><p>{message.text}</p>
      {witness && !message.isWelcome && <div className={styles.messageActions}><button type="button" onClick={onCollect}>{collected ? '已收录 ✓' : '收录为证言 +'}</button><button type="button" onClick={onBasis}>查看依据 ↗</button></div>}
    </div>
  </article>;
}
