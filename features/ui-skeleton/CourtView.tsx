import { useState } from 'react';
import { AssetSlot, Dialogue, GameDialog, PreviewTag, Scene, type ViewProps } from './components';
import ActionComposer from './ActionComposer';
import {useLive} from './live-context';
import {useCourtRequest} from './live-court-request';
import {advance,closeCase,finishOpening} from '../../lib/game';
import type {Verdict} from '../../types';
import ReversalFeedback from './ReversalFeedback';
import { courtCast, skeletonAssets } from './assets';
import type { CourtAction } from './state';
import styles from './ui-skeleton.module.css';

const actions: CourtAction[] = ['回应', '追问', '异议'];
const portraits={neutral:'prosecutionNeutral',thoughtful:'prosecutionThoughtful',confident:'prosecutionConfident',surprised:'prosecutionSurprised'} as const;
const hints = { 回应: '陈述理由', 追问: '核对前提与依据', 异议: '质疑推理' };

export default function CourtView({ state, dispatch }: ViewProps) {
  const {game,setGame,final,setFinal,go}=useLive();
  const {busy,error,run}=useCourtRequest();
  const eventId=state.activeReversalId;
  function finish(conceding:boolean){
    if(!game||busy)return;
    const frozen=game.phase==='closing'?game:closeCase(game,final,conceding);setGame(frozen);
    void run<Verdict>('verdict',{game:frozen,finalView:frozen.finalView},verdict=>{setGame({...frozen,phase:'verdict',verdict});go('verdict')});
  }
  const [closing, setClosing] = useState(false);
  const [cue, setCue] = useState<'异议' | '追问' | null>(null);
  const lastMessage = state.messages.at(-1);
  const lastLine=lastMessage && game?.lines[Number(lastMessage.id)];
  const hasCurrentMessage=!!lastLine && lastLine.topic===game?.topic && lastLine.round===game?.round;
  const showOpponent = state.courtSpeaker !== 'player' || !hasCurrentMessage;
  const current = state.activeCase;
  const position = current.positions.find(item => item.id === state.side);
  const opposite = current.positions.find(item => item.id !== state.side);
  const reversal = hasCurrentMessage && state.reversals.find(event=>event.messageId===lastMessage?.id);
  const breakthrough = Boolean(reversal);
  const emotion=game?.emotion;
  const portrait=hasCurrentMessage && emotion && Object.hasOwn(portraits,emotion)?portraits[emotion as keyof typeof portraits]:courtCast.opponent.neutral;
  const ruling=game?.lines.findLast(l=>l.speaker==='judge' && l.topic===game.topic && l.round===game.round);
  const dialogue = !showOpponent && lastMessage ? lastMessage.text : state.reply ?? (reversal ? reversal.concession : state.target.text);
  const usedCard = hasCurrentMessage && state.evidenceCards.find(card => card.id === lastMessage?.evidenceId);
  const speaker = showOpponent ? `${courtCast.opponent.name} · 对席` : `${courtCast.player.name} · 我方`;
  const dialogueId=[showOpponent?'opponent':'player',game?.lines.findLastIndex(l=>l.speaker===(showOpponent?'opponent':'user'))].join('-');
  const [readId,setReadId]=useState('');
  const source=showOpponent?(hasCurrentMessage?'对手回应':'开庭陈述'):'我的陈述 · 已记入笔录';
  const pause = () => dispatch({ type: 'navigate', screen: 'hub' });

  return <section className={styles.courtScreen} aria-label="庭审">
    <div className={styles.courtVisual}>
      <Scene name="courtroom">
        <AssetSlot name={courtCast.player.neutral} className={styles.playerSprite} />
        <AssetSlot name={courtCast.judge.neutral} className={styles.judgeSprite} />
        <AssetSlot name={breakthrough ? courtCast.opponent.concession : portrait} className={styles.opponentSprite} />
        {skeletonAssets.courtroomForeground.src && <AssetSlot name="courtroomForeground" className={styles.courtForeground} />}
      </Scene>
      <div className={styles.courtSceneInfo}><span className={styles.locationBadge}>庭审 · 第 {state.round} 轮</span><span className={styles.positionBadge}>我方 · {state.deepenedQuestion ? game?.side : position?.name}</span></div>
      <div className={styles.issueBanner}>
        <small>{state.deepenedQuestion ? '当前辩题 · 已深化' : '当前辩题'}</small>
        <h1>{state.deepenedQuestion ?? current.question}</h1>
        <p className={styles.currentClaim}><strong>当前论点</strong>{state.target.text}</p>
      </div>
      <div className={styles.courtSeats} aria-label="庭审席位"><span>我方 · {position?.name}</span><span>{courtCast.judge.name}</span><span>对席 · {opposite?.name}</span></div>
    </div>
    <div className={styles.courtBottom}>
      <div className={styles.courtUtility}>
        <button onClick={pause}>Ⅱ 暂停庭审 · 返回大厅</button>
        <span>{state.draft.trim() ? `「${state.action}」草稿已保留` : `已记入 ${state.messages.length} 次陈述`}</span>
        <button onClick={() => setClosing(true)}>申请结案 ↗</button>
      </div>
      <Dialogue key={dialogueId} speaker={speaker} text={dialogue} complete={readId===dialogueId} onRead={()=>setReadId(dialogueId)} tag={source} />
      {usedCard && <div className={styles.courtEvidence}><AssetSlot name="presentEffect" /><span>随行动出示 · {usedCard.title} <PreviewTag>收录材料</PreviewTag></span></div>}
       {ruling && <details><summary>查看裁定 · {ruling.assessment?.support}</summary>{ruling.text}</details>}

      <div className={styles.actionBar} aria-label="庭审主要行动">{actions.map(action => <button key={action} data-action={action} disabled={busy||!!game?.opening} onClick={() => {
        setCue(action === '回应' ? null : action);
        dispatch({ type: 'compose', action });
      }}><strong>{action}</strong><span>{hints[action]}</span><b aria-hidden="true">↗</b></button>)}</div>
      <div className={styles.courtSubline}>
        <button onClick={() => dispatch({ type: 'court-speaker', speaker: showOpponent ? 'player' : 'opponent' })} disabled={!hasCurrentMessage}>{showOpponent ? '回看我的陈述' : '回看对手发言'}</button>
        {state.pendingDeepening && <button className={styles.pendingDeepening} onClick={() => dispatch({ type: 'navigate', screen: 'deepening' })}>◇ 有一个问题待深化</button>}

        {game?.phase==='court' && game.topic===game.case.question && !!game.case.issues[game.issueIndex+1] && <button onClick={()=>setGame(advance(game))}>进入下一争议</button>}
        {game?.opening && <button disabled={busy} onClick={()=>run<{text:string}>('debate',{game,opening:true},r=>setGame(finishOpening(game,r.text)))}>重试新题开场</button>}
        <p role="status">{error}</p>

      </div>
    </div>
    {state.composing && <ActionComposer state={state} dispatch={dispatch} cue={cue} onDismissCue={()=>setCue(null)} onReversal={id=>dispatch({type:'show-reversal',id})}/>}
    {eventId && state.reversals.some(e=>e.id===eventId) && <ReversalFeedback state={state} dispatch={dispatch}/>}
    {(closing || game?.phase==='closing') && <GameDialog title="结束本场探索" subtitle="认知判决书" onClose={() => setClosing(false)}>
      <label className={styles.fieldLabel} htmlFor="final-view">你现在怎么看？<small>选填</small></label>
      <textarea id="final-view" rows={3} disabled={game?.phase==='closing'} value={final} onChange={event => setFinal(event.target.value)} placeholder="写下现在的看法，或保留判断。" />
      {state.draft.trim() && <p className={styles.microcopy}>未提交的草稿会保存在本地，判决书依据已记入的庭审记录。</p>}
      <div className={styles.composerBottom}>{game?.phase!=='closing'&&<button className={styles.secondary} onClick={() => setClosing(false)}>继续庭审</button>}<button className={styles.primary} disabled={busy} onClick={()=>finish(false)}>{game?.phase==='closing'?(game.conceded?'重新生成认输判决书':'重新生成判决书'):'归档并查看判决书 →'}</button>{game?.phase!=='closing'&&<button className={styles.secondary} disabled={busy} onClick={()=>finish(true)}>认输并结案</button>}<p role="status">{busy?'正在归档…':error}</p></div>
    </GameDialog>}
  </section>;
}
