import {useLive} from './live-context';
import {editClaim} from '../../lib/game';
import { useState } from 'react';
import { GameDialog, type ViewProps } from './components';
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
  return <GameDialog title="庭审笔录" subtitle="本场探索 / 观点档案" onClose={onClose} wide>
    <div className={styles.recordSheet}>
      <small>案卷 {current.number} · {current.title}</small><h3>{state.deepenedQuestion ?? current.question}</h3>
      <p>当前立场 · {state.deepenedQuestion ? state.deepeningStance : current.positions.find(item => item.id === state.side)?.label ?? '未选择'}</p>
      {current.personalSituation && <div className={styles.personalNote}><small>个人情况 · 玩家自述</small><p>{current.personalSituation}</p></div>}
      <p>开庭前的想法 · {state.initialThought || '未填写'}</p>
      <h4>庭审笔录</h4>
      {game?.lines.map((line,i)=><article key={i}><small>{line.mode??'来源未记录'} · 第 {line.round} 轮 · {line.speaker==='user'?'我方':line.speaker==='opponent'?'对手':line.speaker==='judge'?'裁判':line.speaker}</small><p>{line.text}</p>{line.evidence&&<p>举证说明 · {line.evidence.explanation}</p>}</article>)}
      <h4>我的观点</h4>
      {game?.claims.filter(c=>c.owner==='user').map(claim=>{
        const editable=state.screen==='court'&&!state.closed&&claim.topic===game.topic&&claim.status==='有效';
        return <article key={claim.id}><small>{claim.topic} · {claim.status}</small><p>{claim.text}</p>{claim.reason&&<p>{claim.reason}</p>}
          {editable && editing !== claim.id && <button className={styles.secondary} onClick={() => { setEditing(claim.id); setText(claim.text); setReason(''); setKind('revise'); }}>管理此观点</button>}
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
            <div className={styles.composerBottom}><button className={styles.textButton} type="button" onClick={() => setEditing(null)}>取消</button><button className={styles.primary} type="submit" disabled={kind === 'revise' && (!text.trim() || text.trim()===claim.text)}>保存观点记录</button></div>
          </form>}
        </article>;
      })}
      <p className={styles.microcopy}>证物与搜索历史可从大厅进入证物管理室查看。</p>
    </div>
  </GameDialog>;
}
