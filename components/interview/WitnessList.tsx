import type { Witness, WitnessId } from './interview.types';
import styles from './interview.module.css';

type Props = { witnesses: Witness[]; searchKeywords: string[]; selectedId: WitnessId; onSelect: (id: WitnessId) => void };

export default function WitnessList({ witnesses, searchKeywords, selectedId, onSelect }: Props) {
  return <aside className={styles.directory} aria-label="证人列表">
    <h2 className={styles.directoryHeading}>证人目录 <span>（{witnesses.length}）</span></h2>
    <div className={styles.currentKeywords} aria-label="本批证人的检索关键词"><strong>本次关键词</strong><span>{searchKeywords.join(' · ')}</span></div>
    <div className={styles.witnessList}>{witnesses.map(witness => <button key={witness.id} type="button" className={styles.witnessCard} aria-pressed={selectedId === witness.id} onClick={() => onSelect(witness.id)}>
      <img className={styles.witnessPortrait} src={witness.photo} alt={witness.photoAlt} />
      <span className={styles.witnessCopy}><small>证人 {witness.id}</small><strong>{witness.name}</strong><span className={styles.witnessDescription}>{witness.description}</span></span><span className={styles.witnessArrow} aria-hidden="true">›</span>
    </button>)}</div>
  </aside>;
}
