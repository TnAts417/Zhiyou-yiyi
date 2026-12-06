import type { InterviewMessage, Witness } from './interview.types';
import styles from './interview.module.css';

type DialogState = { kind: 'collect' | 'basis' | 'source'; message?: InterviewMessage };
type Props = { witness: Witness; state: DialogState; collected: boolean; onClose: () => void; onCollect: (message: InterviewMessage) => void };

export default function TestimonyDialog({ witness, state, collected, onClose, onCollect }: Props) {
  const isCollect = state.kind === 'collect';
  return <div className={styles.dialogBackdrop} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="testimony-title" className={styles.testimonyDialog}>
    <div className={styles.dialogTop}><span className={styles.eyebrow}>WITNESS {witness.id} / INTERVIEW FILE</span><button type="button" aria-label="关闭弹窗" onClick={onClose}>×</button></div>
    <h2 id="testimony-title">{isCollect ? '收录证言' : state.kind === 'basis' ? '回答依据' : '原始材料'}</h2>
    {state.message && <><p className={styles.dialogWitness}>证人 {witness.id} · {witness.name}</p><blockquote>{state.message.text}</blockquote></>}
    {isCollect ? <><p className={styles.dialogNotice}>这是一段模拟证言。收录后仅保存在当前预览页的内存中，尚不会进入游戏证物管理室。</p><button className={styles.dialogPrimary} type="button" onClick={() => state.message && onCollect(state.message)} disabled={collected}>{collected ? '已收录 ✓' : '确认收录（演示）'}</button></> : <><div className={styles.basisBox}><strong>来源状态</strong><p>本页使用预设人物经历和模拟回答，没有连接知乎原文或真实 AI。请勿把这些文字当成真实作者证言。</p></div><p className={styles.dialogNotice}>后续接入真实材料时，应展示原文链接、作者及本条回答引用的具体内容。</p><button className={styles.dialogSecondary} type="button" onClick={onClose}>返回访谈</button></>}
  </section></div>;
}
