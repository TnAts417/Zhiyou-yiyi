import type { ReactNode } from 'react';
import { Dialogue } from '../components';
import { ArchiveIcon } from './ArchiveIcon';
import styles from './archive-ui.module.css';
type Props = { speaker: string; affiliation: string; opponent?: boolean; side?: '正方' | '反方' | '法官'; tag: string; text: string; complete: boolean; onRead: () => void; status: string; draftNote?: string; tools?: ReactNode };
export function ArchiveDialogue({ speaker, affiliation, opponent = false, side, tag, text, complete, onRead, status, draftNote, tools }: Props) {
  return <div className={styles.dialogue} data-archive-dialogue>
    <svg className={styles.dialogueEdge} viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path d="M14 2H980L998 24V181L984 198H17L2 181V20Z"/><path d="M20 8H976L992 27V178L981 192H20L8 178V23Z"/></svg>
    <header className={styles.dialogueHeader}>
      <div className={styles.nameplate}><ArchiveIcon name="clip"/><strong>{speaker}</strong></div>
      <span className={styles.affiliation} data-opponent={side?undefined:opponent} data-side={side}>{affiliation}</span>
    </header>
    <Dialogue speaker={speaker} tag={tag} text={text} immersive complete={complete} onRead={onRead}/>
    <footer className={styles.dialogueTools} data-archive-tools>
      <span className={styles.turn} role="status"><i aria-hidden="true"/>{status}{draftNote && <small>{draftNote}</small>}</span>
      <div className={styles.tools}>{tools}</div>
    </footer>
  </div>;
}
