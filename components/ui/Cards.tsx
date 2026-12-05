import type {ReactNode} from 'react'
import {assetIndex} from '../../lib/assets'
import {GameButton} from './GameButton'
import {StatusTag} from './StatusTag'
import styles from './ui.module.css'
type CardProps={title:string;description:string;assetId?:string;selected?:boolean;onSelect?:()=>void;children?:ReactNode}
function SelectionCard({title,description,assetId,selected,onSelect,children,kind}:{kind:string}&CardProps) {
  const asset=assetId?assetIndex[assetId]:null
  return <article className={styles.selectionCard} data-selected={selected}>
    {asset&&<div className={styles.thumbnail} style={{backgroundImage:`url("${asset.src}")`}} role="img" aria-label={asset.label}/>}
    <div className={styles.cardContent}><small>{kind}</small><h3>{title}</h3><p>{description||'暂无说明'}</p>{children}{onSelect&&<GameButton selected={selected} onClick={onSelect}>{selected?'已选择':'选择'}</GameButton>}</div>
  </article>
}
export function CaseCard(props:CardProps) {return <SelectionCard {...props} kind="案件档案"/>}
export function StanceCard(props:CardProps) {return <SelectionCard {...props} kind="探索立场（与角色身份独立）"/>}
export function LocationCard(props:CardProps) {return <SelectionCard {...props} kind="调查地点"/>}

export interface EvidenceView {
  id:string;title:string;summary:string;type:string;source:string;relevance:string
  url?:string;author?:string;date?:string;readScope?:string;collected?:boolean
}
export function safeSourceUrl(value?:string) {try {const url=new URL(value??'');return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}}
export function EvidenceCard({evidence,onSelect,selected=false}:{evidence:EvidenceView;onSelect?:()=>void;selected?:boolean}) {
  const url=safeSourceUrl(evidence.url),demo=evidence.source==='demo'
  return <article className={styles.evidence} data-selected={selected}>
    <div className={styles.actions}><StatusTag tone={demo?'demo':'neutral'}>{demo?'演示材料':evidence.source||'来源未提供'}</StatusTag><StatusTag>{evidence.type||'未分类'}</StatusTag>{evidence.collected&&<StatusTag tone="active">已收录</StatusTag>}</div>
    <h3>{evidence.title||'未命名材料'}</h3><p>{evidence.summary||'暂无摘要'}</p>
    <p><strong>相关性：</strong>{evidence.relevance||'尚未说明'}</p><p className={styles.small}>读取范围：{evidence.readScope||'未注明，请勿视为已阅读全文'}</p>
    {(evidence.author||evidence.date)&&<p className={styles.small}>{evidence.author}{evidence.date&&`　${evidence.date}`}</p>}
    {url?<a href={url} target="_blank" rel="noreferrer">查看提供的来源链接</a>:<span className={styles.small}>未提供可用来源链接</span>}
    {onSelect&&<GameButton onClick={onSelect} selected={selected}>{selected?'已选择':'选择材料'}</GameButton>}
  </article>
}
export function EvidencePanel({evidence,onSelect}:{evidence:EvidenceView[];onSelect?:(id:string)=>void}) {
  return <section className={styles.evidencePanel} aria-label="证物档案">{evidence.length?evidence.map(item=><EvidenceCard key={item.id} evidence={item} onSelect={onSelect?()=>onSelect(item.id):undefined}/>):<p className={styles.empty}>尚未收录材料。调查后可由业务控制器传入证物。</p>}</section>
}
