import { useEffect, useRef, useState } from 'react';
import { type ViewProps } from './components';
import CourtOverlay from './CourtOverlay';
import overlay from './court-overlay.module.css';
import ActionComposer from './ActionComposer';
import {useCourtSubmission} from './use-court-submission';
import {CardSources} from './EvidenceSource';
import { useLive } from './live-context';
import { useCourtRequest } from './live-court-request';
import { advance, closeCase, finishOpening } from '../../lib/game';
import type { Verdict } from '../../types';
import ReversalFeedback from './ReversalFeedback';
import CourtStage from './CourtStage';
import HallReturnBadge from './HallReturnBadge';
import {courtIdentity} from './court-identity';
import {courtResultEvents} from './court-fx';
import {CourtFXLayer,CourtFXSettings,useCourtFX} from './CourtFX';
import { actionSemantic, newCourtMessage, submittedEvidence } from './court-presentation';
import type { CourtAction, PreviewMessage } from './state';
import layout from './court-layout.module.css';
import { ArchiveAction, ArchiveTool } from './archive-ui/ArchiveAction';
import { ArchiveDialogue } from './archive-ui/ArchiveDialogue';

type Props = ViewProps & { playSound:(cue:'court-button'|'objection')=>void; closing: boolean; suspended?:boolean; onCloseClosing: () => void };
const actions: CourtAction[] = ['回应', '追问', '异议'];
const hints = { 回应: '陈述理由与条件', 追问: '核实前提与依据', 异议: '指出推理中的问题' };
const icons = { 回应: 'speech', 追问: 'search', 异议: 'objection' } as const;

export default function CourtView({ state, dispatch, closing, playSound, suspended=false, onCloseClosing }: Props) {
  const { game, setGame, final, setFinal, go } = useLive();
  const { busy, error, run } = useCourtRequest();
  function finish(conceding: boolean) {
    if (!game || busy) return;
    const frozen = game.phase === 'closing' ? game : closeCase(game, final, conceding);
    setGame(frozen);
    void run<Verdict>('verdict', { game: frozen, finalView: frozen.finalView }, verdict => {
      try { sessionStorage.setItem('zhiyou-verdict-ceremony', '1'); } catch {}
      setGame({ ...frozen, phase: 'verdict', verdict }); go('verdict');
    });
  }
  const fx=useCourtFX();
  const identity=courtIdentity(game?.side??'正方');
  const [performance, setPerformance] = useState<PreviewMessage | null>(null);
  const [readingEvidence,setReadingEvidence]=useState<PreviewMessage|null>(null);
  const [dismissedEvidenceId,setDismissedEvidenceId]=useState<string|null>(null);
  const submission=useCourtSubmission({dispatch,onCancel:fx.cancel,onStart:(move,id)=>{if(move.action==='异议')playSound('objection');setReadingEvidence(null);fx.enqueue(move.action==='回应'?[]:[{id,kind:move.action==='异议'?'objection':'question',actor:identity.player.side,text:move.text}])}});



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
  const reversal = hasCurrentMessage && state.reversals.find(event => event.messageId === lastMessage?.id);
  const breakthrough = Boolean(reversal);
  const dialogueId = [showOpponent ? 'opponent' : 'player', game?.lines.findLastIndex(line => line.speaker === (showOpponent ? 'opponent' : 'user'))].join('-');
  const [readId, setReadId] = useState('');
  const dialogue = !showOpponent && lastMessage ? lastMessage.text : state.reply ?? (reversal ? reversal.concession : state.target.text);
  const candidateEvidence=fx.current?.kind==='evidence'?state.messages.find(m=>m.id===String(fx.current!.line))??null:readingEvidence??performance;
  const evidenceMessage=candidateEvidence?.id===dismissedEvidenceId?null:candidateEvidence;
  const snapshot = submittedEvidence(game, evidenceMessage);
  const presentedCard = snapshot ? { id: snapshot.id, title: snapshot.title, summary: snapshot.summary, type: snapshot.investigation ? snapshot.type : snapshot.source === 'zhihu' ? '知乎搜索结果' : '演示材料', limit: snapshot.limitation || snapshot.readScope || '请结合原文判断适用范围。' } : evidenceMessage?.evidenceId ? state.evidenceCards.find(card => card.id === evidenceMessage.evidenceId) : undefined;
  const usedCard=hasCurrentMessage&&submittedEvidence(game,lastMessage??null);
  const activeSide=fx.current?.kind==='reversal'&&fx.current.affected?fx.current.affected:fx.current?.actor==='法官'?'法官':fx.current?.actor??(performance?identity.player.side:showOpponent?identity.opponent.side:identity.player.side);
  const speaker=activeSide==='法官'?'judge':activeSide==='正方'?'defense':'prosecution';
  const source=hasCurrentMessage?(showOpponent?'对席回应':lastMessage?.action??'回应'):'开庭陈述';
  const fxTags={question:'追问',objection:'异议',evidence:'正式附证',ruling:'裁定',reply:'对席回应',reversal:'实质让步',deepening:'深化问题'};
  const opponentEmotion = game?.emotion === 'thoughtful' ? 'think' : game?.emotion === 'surprised' ? 'surprised' : game?.emotion === 'confident' ? 'answer' : 'neutral';
  const semantic = fx.current?.kind==='reversal'?'pressured':fx.current?.kind==='ruling'?'judge_decision':fx.current?.kind==='question'?'question':fx.current?.kind==='objection'?'objection':fx.current?.kind==='evidence'?'evidence':performance ? actionSemantic(performance.action, Boolean(presentedCard)) : showOpponent ? breakthrough ? 'relieved' : opponentEmotion : actionSemantic(lastMessage?.action ?? '回应', Boolean(usedCard));
  useEffect(() => {
    const committed=newCourtMessage(previous.current,state.messages);previous.current=state.messages;
    if(committed&&game){setPerformance(null);setReadingEvidence(null);setDismissedEvidenceId(null);fx.enqueue(courtResultEvents(game,Number(committed.id)));submission.committed();}
  },[state.messages,game,fx.enqueue]);
  useEffect(()=>{submission.cancel();setPerformance(null);setReadingEvidence(null)},[game?.topic,game?.round,closing,suspended,submission.cancel]);
  useEffect(()=>{if(fx.current?.kind==='evidence'){const message=state.messages.find(m=>m.id===String(fx.current!.line));if(message)setReadingEvidence(message)}},[fx.current,state.messages]);
  const reversalToShow = useRef<string|null>(null);
  useEffect(()=>{
    if(fx.current?.kind==='reversal')reversalToShow.current=String(fx.current.line);
    if(!fx.current && reversalToShow.current){
      dispatch({type:'show-reversal',id:reversalToShow.current});
      reversalToShow.current=null;
    }
  },[fx.current,dispatch]);
  const skip=()=>{setPerformance(null);setReadingEvidence(null);fx.cancel()};
  const closeEvidence=()=>{setDismissedEvidenceId(evidenceMessage?.id??null);setReadingEvidence(null);setPerformance(null)};
  const canAct = game?.phase === 'court' && !busy && !game.opening && !state.closed && !state.composing && !state.activeReversalId && !closing && !suspended && !fx.current && submission.phase==='idle';
  return <section ref={courtRef} className={layout.court} aria-label="庭审" data-court-immersive>
    <div className={layout.stage}>
      <CourtStage impact={!fx.reduced&&(fx.current?.kind==='objection'||fx.current?.kind==='reversal')?fx.current.kind:undefined} speaker={speaker} semantic={semantic} reaction={fx.current?.kind==='reversal'?'pressured':fx.current?'neutral':breakthrough?'relieved':opponentEmotion} playerSide={game?.side} leftLabel={`正方 · ${identity.left.control}`} rightLabel={`反方 · ${identity.right.control}`} onSkip={performance ? skip : undefined} />
      <CourtFXLayer event={state.composing?undefined:fx.current} onSkip={fx.skip} reduced={fx.reduced} flash={fx.settings.flash}/>
      <CourtFXSettings fx={fx}/>
      <HallReturnBadge className={layout.hallReturn} onReturn={()=>{skip();go('hub')}}/>
      {presentedCard && <article className={layout.evidence} aria-label="正式出示的证物" data-presented-evidence={presentedCard.id}>
        <header><small>已随{evidenceMessage?.action}提交 · {presentedCard.id}</small><button onClick={closeEvidence} aria-label="关闭证物展示">×</button></header>
        <h2>{presentedCard.title}</h2><small>{presentedCard.type}{snapshot?.author && ` · ${snapshot.author}`}</small><p>{presentedCard.summary}</p><h3>适用范围</h3><p>{presentedCard.limit}</p>
        {snapshot && <CardSources card={snapshot}/>}
        {state.evidenceNotes[presentedCard.id] && <p>我的笔记 · {state.evidenceNotes[presentedCard.id]}</p>}
        <p className={layout.note}>{presentedCard.type === '演示材料' ? '当前材料为情境示例。' : '请核对原文与适用范围。'}出示不代表其证明力得到确认。</p><button onClick={closeEvidence}>收起证物，继续庭审</button>
      </article>}
    </div>
    <div ref={controlsRef} className={layout.bottom} data-court-controls>
      <div className={layout.controlStack} data-archive-stack>
        <ArchiveDialogue key={dialogueId + ':' + dialogue} speaker={activeSide==='法官'?'刘看山法官':activeSide==='正方'?'刘看山律师':'刘看山检察官'}
          side={activeSide}
          affiliation={activeSide==='法官'?'中立裁判':(activeSide===game?.side?'我方':'对席')+' · '+activeSide}
          tag={fx.current?fxTags[fx.current.kind]:source} text={fx.current?.kind==='reversal'?game?.lines[fx.current.line??-1]?.reversal?.concession??fx.current.text:fx.current?.text??dialogue} complete={readId === dialogueId} onRead={() => setReadId(dialogueId)}
          status={submission.phase==='waiting'?'正在等待裁定与回应':fx.current?'演出中 · 可跳过':state.composing ? '正在准备陈述 · 尚未提交' : state.activeReversalId ? '查看本次认知事件' : '轮到你发言'} draftNote={state.draft.trim() ? '草稿已保留' : undefined}
          tools={<>
            {submission.phase==='waiting'&&<ArchiveTool icon="speech" onClick={()=>submission.cancel(true)}>返回陈述</ArchiveTool>}
            {hasCurrentMessage && <ArchiveTool icon="book" onClick={() => { skip(); dispatch({ type: 'court-speaker', speaker: showOpponent ? 'player' : 'opponent' }); }}>{showOpponent ? '回看我的陈述' : '回看对手发言'}</ArchiveTool>}
            {state.pendingDeepening && <ArchiveTool icon="insight" onClick={() => dispatch({ type: 'navigate', screen: 'deepening' })} disabled={Boolean(state.activeReversalId)||!!fx.current}>有一个问题待深化</ArchiveTool>}
            {reversal && <ArchiveTool icon="book" disabled={!!fx.current} onClick={()=>dispatch({type:'show-reversal',id:reversal.id})}>查看本次逆转</ArchiveTool>}
            {usedCard && <ArchiveTool icon="folder" onClick={() => { setDismissedEvidenceId(null);setPerformance(lastMessage!); }}>查看本次附证</ArchiveTool>}
            {game?.phase === 'court' && game.topic === game.case.question && !!game.case.issues[game.issueIndex + 1] && <ArchiveTool icon="speech" disabled={!canAct} onClick={() => { skip(); setGame(advance(game)); }}>进入下一争议</ArchiveTool>}
            {game?.opening && <ArchiveTool icon="speech" disabled={busy} onClick={() => run<{ text: string;mode?:string }>('debate', { game, opening: true }, result => setGame(finishOpening(game, result.text)))}>重试新题开场</ArchiveTool>}
          </>}/>
        {error && !state.composing && <p role="status">{error}</p>}
        <div className={layout.actions} aria-label="庭审主要行动">
          {actions.map(action => <ArchiveAction key={action} label={action} hint={hints[action]} icon={icons[action]} tone={action === '异议' ? 'red' : 'blue'} data-action={action} disabled={!canAct} aria-pressed={state.composing && state.action === action} onClick={() => { skip(); playSound('court-button'); dispatch({ type: 'compose', action }); }}/>) }
          <ArchiveAction label="证物" hint="经大厅前往证物室" icon="folder" count={state.collectedIds.length} tone="charcoal" className={layout.evidenceAction} disabled={!canAct} onClick={() => { skip(); dispatch({ type: 'open-room',mode:'browse' }); }}/>
        </div>
      </div>
    </div>
    {state.composing && <ActionComposer state={state} dispatch={dispatch} exiting={submission.phase==='exiting'} error={submission.error} onSubmit={submission.submit} onExited={submission.exited} onClose={()=>{submission.cancel();dispatch({type:'close-compose'})}} />}
    {state.activeReversalId && state.reversals.some(event => event.id === state.activeReversalId) && !state.composing && <ReversalFeedback state={state} dispatch={dispatch} animated={false} onReturn={()=>go('hub')} />}
    {(closing || game?.phase === 'closing') && <CourtOverlay kind="closing" title="申请结案" subtitle={`案卷 ${state.activeCase.number} ／ ${state.activeCase.title}`} onClose={onCloseClosing} locked={game?.phase === 'closing'} footer={close=><>
      <p className={overlay.status} role="status" aria-live="polite">{busy ? '正在归档，请稍候…' : error || (game?.phase==='closing'?'本案已确认结案，正在等待生成判决书。':'')}</p>
      <div className={overlay.closingActions}>
        <ArchiveAction className={`${overlay.compactAction} ${overlay.primaryAction}`} aria-label={game?.phase === 'closing' ? (game.conceded ? '重新生成认输判决书' : '重新生成判决书') : '归档并查看判决书'} label={game?.phase === 'closing' ? (game.conceded ? '重新生成认输判决书' : '重新生成判决书') : '归档并查看判决书'} hint="" icon="folder" tone="blue" disabled={busy} onClick={() => finish(false)}/>
        {game?.phase !== 'closing' && <div className={overlay.secondaryActions}>
          <ArchiveAction className={overlay.compactAction} aria-label="继续庭审" label="继续庭审" hint="" icon="back" tone="charcoal" onClick={close}/>
          <ArchiveAction className={overlay.compactAction} aria-label="认输并结案" label="认输并结案" hint="" icon="gavel" tone="red" disabled={busy} onClick={() => finish(true)}/>
        </div>}
      </div>
    </>}>
      <label className={overlay.finalLabel} htmlFor="final-view">最后的想法（选填）</label>
      <textarea className={overlay.finalInput} id="final-view" rows={5} disabled={game?.phase === 'closing'} value={final} onChange={event => setFinal(event.target.value)} placeholder="写下此刻的看法或仍存的疑问，也可以留空。" />
      {state.pendingDeepening && <p className={overlay.guidance}>仍有待深化问题：{state.pendingDeepening.question}</p>}
      {state.draft.trim() && <p className={overlay.guidance}>未提交的草稿会保存在本地，判决书依据已记入的庭审记录。</p>}
    </CourtOverlay>}
  </section>;
}
