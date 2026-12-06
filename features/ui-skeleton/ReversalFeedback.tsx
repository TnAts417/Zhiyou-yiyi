import { AssetSlot, GameDialog, PreviewTag, type ViewProps } from './components';
import styles from './ui-skeleton.module.css';

export default function ReversalFeedback({ state, dispatch }: ViewProps) {
  const event = state.reversals.find(item => item.id === state.activeReversalId)!;
  const message = state.messages.find(item => item.id === event.messageId)!;
  const evidence = state.evidenceCards.find(item => item.id === event.evidenceId);
  return <GameDialog title="逆转 · 交锋突破" subtitle="本地预写片段 / BREAKTHROUGH" onClose={() => dispatch({ type: 'acknowledge-reversal' })} className={styles.reversalDialog} wide>
    <div className={styles.reversalWord} aria-hidden="true"><AssetSlot name="reversalEffect" /><span>逆转</span></div><PreviewTag>示例结果 · 当前辩题保持不变</PreviewTag>
    <div className={styles.breakthroughGrid}><section><small>被击破的论点</small><h3>{event.target.text}</h3><small>这次{message.action}{evidence ? ' · 附证' : ' · 无附证'}</small><p className={styles.breakthroughExcerpt}>{message.text}</p>{evidence && <p className={styles.microcopy}>模拟证物：{evidence.title}</p>}</section><section><small>突破的依据</small><p>{event.reason}</p><small>对手的实质让步</small><blockquote>{event.concession}</blockquote></section></div>
    <div className={styles.breakthroughActions}><button className={styles.textButton} onClick={() => dispatch({ type: 'acknowledge-reversal' })}>跳过演出，继续庭审</button>{state.pendingDeepening ? <button className={styles.primary} onClick={() => dispatch({ type: 'acknowledge-reversal', viewDeepening: true })}>看看待深化的新问题 →</button> : <button className={styles.primary} onClick={() => dispatch({ type: 'acknowledge-reversal' })}>继续当前交锋 →</button>}</div>
    <button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'hub' })}>暂停庭审 · 返回大厅</button>

  </GameDialog>;
}
