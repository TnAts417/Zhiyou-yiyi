import { debateRequest } from '../../lib/debate-context';
import { useState } from 'react';
import { AssetSlot, GameDialog, PreviewTag, type ViewProps } from './components';
import { evidenceAssets } from './assets';
import { getSearchGuide, places } from './fixtures';
import {useLive} from './live-context';
import {useCourtRequest} from './live-court-request';
import {activeTargets,opponentTargets,applyMove,emptyMove} from '../../lib/game';
import type {Reply} from '../../types';
import styles from './ui-skeleton.module.css';

type Props = ViewProps & { evidenceOpen?: boolean; onReversal:(id:string)=>void };

export default function ActionComposer({ state, dispatch, evidenceOpen = false,onReversal }: Props) {
  const {game,setGame,draft,setDraft,conflict,resumeLatest}=useLive();
  const {run,busy,error}=useCourtRequest();
  const opponents=game?opponentTargets(game):[];
  const targets=game&&state.action==='回应'?[...opponents,...activeTargets(game).filter(c=>c.owner==='user')]:opponents;
  const target=targets.find(c=>c.id===draft.target)??(!draft.target?targets[0]:undefined);
  function submit(){
    if(!game||conflict||!draft.text.trim()||(draft.target&&!target))return;
    const move={...draft,action:state.action,target:target?.id??'',text:draft.text.trim()};
    void run<Reply>('debate',debateRequest({game,...move}),reply=>{
      setGame(applyMove(game,move,reply));setDraft(emptyMove);
      dispatch({type:'close-compose'});dispatch({type:'court-speaker',speaker:'opponent'});
      if(reply.reversal)onReversal(String(game.lines.length));
    },JSON.stringify([game.lines.length,move]))
  }
  const [showEvidence, setShowEvidence] = useState(evidenceOpen);
  const [reading, setReading] = useState<string | null>(state.selectedEvidenceId);
  const evidence = state.evidenceCards.find(item => item.id === state.selectedEvidenceId);
  const collected = state.evidenceCards.filter(item => state.collectedIds.includes(item.id));
  const preview = collected.find(item => item.id === reading) ?? collected[0];
  const guide = getSearchGuide(state,{target:target?.text});
  const pause = () => dispatch({ type: 'navigate', screen: 'hub' });
  const investigate = () => dispatch({ type: 'pause-to-investigate', goal: guide.goal, keywords: guide.keywords.join(' '), place: guide.place });
  return <GameDialog title={`${state.action}陈述`} subtitle="我的行动" onClose={() => dispatch({ type: 'close-compose' })}>
    <p className={styles.composerTarget}><small>当前目标论点</small><select disabled={busy} style={{maxWidth:'100%'}} aria-label="目标论点" value={target?.id??''} onChange={e=>setDraft({...draft,target:e.target.value})}>{!target&&targets.length>0&&<option value="" disabled>请重新选择目标论点</option>}{targets.map(c=><option key={c.id} value={c.id}>{c.owner==='user'?'我方':'对方'} · {c.text}</option>)}</select></p>
    <form onSubmit={event => { event.preventDefault(); submit(); }}>
      <label className={styles.fieldLabel} htmlFor="ui-draft">{state.action === '追问' ? '你想进一步厘清什么？' : state.action === '异议' ? '哪一步推理需要重新检查？' : '写下你的理由'}</label>
      <textarea id="ui-draft" disabled={busy} rows={3} value={state.draft} onChange={event => dispatch({ type: 'draft', value: event.target.value })} placeholder="可以只写理由，也可以说明所附材料与论点的关系。" />
      <section className={styles.attachmentTray} aria-label="行动内的可选证据">
        <div className={styles.attachmentHeading}><strong>补充证据 <small>选填</small></strong><span>{evidence ? '待随本次行动提交' : '单次可附一件证物'}</span></div>
        {evidence && <div className={styles.attachedCard}><div><small>收录材料</small><strong>{evidence.title}</strong></div><button type="button" disabled={busy} className={styles.textButton} onClick={() => dispatch({ type: 'select-evidence', id: null })}>移除附件</button></div>}
        <div className={styles.attachmentActions}><button type="button" className={styles.secondary} aria-expanded={showEvidence} onClick={() => setShowEvidence(value => !value)}>{showEvidence ? '合上选证' : `选择已收录证物 · ${collected.length}`}</button></div>
        {showEvidence && <div className={styles.quickEvidence}>
          {preview ? <>
            <div className={styles.quickEvidenceList}>{collected.map(card => <button type="button" key={card.id} aria-pressed={preview.id === card.id} onClick={() => setReading(card.id)}><AssetSlot name={evidenceAssets[card.id] ?? 'evidenceTime'} /><span>{card.title}</span></button>)}</div>
            <div className={styles.quickEvidenceDetail}><PreviewTag>收录材料</PreviewTag><p>{preview.summary}</p><p>{preview.limit}</p><button className={styles.secondary} type="button" disabled={busy||evidence?.id === preview.id} onClick={() => { dispatch({ type: 'select-evidence', id: preview.id }); setShowEvidence(false); }}>{evidence?.id === preview.id ? '已选作附件' : '选作本次附件'}</button></div>
          </> : <p className={styles.microcopy}>当前没有收录证物。可返回大厅开始调查，或直接提交陈述。</p>}
        </div>}
        <details className={styles.searchGuide}><summary>查看待证问题与调查方向</summary>
          <p>{guide.goal}</p><p>{guide.prompt}</p>
          <div className={styles.keywordChips}>{guide.keywords.map(word => <span key={word}>{word}</span>)}</div>
          <small>建议地点 · {places.find(item => item.id === guide.place)?.title}</small>
          <button type="button" className={styles.textButton} onClick={investigate}>保存草稿，返回大厅查证 →</button>
        </details>
      </section>
      <div className={styles.composerBottom}>
        <button type="button" className={styles.textButton} onClick={pause}>保存并返回大厅</button>
        <button className={styles.primary} type="submit" disabled={busy||conflict||!state.draft.trim()||(!!draft.target&&!target)||((state.action!=='回应'||!!evidence)&&!target)}>{busy?'等待回应…':'提交'+state.action}{evidence ? '（附证）' : ''} →</button>
      </div>
      {conflict && <p role="status">另一标签页已更新本案。 <button type="button" className={styles.textButton} onClick={resumeLatest}>回到最新进度</button></p>}
      <p role="status">{error && `${error} 草稿和选证已保留，可以重新提交。`}</p><p className={styles.microcopy}>{busy?'正在等待裁定和对手发言。':'提交后将写入本场笔录。'}{evidence && ' 可以在同一份陈述中说明材料的适用范围。'}</p>
    </form>
  </GameDialog>;
}
