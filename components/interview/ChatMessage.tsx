import type { InterviewMessage } from './interview.types';
import styles from './interview.module.css';

type Props = { message: InterviewMessage; collected: boolean; onCollect: () => void; onBasis: () => void };

export default function ChatMessage({ message, collected, onCollect, onBasis }: Props) {
  const witness = message.role === 'witness';
  return <article className={`${styles.message} ${witness ? styles.witnessMessage : styles.playerMessage}`}>
    {witness && <span className={styles.messageAvatar} aria-hidden="true" />}
    <div className={styles.messageBody}><div className={styles.messageContent}><p>{message.text}</p></div>
      {witness && !message.isWelcome && <div className={styles.messageActions}><button type="button" onClick={onCollect}>{collected ? '已收录 ✓' : '收录为证言'}</button><button type="button" onClick={onBasis}>查看依据</button></div>}</div>
    {!witness && <span className={styles.messageAvatar} aria-hidden="true" />}
  </article>;
}
