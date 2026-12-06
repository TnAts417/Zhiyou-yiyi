import { useState } from 'react';
import {CardSources} from './EvidenceSource';
import { AssetSlot, PreviewTag, Scene, type ViewProps } from './components';
import { achievementPreviews } from './fixtures';
import {useLive} from './live-context';
import {useCourtRequest} from './live-court-request';
import {decide,finishOpening,targetText} from '../../lib/game';
import type {Side} from '../../lib/case';
import styles from './ui-skeleton.module.css';

const decisions = { accept: '接受深化问题', keep: '保留原辩题', defer: '暂时搁置' };
export function DeepeningView({ state, dispatch }: ViewProps) {
  const {game,setGame,go}=useLive();
  const [side,setSide]=useState<Side>(game?.side??'正方');
  const {run,busy,error}=useCourtRequest();
  function choose(label:string){
    if(!game?.pending||busy)return;
    const next=decide(game,game.pending,label,side);setGame(next);
    if(next.opening){void run<{text:string;mode?:string}>('debate',{game:next,opening:true},r=>{setGame(finishOpening(next,r.text,r.mode));go('court')})}
    else go('court')
  }
  const casePreview = state.activeCase;
  const proposal = state.pendingDeepening;
  return <div className={styles.reframeScreen}><Scene name="courtroom" />
    <div className={styles.reframeTitle}><small>A DEEPER QUESTION / 深化问题</small><h1>重新<span>提问</span></h1></div>
    <section className={styles.reframeCard} aria-label="深化问题选择">
      {proposal ? <><PreviewTag>本场交锋中的建议 · 等待你的决定</PreviewTag><p className={styles.oldQuestion}>原辩题 · {game?.topic??casePreview.question}</p><span className={styles.reframeArrow} aria-hidden="true">↓</span><h2>{proposal.question}</h2><p>{proposal.reason}</p><div className={styles.deepeningBasis}><small>这次建议的依据{proposal.cardId?' · 已提交证物':''}</small><p>{proposal.basis}</p><blockquote>{proposal.sourceText??state.messages.find(item => item.id === proposal.messageId)?.text}</blockquote></div>
        <fieldset className={styles.reframeOptions}><legend>如果接受，你想从哪里继续？</legend>{(['正方','反方'] as const).map(item => <label key={item}><input type="radio" name="ui-deepening-side" checked={side === item} onChange={() => setSide(item)} />{item}</label>)}</fieldset>
        {state.draft.trim() && <p className={styles.draftNotice}>原题还有未提交草稿。先回庭上处理，再决定是否接受新问题。</p>}
        <button className={styles.primary} disabled={Boolean(state.draft.trim())} onClick={() => choose('接受深化问题')}>接受深化问题，继续探索 →</button><div className={styles.reframeOther}><button className={styles.textButton} onClick={() => choose('保留原辩题')}>保留原辩题</button><button className={styles.textButton} onClick={() => choose('暂时搁置')}>暂时搁置这个新问题</button></div><button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'court' })}>先回到庭上 →</button>
      </> : <div className={styles.deepeningEmpty}><PreviewTag>当前没有待决定的建议</PreviewTag><h2>{state.deepenedQuestion ? '我们已经在新问题中探索。' : '先让讨论继续发生。'}</h2><p>{state.deepenedQuestion ?? '逆转不等于改题。只有出现值得重新界定的问题，才会来到这里。'}</p><p className={styles.microcopy}>{busy?'正在准备新题开场…':error}</p><button className={styles.primary} onClick={() => dispatch({ type: 'navigate', screen: 'court' })}>回到庭审 →</button></div>}
      <button className={styles.textButton} onClick={() => dispatch({ type: "navigate", screen: "hub" })}>← 返回大厅</button>
    </section>
  </div>;
}

const claimStatus = { revise: '观点修正', withdraw: '观点撤回', defer: '观点暂时搁置' };

export function VerdictView({ state, dispatch }: ViewProps) {
  const {game}=useLive();
  const current = state.activeCase;
  const [page, setPage] = useState(0);
  const usedEvidence = state.evidenceCards.filter(card => state.messages.some(message => message.evidenceId === card.id));
  const chosen = current.positions.find(item => item.id === (game?.firstSide==='反方'?'con':'pro'));
  const scriptedCount = state.messages.filter(item => item.source === 'scripted-demo').length;
  const heldQuestions = state.deepeningRecords.filter(record => record.decision === 'defer');
  const archivedReplies = state.messages.flatMap(message => message.opponentReply ? [message.opponentReply] : []);
  if (state.reply && !archivedReplies.includes(state.reply)) archivedReplies.push(state.reply);
  const returnToHub = () => dispatch({ type: 'navigate', screen: 'hub' });
  return <section className={styles.verdictScreen}>
    <Scene name="evidenceRoom" />
    <article className={styles.verdictPaper}>
      <AssetSlot name="verdictPaper" className={styles.verdictArtwork} />
      <header className={styles.verdictHeader}><small>思辨法庭 · 案卷 {current.number} · 本地记录</small><h1>认知判决书</h1><small>{game?.verdict?.mode??'来源未记录'}</small><span>{current.title}</span><img className={styles.documentMark} src="/assets/achievements/探索归档.webp" alt="探索归档" /></header>
      <nav className={styles.reportTabs} aria-label="判决书章节">{['议题与立场', '本场发现', '探索记录'].map((title, i) => <button key={title} aria-current={page === i ? 'page' : undefined} onClick={() => setPage(i)}>{title}</button>)}</nav>
      <div className={styles.reportContent} key={page}>
        {page === 0 && <>
          <h2>{game?.conceded?'主动认输结案':'从哪里出发'}</h2><p>{game?.verdict?.summary}</p>
          <dl className={styles.reportFacts}>
            <dt>原始辩题</dt><dd>{current.question}</dd>
            <dt>当前辩题</dt><dd>{state.deepenedQuestion ?? current.question}</dd>
            <dt>开庭立场</dt><dd>{chosen?.label ?? '未选择'}</dd>
            {state.deepenedQuestion && <><dt>深化后的立场</dt><dd>{game?.side}</dd></>}
            {current.personalSituation && <><dt>玩家自述</dt><dd>{current.personalSituation}</dd></>}
            <dt>初始看法</dt><dd>{state.initialThought.trim() || '未填写'}</dd>
            <dt>最终看法</dt><dd>{game?.finalView?.trim() || '未填写'}</dd>
          </dl>
          <h2>代表性理由</h2>
          <div className={styles.reportTwoColumns}>{current.positions.map(position => <section key={position.id}><h3>{position.name} · {position.label}</h3><p>{position.summary}</p></section>)}</div>
        </>}
        {page === 1 && <>
          <div className={styles.reportTwoColumns}>
            <section><h2>关键争议与理由</h2><p>{game?.lines.find(l=>l.speaker==='opponent')?.text}</p><PreviewTag>开庭发言</PreviewTag>
              {state.messages.length > 0 && <ul>{[...new Set(state.messages.map(message => message.target.text))].map(text => <li key={text}>{text}</li>)}</ul>}
            </section>
            <section><h2>共识与仍有分歧</h2><p>{game?.verdict?.commonGround.join(' · ')||'尚无共同确认的共识。'}</p><p>{game?.verdict?.disagreements.join(' · ')}</p><p>{game?.verdict?.conditionalConclusions.join(' · ')}</p>
              {state.reversals.map(event => <p key={event.id}>对手让步 · {event.concession}</p>)}
            </section>
            <section><h2>对手回应</h2>{archivedReplies.length ? archivedReplies.map((reply, index) => <p key={index}><PreviewTag>对席发言</PreviewTag> {reply}</p>) : <p>尚无后续对手回应。</p>}</section>
            <section><h2>值得继续调查的问题</h2>
              {game?.verdict?.openQuestions.map(q=><p key={q}>{q}</p>)}{state.pendingQuestion && <p>{state.pendingQuestion}</p>}
              {heldQuestions.map(record => <p key={record.id}>已搁置 · {record.question}</p>)}
              {state.pendingDeepening && <p>待决定 · {state.pendingDeepening.question}</p>}
              {!state.pendingQuestion && !heldQuestions.length && !state.pendingDeepening && <p>没有另记待证问题。当前论点仍可作为后续追问的起点。</p>}
            </section>
          </div>
          <h2>对方观点变化</h2>{game?.claims.filter(c=>c.owner==='opponent'&&c.status!=='有效').map(c=><article key={c.id}><strong>{c.status}</strong><p>{c.text}</p><p>{c.reason}</p></article>)}<h2>玩家观点变化</h2>
          {state.claimEdits.length ? state.claimEdits.map((edit, index) => <article key={index} className={styles.reportEntry}><strong>{claimStatus[edit.kind]}</strong><p>原观点 · {edit.before}</p>{edit.after && <p>新观点 · {edit.after}</p>}<p>理由 · {edit.reason || '未填写'}</p></article>) : <p>没有主动修正、撤回或搁置的记录。</p>}
        </>}
        {page === 2 && <>
          <p className={styles.reportNote}>{state.messages.length - scriptedCount} 次自由陈述 · {usedEvidence.length} 件曾正式附证</p>
          <h2>随行动出示的证物</h2>
          {game?.lines.map((line,i)=>{
            if(!line.cardIds?.length)return null;
            const cards=line.evidence?.cards??game.cards.filter(card=>line.cardIds?.includes(card.id));
            const original=line.evidence?.target.text??(line.target?targetText(game,line.target):'原记录未注明');
            const unverified=game.verdict?.unverifiedEvidence?.includes(i);
            return <article key={i} className={styles.reportEntry}><small>{line.topic} · 第 {line.round} 轮 · {line.action}</small>
              <p>当时的论点 · {original}</p><p>举证说明 · {line.evidence?.explanation??line.text}</p>
              {cards.map(card=><section key={card.id}><h3>{card.title}</h3>
                {unverified?<small>历史来源未核验</small>:<CardSources card={card} label="查看原文"/>}
                {!unverified&&<p>{card.investigation?card.summary:card.excerpt??card.summary}</p>}</section>)}</article>
          })}{!game?.lines.some(line=>line.cardIds?.length)&&<p>本场未随行动提交证物。</p>}
          <h2>陈述与所附材料</h2>
          {state.messages.length ? state.messages.map(message => <article key={message.id} className={styles.reportEntry}><small>{message.action} · {message.deepened ? '深化后' : '原辩题'} · {message.source === 'scripted-demo' ? '预写示例' : '自由输入'}{message.evidenceId && ' · 附证'}</small><p>{message.text}</p><small>目标 · {message.target.text}</small></article>) : <p>尚未留下陈述。</p>}
          <h2>逆转突破</h2>
          {state.reversals.length ? state.reversals.map(event => <article key={event.id} className={styles.reportEntry}><PreviewTag>本场突破</PreviewTag><p>被击破的论点 · {event.target.text}</p><p>突破依据 · {event.reason}</p><p>对手让步 · {event.concession}</p></article>) : <p>本场没有逆转记录。</p>}
          <h2>深化问题</h2>
          {state.deepeningRecords.map((record,i) => <article key={record.id} className={styles.reportEntry}><strong>{decisions[record.decision]}</strong><p>原题 · {game?.history[i]?.from??current.question}</p><p>新问题 · {record.question}</p><p>依据 · {record.basis}</p></article>)}
          {state.pendingDeepening && <p>尚待决定 · {state.pendingDeepening.question}</p>}
          {!state.deepeningRecords.length && !state.pendingDeepening && <p>本场没有深化问题建议。</p>}
          <h2>探索成就</h2><div className={styles.achievementGrid}>{achievementPreviews.map(([title, description]) => {
            const earned = game?.events.find(event => event.name === title);
            return <div key={title} data-earned={Boolean(earned)}>
              <img src={`/assets/achievements/${title}.webp`} alt="" width="88" height="88" />
              <strong>{title}</strong><small>{description}</small><em>{earned?.reason ?? '本场未达成'}</em>
            </div>;
          })}</div>
        </>}
      </div>
      <footer className={styles.reportFooter}>
        <button className={styles.textButton} onClick={returnToHub}>← 返回大厅</button>
        <span>{page + 1} / 3</span>
        <button className={styles.primary} onClick={() => page < 2 ? setPage(page + 1) : returnToHub()}>{page < 2 ? '翻到下一页 →' : '合上判决书'}</button>
      </footer>
    </article>
  </section>;
}
