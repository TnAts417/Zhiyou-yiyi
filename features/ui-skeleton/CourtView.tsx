import { useEffect, useRef, useState } from 'react';
import { GameDialog, type ViewProps } from './components';
import ActionComposer from './ActionComposer';
import { useLive } from './live-context';
import { useCourtRequest } from './live-court-request';
import { advance, closeCase, finishOpening } from '../../lib/game';
import type { Verdict } from '../../types';
import ReversalFeedback from './ReversalFeedback';
import CourtStage from './CourtStage';
import HallReturnBadge from './HallReturnBadge';
import { courtCast, type AssetName } from './assets';
import { actionSemantic, newCourtMessage, submittedEvidence } from './court-presentation';
import type { CourtAction, PreviewMessage } from './state';
import type { SoundCue } from './sound-effects';
import styles from './ui-skeleton.module.css';
import layout from './court-layout.module.css';
import { ArchiveAction, ArchiveTool } from './archive-ui/ArchiveAction';
import { ArchiveDialogue } from './archive-ui/ArchiveDialogue';

type Props = ViewProps & { closing: boolean; onCloseClosing: () => void; onReturn: () => void; playSound: (cue: SoundCue) => void };
const actions: CourtAction[] = ['回应', '追问', '异议'];
const hints = { 回应: '陈述理由与条件', 追问: '核实前提与依据', 异议: '指出推理中的问题' };
const icons = { 回应: 'speech', 追问: 'search', 异议: 'objection' } as const;

export default function CourtView({ state, dispatch, closing, onCloseClosing, onReturn, playSound }: Props) {
  const { game, setGame, final, setFinal, go } = useLive();
  const { busy, error, run } = useCourtRequest();
  function finish(conceding: boolean) {
    if (!game || busy) return;
    const frozen = game.phase === 'closing' ? game : closeCase(game, final, conceding);
    setGame(frozen);
    void run<Verdict>('verdict', { game: frozen, finalView: frozen.finalView }, verdict => {
      setGame({ ...frozen, phase: 'verdict', verdict }); go('verdict');
    });
  }
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [performance, setPerformance] = useState<PreviewMessage | null>(null);
  const [showWord, setShowWord] = useState(false);
  const [liveReversalId, setLiveReversalId] = useState<string | null>(null);
  const [insight, setInsight] = useState<string | null>(null);
  const previous = useRef(state.messages);
  const courtRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const measure = () => courtRef.current?.style.setProperty('--court-controls-height', `${controls.getBoundingClientRect().height}px`);
    measure();
    const observer = new ResizeObserver(measure); observer.observe(controls);
    return () => observer.disconnect();
  }, []);
  const lastMessage = state.messages.at(-1);
  const lastLine = lastMessage && game?.lines[Number(lastMessage.id)];
  const hasCurrentMessage = !!lastLine && lastLine.topic === game?.topic && lastLine.round === game?.round;
  const showOpponent = !performance && (state.courtSpeaker !== 'player' || !hasCurrentMessage);
  const current = state.activeCase;
  const position = current.positions.find(item => item.id === state.side);
  const opposite = current.positions.find(item => item.id !== state.side);
  const reversal = hasCurrentMessage && state.reversals.find(event => event.messageId === lastMessage?.id);
  const breakthrough = Boolean(reversal);
  const ruling = game?.lines.findLast(line => line.speaker === 'judge' && line.topic === game.topic && line.round === game.round);
  const dialogueId = [showOpponent ? 'opponent' : 'player', game?.lines.findLastIndex(line => line.speaker === (showOpponent ? 'opponent' : 'user'))].join('-');
  const [readId, setReadId] = useState('');
  const dialogue = !showOpponent && lastMessage ? lastMessage.text : state.reply ?? (reversal ? reversal.concession : state.target.text);
  const snapshot = submittedEvidence(game, performance);
  const presentedCard = snapshot ? { id: snapshot.id, title: snapshot.title, summary: snapshot.summary, type: snapshot.source === 'zhihu' ? '知乎搜索结果' : '演示材料', limit: snapshot.limitation || snapshot.readScope || '请结合原文判断适用范围。' } : performance?.evidenceId ? state.evidenceCards.find(card => card.id === performance.evidenceId) : undefined;
  const usedCard = hasCurrentMessage && state.evidenceCards.find(card => card.id === lastMessage?.evidenceId);
  const speaker = performance ? 'defense' : showOpponent ? 'prosecution' : 'defense';
  const source = !showOpponent && lastMessage ? lastMessage.action : state.reply || reversal ? '对席回应' : '开庭陈述';
  const opponentEmotion = game?.emotion === 'thoughtful' ? 'think' : game?.emotion === 'surprised' ? 'surprised' : game?.emotion === 'confident' ? 'answer' : 'neutral';
  const semantic = performance ? actionSemantic(performance.action, Boolean(presentedCard)) : showOpponent ? breakthrough ? 'relieved' : opponentEmotion : actionSemantic(lastMessage?.action ?? '回应', Boolean(usedCard));
  const effect: AssetName | null = !showWord || !performance ? null : presentedCard ? 'presentEffect' : performance.action === '异议' ? 'objectionEffect' : performance.action === '追问' ? 'pressEffect' : null;
  useEffect(() => {
    const committed = newCourtMessage(previous.current, state.messages);
    previous.current = state.messages;
    if (!committed) return;
    if (committed.action === '异议') playSound('objection');
    setPerformance(null); setInsight(null);
    if (state.activeReversalId) { setLiveReversalId(state.activeReversalId); return; }
    setPerformance(committed); setShowWord(true);
    if (state.pendingDeepening?.messageId === committed.id) setInsight(state.pendingDeepening.question);
    const timer = window.setTimeout(() => { setShowWord(false); if (!committed.evidenceId) setPerformance(null); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1100);
    const insightTimer = window.setTimeout(() => setInsight(null), 5000);
    return () => { window.clearTimeout(timer); window.clearTimeout(insightTimer); };
  }, [state.messages, state.activeReversalId, state.pendingDeepening, playSound]);
  useEffect(() => { setPerformance(null); setShowWord(false); setInsight(null); }, [game?.topic, game?.round]);
  const skip = () => { setPerformance(null); setShowWord(false); setInsight(null); };
  function openAction(action?: CourtAction) {
    playSound('court-button');
    skip();
    setEvidenceOpen(!action);
    dispatch({ type: 'compose', action });
  }
  const canAct = game?.phase === 'court' && !busy && !game.opening && !state.closed && !state.composing && !state.activeReversalId && !closing;
  return <section ref={courtRef} className={layout.court} aria-label="庭审" data-court-immersive>
    <div className={layout.stage}>
      <CourtStage speaker={speaker} semantic={semantic} reaction={breakthrough ? 'relieved' : opponentEmotion} leftLabel={state.deepenedQuestion ? game?.side ?? '' : position?.name ?? '未选立场'} rightLabel={opposite?.name ?? '对席'} effect={effect} onSkip={performance ? skip : undefined} />
      <HallReturnBadge className={layout.hallReturn} hintText="去往查证或回看证据" onReturn={onReturn} />
      {insight && <aside className={layout.insight} role="status"><small>发现值得继续探索的问题</small><p>{insight}</p><button aria-label="收起问题提示" onClick={() => setInsight(null)}>×</button></aside>}
      {presentedCard && <article className={layout.evidence} aria-label="正式出示的证物" data-presented-evidence={presentedCard.id}>
        <header><small>已随{performance?.action}提交 · {presentedCard.id}</small><button onClick={skip} aria-label="关闭证物展示">×</button></header>
        <h2>{presentedCard.title}</h2><small>{presentedCard.type}{snapshot?.author && ` · ${snapshot.author}`}</small><p>{presentedCard.summary}</p><h3>适用范围</h3><p>{presentedCard.limit}</p>
        {snapshot?.url && /^https?:\/\//i.test(snapshot.url) && <a href={snapshot.url} target="_blank" rel="noreferrer">阅读原文 ↗</a>}
        {state.evidenceNotes[presentedCard.id] && <p>我的笔记 · {state.evidenceNotes[presentedCard.id]}</p>}
        <p className={layout.note}>{presentedCard.type === '演示材料' ? '当前材料为情境示例。' : '请核对原文与适用范围。'}出示不代表其证明力得到确认。</p><button onClick={skip}>收起证物，继续庭审</button>
      </article>}
    </div>
    <div ref={controlsRef} className={layout.bottom} data-court-controls>
      <div className={layout.controlStack} data-archive-stack>
        <ArchiveDialogue key={dialogueId + ':' + dialogue} speaker={showOpponent ? courtCast.opponent.name : courtCast.player.name}
          opponent={showOpponent}
          affiliation={`${showOpponent ? '对席' : '我方'} · ${showOpponent ? opposite?.name ?? '对席' : state.deepenedQuestion ? state.deepeningStance : position?.name ?? '未选立场'}`}
          tag={source} text={dialogue} complete={readId === dialogueId} onRead={() => setReadId(dialogueId)}
          status={state.composing ? '正在准备陈述 · 尚未提交' : state.activeReversalId ? '查看本次认知事件' : '轮到你发言'} draftNote={state.draft.trim() ? '草稿已保留' : undefined}
          tools={<>
            {hasCurrentMessage && <ArchiveTool icon="book" onClick={() => { skip(); dispatch({ type: 'court-speaker', speaker: showOpponent ? 'player' : 'opponent' }); }}>{showOpponent ? '回看我的陈述' : '回看对手发言'}</ArchiveTool>}
            {state.pendingDeepening && <ArchiveTool icon="insight" onClick={() => dispatch({ type: 'navigate', screen: 'deepening' })} disabled={Boolean(state.activeReversalId)}>有一个问题待深化</ArchiveTool>}
            {usedCard && <ArchiveTool icon="folder" onClick={() => { setPerformance(lastMessage!); setShowWord(false); }}>查看本次附证</ArchiveTool>}
            {game?.phase === 'court' && game.topic === game.case.question && !!game.case.issues[game.issueIndex + 1] && <ArchiveTool icon="speech" disabled={!canAct} onClick={() => { skip(); setGame(advance(game)); }}>进入下一争议</ArchiveTool>}
            {game?.opening && <ArchiveTool icon="speech" disabled={busy} onClick={() => run<{ text: string }>('debate', { game, opening: true }, result => setGame(finishOpening(game, result.text)))}>重试新题开场</ArchiveTool>}
          </>}/>
        {ruling && <details><summary>查看裁定 · {ruling.assessment?.support}</summary>{ruling.text}</details>}
        {error && <p role="status">{error}</p>}
        <div className={layout.actions} aria-label="庭审主要行动">
          {actions.map(action => <ArchiveAction key={action} label={action} hint={hints[action]} icon={icons[action]} tone={action === '异议' ? 'red' : 'blue'} data-action={action} disabled={!canAct} aria-pressed={state.composing && state.action === action} onClick={() => openAction(action)}/>) }
          <ArchiveAction label="证物" hint={state.selectedEvidenceId ? '已选附件 · 待提交' : '查看与选择附件'} icon="folder" count={state.collectedIds.length} tone="charcoal" className={layout.evidenceAction} disabled={!canAct} onClick={() => openAction()}/>
        </div>
      </div>
    </div>
    {state.composing && <ActionComposer state={state} dispatch={dispatch} evidenceOpen={evidenceOpen} onReturn={onReturn} onReversal={id => dispatch({ type: 'show-reversal', id })} />}
    {state.activeReversalId && state.reversals.some(event => event.id === state.activeReversalId) && !state.composing && <ReversalFeedback state={state} dispatch={dispatch} onReturn={onReturn} animated={state.activeReversalId === liveReversalId} />}
    {(closing || game?.phase === 'closing') && <GameDialog title="结束本场探索" subtitle="认知判决书" onClose={onCloseClosing}>
      <label className={styles.fieldLabel} htmlFor="final-view">你现在怎么看？<small>选填</small></label>
      <textarea id="final-view" rows={3} disabled={game?.phase === 'closing'} value={final} onChange={event => setFinal(event.target.value)} placeholder="写下现在的看法，或保留判断。" />
      {state.pendingDeepening && <p className={styles.microcopy}>仍有待深化问题：{state.pendingDeepening.question}</p>}
      {state.draft.trim() && <p className={styles.microcopy}>未提交的草稿会保存在本地，判决书依据已记入的庭审记录。</p>}
      <div className={styles.composerBottom}>{game?.phase !== 'closing' && <button className={styles.secondary} onClick={onCloseClosing}>继续庭审</button>}<button className={styles.primary} disabled={busy} onClick={() => finish(false)}>{game?.phase === 'closing' ? (game.conceded ? '重新生成认输判决书' : '重新生成判决书') : '归档并查看判决书 →'}</button>{game?.phase !== 'closing' && <button className={styles.secondary} disabled={busy} onClick={() => finish(true)}>认输并结案</button>}<p role="status">{busy ? '正在归档…' : error}</p></div>
    </GameDialog>}
  </section>;
}
