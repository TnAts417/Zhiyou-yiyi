import { useState } from 'react';
import { GameDialog, PreviewTag, type ViewProps } from './components';
import { demoScenes, evidencePreviews } from './fixtures';
import styles from './ui-skeleton.module.css';

export default function DemoScenes({ state, dispatch, onClose }: ViewProps & { onClose: () => void }) {
  const [selectedId, setSelectedId] = useState(demoScenes.find(scene => !state.playedSceneIds.includes(scene.id) && !state.reversals.some(reversal => reversal.target.id === scene.target.id))?.id ?? demoScenes[0].id);
  const scene = demoScenes.find(item => item.id === selectedId)!;
  const evidence = evidencePreviews.find(item => item.id === scene.evidenceId);
  const missingEvidence = evidence && !state.collectedIds.includes(evidence.id);
  const resolvedClaim = state.reversals.some(reversal => reversal.target.id === scene.target.id);
  const played = state.playedSceneIds.includes(scene.id);
  const deepeningHandled = Boolean(scene.deepening && state.deepeningRecords.some(record => record.id === scene.deepening?.id));
  return <GameDialog title="试玩交锋片段" subtitle="预写陈述与结果 / LOCAL SCENES" onClose={onClose} wide>
    <p className={styles.demoIntro}>选择一个片段体验交锋节奏。载入会切换到该片段的目标论点，还需你点击提交；编辑后恢复自由陈述。它不会分析你的自由输入。</p>
    {state.draft && <p className={styles.microcopy}>当前有未提交草稿，载入片段会替换这段草稿。可以关闭窗口继续原稿。</p>}
    <div className={styles.demoLayout}><nav className={styles.demoSceneList} aria-label="预写交锋片段">{demoScenes.map(item => <button key={item.id} aria-pressed={selectedId === item.id} onClick={() => setSelectedId(item.id)}><strong>{item.title}</strong><small>{item.description}</small>{state.playedSceneIds.includes(item.id) && <em>本场已演示</em>}</button>)}</nav>
      <article className={styles.demoSceneDetail}><PreviewTag>明确的预写示例</PreviewTag><h3>{scene.title}</h3><small>对手的论点</small><p>{scene.target.text}</p><small>我方{scene.action}</small><blockquote>{scene.text}</blockquote>
        {evidence && <div className={styles.demoEvidence}><strong>片段所需模拟证物：{evidence.title}</strong>{missingEvidence ? <button className={styles.secondary} onClick={() => dispatch({ type: 'collect', id: evidence.id })}>收录片段所需模拟证物 ＋</button> : <span>已收录 · 载入后作为本次行动附件</span>}</div>}
        {resolvedClaim && <p className={styles.microcopy}>本案已记录针对这个论点的突破。</p>}
        <p className={styles.microcopy}>结果：{scene.reversal ? '逆转突破' : '无逆转'} · {deepeningHandled ? '同一深化建议已处理，不重复提出' : scene.deepening ? '有深化问题建议' : '不改题'}。本场每个片段可提交一次。</p>
        <button className={styles.primary} disabled={Boolean(missingEvidence) || played || resolvedClaim || Boolean(state.deepenedQuestion) || (deepeningHandled && !scene.reversal)} onClick={() => { dispatch({ type: 'load-demo', scene }); onClose(); }}>载入片段，准备陈述 →</button>
        {state.deepenedQuestion && <p className={styles.microcopy}>当前议题已深化。重新开庭后可以再演示这些首案片段。</p>}
      </article></div>
  </GameDialog>;
}
