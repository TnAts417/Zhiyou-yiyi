import type { Witness, WitnessId } from './interview.types';
import styles from './interview.module.css';

type Props = { witnesses: Witness[]; selectedId: WitnessId; onSelect: (id: WitnessId) => void };

export default function WitnessList({ witnesses, selectedId, onSelect }: Props) {
  return <aside className={styles.directory} aria-label="证人通讯录">
    <div className={styles.directoryHeading}><div><span className={styles.eyebrow}>PERSONNEL / 02</span><h2>证人列表 <b>（4）</b></h2></div><span className={styles.directoryMark} aria-hidden="true">▥</span></div>
    <p className={styles.directoryHint}>四条不同的人生路径。选择一份档案，开始访谈。</p>
    <div className={styles.witnessList}>{witnesses.map(witness => <button key={witness.id} type="button" className={styles.witnessCard} aria-pressed={selectedId === witness.id} onClick={() => onSelect(witness.id)}>
      <span className={styles.photoFrame}><img src={witness.photo} alt={witness.photoAlt} /></span>
      <span className={styles.witnessCopy}><span className={styles.witnessCode}>WITNESS {witness.id} <span className={styles.witnessDot} /></span><strong>{witness.name}</strong><span className={styles.witnessIdentity}>{witness.identity} · {witness.experience}</span><span className={styles.witnessQuote}>“{witness.quote}”</span><span className={styles.keywordRow}>{witness.keywords.map(word => <em key={word}>{word}</em>)}</span><span className={styles.selectLabel}>{selectedId === witness.id ? '正在访谈' : '选择此证人'} <span aria-hidden="true">↗</span></span></span>
    </button>)}</div>
    <p className={styles.directoryFoot}>档案状态 / 模拟访谈 · 原始材料待接入</p>
  </aside>;
}
