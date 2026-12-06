import { useState } from 'react';
import { AssetSlot, Dialogue, GameDialog, PreviewTag, Scene, type ViewProps } from './components';
import ActionComposer from './ActionComposer';
import DemoScenes from './DemoScenes';
import ReversalFeedback from './ReversalFeedback';
import { courtCast, skeletonAssets } from './assets';
import type { CourtAction } from './state';
import styles from './ui-skeleton.module.css';

const actions: CourtAction[] = ['回应', '追问', '异议'];
const hints = { 回应: '陈述理由', 追问: '核对前提与依据', 异议: '质疑推理' };

export default function CourtView({ state, dispatch }: ViewProps) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [cue, setCue] = useState<'异议' | '追问' | null>(null);
  const lastMessage = state.messages.at(-1);
  const hasCurrentMessage = lastMessage?.deepened === Boolean(state.deepenedQuestion);
  const showOpponent = state.courtSpeaker !== 'player' || !hasCurrentMessage;
  const current = state.activeCase;
  const position = current.positions.find(item => item.id === state.side);
  const opposite = current.positions.find(item => item.id !== state.side);
  const reversal = state.reversals.find(event => event.target.id === state.target.id);
  const breakthrough = Boolean(state.reply && reversal?.messageId === lastMessage?.id && reversal);
  const dialogue = !showOpponent && lastMessage ? lastMessage.text : state.reply ?? (reversal ? reversal.concession : state.target.text);
  const usedCard = hasCurrentMessage && state.evidenceCards.find(card => card.id === lastMessage?.evidenceId);
  const speaker = showOpponent ? `${courtCast.opponent.name} · 对席` : `${courtCast.player.name} · 我方`;
  const source = !showOpponent && lastMessage ? lastMessage.source === 'scripted-demo' ? '预写示例陈述' : '我的陈述 · 已记入笔录'
    : state.reply || reversal ? '预写对手回应' : '预写开场';
  const pause = () => dispatch({ type: 'navigate', screen: 'hub' });

  return <section className={styles.courtScreen} aria-label="庭审">
    <div className={styles.courtVisual}>
      <Scene name="courtroom">
        <AssetSlot name={courtCast.player.neutral} className={styles.playerSprite} />
        <AssetSlot name={courtCast.judge.neutral} className={styles.judgeSprite} />
        <AssetSlot name={breakthrough ? courtCast.opponent.concession : courtCast.opponent.neutral} className={styles.opponentSprite} />
        {skeletonAssets.courtroomForeground.src && <AssetSlot name="courtroomForeground" className={styles.courtForeground} />}
      </Scene>
      <div className={styles.courtSceneInfo}><span className={styles.locationBadge}>庭审 · 第 {state.round} 轮</span><span className={styles.positionBadge}>我方 · {state.deepenedQuestion ? state.deepeningStance : position?.name}</span></div>
      <div className={styles.issueBanner}>
        <small>{state.deepenedQuestion ? '当前辩题 · 已深化' : '当前辩题'}</small>
        <h1>{state.deepenedQuestion ?? current.question}</h1>
        <p className={styles.currentClaim}><strong>{reversal ? '原论点 · 已有示例让步' : '当前论点'}</strong>{state.target.text}</p>
      </div>
      <div className={styles.courtSeats} aria-label="庭审席位"><span>我方 · {position?.name}</span><span>{courtCast.judge.name}</span><span>对席 · {opposite?.name}</span></div>
    </div>
    <div className={styles.courtBottom}>
      <div className={styles.courtUtility}>
        <button onClick={pause}>Ⅱ 暂停庭审 · 返回大厅</button>
        <span>{state.draft.trim() ? `「${state.action}」草稿已保留` : `已记入 ${state.messages.length} 次陈述`}</span>
        <button onClick={() => setClosing(true)}>申请结案 ↗</button>
      </div>
      <Dialogue key={speaker} speaker={speaker} text={dialogue} complete={state.dialogueRead} onRead={() => dispatch({ type: 'read-dialogue' })} tag={source} />
      {usedCard && <div className={styles.courtEvidence}><AssetSlot name="presentEffect" /><span>随行动出示 · {usedCard.title} <PreviewTag>模拟材料</PreviewTag></span></div>}
      <div className={styles.actionBar} aria-label="庭审主要行动">{actions.map(action => <button key={action} data-action={action} onClick={() => {
        setCue(action === '回应' ? null : action);
        dispatch({ type: 'compose', action });
      }}><strong>{action}</strong><span>{hints[action]}</span><b aria-hidden="true">↗</b></button>)}</div>
      <div className={styles.courtSubline}>
        <button onClick={() => dispatch({ type: 'court-speaker', speaker: showOpponent ? 'player' : 'opponent' })} disabled={!hasCurrentMessage}>{showOpponent ? '回看我的陈述' : '回看对手发言'}</button>
        {state.pendingDeepening && <button className={styles.pendingDeepening} onClick={() => dispatch({ type: 'navigate', screen: 'deepening' })}>◇ 有一个问题待深化</button>}
        {current.origin === 'seed' && <button onClick={() => setDemoOpen(true)} disabled={Boolean(state.deepenedQuestion)}>试玩交锋片段 ↗</button>}
      </div>
    </div>
    {demoOpen && <DemoScenes state={state} dispatch={dispatch} onClose={() => setDemoOpen(false)} />}
    {state.composing && !demoOpen && <ActionComposer state={state} dispatch={dispatch} cue={cue} onDismissCue={() => setCue(null)} />}
    {state.activeReversalId && !state.composing && !demoOpen && <ReversalFeedback state={state} dispatch={dispatch} />}
    {closing && <GameDialog title="结束本场探索" subtitle="认知判决书" onClose={() => setClosing(false)}>
      <label className={styles.fieldLabel} htmlFor="final-view">你现在怎么看？<small>选填</small></label>
      <textarea id="final-view" rows={3} value={state.finalThought} onChange={event => dispatch({ type: 'final-thought', value: event.target.value })} placeholder="写下现在的看法，或保留判断。" />
      {state.draft.trim() && <p className={styles.microcopy}>未提交的草稿会保存在本地，判决书依据已记入的庭审记录。</p>}
      <div className={styles.composerBottom}><button className={styles.secondary} onClick={() => setClosing(false)}>继续庭审</button><button className={styles.primary} onClick={() => dispatch({ type: 'navigate', screen: 'verdict' })}>归档并查看判决书 →</button></div>
    </GameDialog>}
  </section>;
}
