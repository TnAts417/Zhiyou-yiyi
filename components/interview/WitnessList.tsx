import type { Witness, WitnessId } from './interview.types';
import styles from './interview.module.css';

type Props = { witnesses: Witness[]; selectedId: WitnessId; onSelect: (id: WitnessId) => void };

export default function WitnessList({ witnesses, selectedId, onSelect }: Props) {
  return <aside className={styles.directory} aria-label="证人列表">
    <h2 className={styles.directoryHeading}>证人列表 <span>（{witnesses.length}）</span></h2>
    <div className={styles.witnessList}>{witnesses.map(witness => <button key={witness.id} type="button" className={styles.witnessCard} aria-pressed={selectedId === witness.id} onClick={() => onSelect(witness.id)}>
      <img className={styles.witnessPortrait} src={witness.photo} alt={witness.photoAlt} />
      <span className={styles.witnessCopy}><strong>{witness.name}</strong><span className={styles.witnessIdentity}>{witness.identity} · {witness.experience}</span><span className={styles.witnessDescription}>{witness.description}</span></span><span className={styles.witnessArrow} aria-hidden="true">›</span>
    </button>)}</div>
  </aside>;
}
