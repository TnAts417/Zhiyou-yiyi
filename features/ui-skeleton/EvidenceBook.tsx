import { useState } from 'react';
import { GameDialog, type ViewProps } from './components';
import type { ClaimEdit, PreviewMessage } from './state';
import styles from './ui-skeleton.module.css';

const claimLabels = { revise: '修正观点', withdraw: '撤回观点', defer: '暂时搁置' };

export default function EvidenceBook({ state, dispatch, onClose }: ViewProps & { onClose: () => void }) {
  const current = state.activeCase;
  const [editing, setEditing] = useState<PreviewMessage | null>(null);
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
      {state.messages.length ? state.messages.map(message => {
        const edits = state.claimEdits.filter(edit => edit.messageId === message.id);
        const last = edits.at(-1);
        const editable = state.screen === 'court' && !state.closed && message.source === 'free-input' && message.action !== '追问' && last?.kind !== 'withdraw';
        return <article key={message.id}>
          <small>{message.action} · {message.deepened ? '深化后' : '原辩题'}{message.evidenceId && ' · 附证'} · {message.source === 'scripted-demo' ? '预写示例' : '自由输入'}</small>
          <p>{message.text}</p>
          {edits.map((edit, index) => <div className={styles.claimEdit} key={index}><strong>{claimLabels[edit.kind]}</strong><p>原观点 · {edit.before}</p>{edit.after && <p>新观点 · {edit.after}</p>}<small>理由 · {edit.reason || '未填写'}</small></div>)}
          {editable && editing?.id !== message.id && <button className={styles.secondary} onClick={() => { setEditing(message); setText(last?.after || message.text); setReason(''); setKind('revise'); }}>管理此观点</button>}
          {editing?.id === message.id && <form className={styles.claimEdit} onSubmit={event => {
            event.preventDefault();
            dispatch({ type: 'edit-claim', messageId: message.id, kind, text, reason });
            setEditing(null);
          }}>
            <fieldset className={styles.queryFields}><legend>如何处理这条观点？</legend>
              {(['revise', 'withdraw', 'defer'] as const).map(option => <label className={styles.claimOption} key={option}><input type="radio" checked={kind === option} name="claim-kind" onChange={() => setKind(option)} />{claimLabels[option]}</label>)}
            </fieldset>
            {kind === 'revise' && <><label className={styles.fieldLabel} htmlFor="claim-text">新观点</label><textarea id="claim-text" rows={2} value={text} onChange={event => setText(event.target.value)} /></>}
            <label className={styles.fieldLabel} htmlFor="claim-reason">理由<small>选填</small></label><textarea id="claim-reason" rows={2} value={reason} onChange={event => setReason(event.target.value)} />
            <div className={styles.composerBottom}><button className={styles.textButton} type="button" onClick={() => setEditing(null)}>取消</button><button className={styles.primary} type="submit" disabled={kind === 'revise' && (!text.trim() || (text.trim() === (last?.after || message.text) && last?.kind !== 'defer')) || kind === 'defer' && last?.kind === 'defer'}>保存观点记录</button></div>
          </form>}
        </article>;
      }) : <p>尚无玩家陈述。</p>}
      <p className={styles.microcopy}>证物与搜索历史可从大厅进入证物管理室查看。</p>
    </div>
  </GameDialog>;
}
