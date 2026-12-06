import {useLive} from './live-context';
import {editClaim} from '../../lib/game';
import { useState } from 'react';
import { type ViewProps } from './components';
import CourtOverlay from './CourtOverlay';
import { courtIdentity } from './court-identity';
import paper from './court-overlay.module.css';
import { ArchiveAction } from './archive-ui/ArchiveAction';
import type { ClaimEdit } from './state';
import styles from './ui-skeleton.module.css';

const claimLabels = { revise: '修正观点', withdraw: '撤回观点', defer: '暂时搁置' };

export default function EvidenceBook({ state, dispatch, onClose }: ViewProps & { onClose: () => void }) {
  const current = state.activeCase;
  const {game,setGame}=useLive();
  const [editing, setEditing] = useState<string | null>(null);
  const [kind, setKind] = useState<ClaimEdit['kind']>('revise');
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const identity = courtIdentity(game?.side ?? (state.side === 'con' ? '反方' : '正方'));
  return <CourtOverlay kind="record" title="庭审笔录" subtitle={`案卷 ${current.number} ／ ${current.title}`} onClose={onClose}>
    <section className={paper.summary} aria-label="案件摘要">
      <h3>{state.deepenedQuestion ?? current.question}</h3>
      <p className={paper.muted}>当前立场 · {state.deepenedQuestion ? state.deepeningStance : current.positions.find(item => item.id === state.side)?.label ?? '未选择'}</p>
      {current.personalSituation && <><h4>个人情况</h4><p>{current.personalSituation}</p></>}
      <h4>开庭前的想法</h4><p>{state.initialThought || '未填写。'}</p>
    </section>
    <section aria-label="庭审记录">
      {!game?.lines.length && <p className={paper.guidance}>尚无庭审发言。开庭后的陈述将按发言顺序记入此处。</p>}
      {game?.lines.map((line,i)=>{
        const previous=game.lines[i-1];
        const showTopic=(!previous || previous.topic!==line.topic) && (Boolean(previous) || line.topic!==(state.deepenedQuestion ?? current.question));
        const speaker=line.speaker==='user'?identity.player:line.speaker==='opponent'?identity.opponent:null;
        const target=line.evidence?.target ?? game.claims.find(claim=>claim.id===line.target);
        const evidence=line.evidence?.cards ?? line.cardIds?.map(id=>game.cards.find(card=>card.id===id) ?? {id,title:id});
        return <div key={i} data-record-line={i}>
          {(!previous || previous.round!==line.round || previous.topic!==line.topic) && <div className={paper.round}><h4>第 {line.round} 轮</h4>{showTopic && <p className={paper.muted}>{line.topic}</p>}</div>}
          <article className={paper.line} data-side={speaker?.side ?? (line.speaker==='judge'?'法官':undefined)}>
            <header><strong>{speaker?.name ?? (line.speaker==='judge'?'刘看山法官':line.speaker)}</strong><small>{speaker ? `${line.speaker==='user'?'我方':'对席'} · ${speaker.side}` : line.speaker==='judge'?'中立裁判':''}{line.action && ` ／ ${line.action}`}</small></header>
            <p>{line.text}</p>
            {(target || line.target || line.evidence || !!evidence?.length) && <div className={paper.annotation}>
              {(target || line.target) && <p>所回应观点 · {target?.text ?? line.target}</p>}
              {!!evidence?.length && <p>附证 · {evidence.map(card=>card.title).join('、')}</p>}
              {line.evidence && <p>举证说明 · {line.evidence.explanation}</p>}
            </div>}
          </article>
        </div>;
      })}
    </section>
    <section aria-label="个人观点"><h3>我的观点</h3>
      {!game?.claims.some(c=>c.owner==='user') && <p className={paper.muted}>尚无已记入的个人观点。</p>}
      {game?.claims.filter(c=>c.owner==='user').map(claim=>{
        const editable=state.screen==='court'&&!state.closed&&claim.topic===game.topic&&claim.status==='有效';
        return <article className={paper.claim} key={claim.id}><small>{claim.topic} · {claim.status}</small><p>{claim.text}</p>{claim.reason&&<p>{claim.reason}</p>}
          {claim.previousId && <p className={paper.muted}>前版观点 · {game.claims.find(c=>c.id===claim.previousId)?.text ?? claim.previousId}</p>}
          {editable && editing !== claim.id && <ArchiveAction className={`${paper.compactAction} ${paper.recordAction}`} label="管理此观点" hint="" icon="book" tone="charcoal" onClick={() => { setEditing(claim.id); setText(claim.text); setReason(''); setKind('revise'); }}/>}
          {editing === claim.id && <form className={styles.claimEdit} onSubmit={event => {
            event.preventDefault();
            const action={revise:'修正',withdraw:'撤回',defer:'搁置'}[kind];
            setGame(g=>g?editClaim(g,{action,target:claim.id,replacement:text,text:reason,cardIds:[]}):g);
            setEditing(null);
          }}>
            <fieldset className={styles.queryFields}><legend>如何处理这条观点？</legend>
              {(['revise', 'withdraw', 'defer'] as const).map(option => <label className={styles.claimOption} key={option}><input type="radio" checked={kind === option} name="claim-kind" onChange={() => setKind(option)} />{claimLabels[option]}</label>)}
            </fieldset>
            {kind === 'revise' && <><label className={styles.fieldLabel} htmlFor="claim-text">新观点</label><textarea id="claim-text" rows={2} value={text} onChange={event => setText(event.target.value)} /></>}
            <label className={styles.fieldLabel} htmlFor="claim-reason">理由<small>选填</small></label><textarea id="claim-reason" rows={2} value={reason} onChange={event => setReason(event.target.value)} />
            <div className={paper.claimActions}><ArchiveAction className={`${paper.compactAction} ${paper.recordAction}`} label="取消" hint="" icon="back" tone="charcoal" onClick={() => setEditing(null)}/><ArchiveAction className={`${paper.compactAction} ${paper.recordAction}`} type="submit" label="保存观点记录" hint="" icon="book" disabled={kind === 'revise' && (!text.trim() || text.trim()===claim.text)}/></div>
          </form>}
        </article>;
      })}
    </section>
    <p className={paper.guidance}>证物原文与搜索历史收录于大厅的证物管理室。</p>
  </CourtOverlay>;
}
