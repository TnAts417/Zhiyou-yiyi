import type {Proposal,Verdict} from '../../types'
import {GameButton} from './GameButton'
import styles from './ui.module.css'
export function ReversalPreviewBlock({oldTopic,proposal,onDecide}:{oldTopic:string;proposal:Proposal;onDecide?:(decision:string)=>void}) {
  return <section className={styles.documentBlock}><small>认知逆转候选 · 尚未接受</small><h3>重新审视问题</h3><p>原辩题：{oldTopic}</p><blockquote>{proposal.quote||'尚未提供引用依据'}</blockquote><p>{proposal.discovery}</p><h4>建议辩题：{proposal.question}</h4>{onDecide&&<div className={styles.actions}>{['接受逆转','保留原辩题','暂时搁置'].map(decision=><GameButton key={decision} onClick={()=>onDecide(decision)}>{decision}</GameButton>)}</div>}</section>
}
export function VerdictDocument({verdict,title='认知判决书'}:{verdict:Verdict;title?:string}) {
  return <article className={styles.document} tabIndex={0} aria-label={title}><small>知有异议 · 探索归档 · {verdict.mode}</small><h2>{title}</h2><p>{verdict.summary||'本场尚无总结。'}</p>{Object.entries({'双方共识':verdict.commonGround,'仍有分歧':verdict.disagreements,'条件化结论':verdict.conditionalConclusions,'待调查问题':verdict.openQuestions}).map(([label,items])=><section key={label}><h3>{label}</h3>{items.length?items.map((text,index)=><p key={index}>{text}</p>):<p>本场未记录。</p>}</section>)}</article>
}
