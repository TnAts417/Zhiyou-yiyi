import { Scene, type ViewProps } from './components';
import styles from './ui-skeleton.module.css';

export function StanceView({ state, dispatch }: ViewProps) {
  const current = state.activeCase;
  return <div className={styles.preparationScreen}><Scene name="courtroom" /><section className={styles.preparationPaper} aria-label="开庭准备">
    <header className={styles.paperTop}><span>案卷 {current.number} / 首次开庭</span><button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'hub' })}>← 返回大厅</button></header>
    <div className={styles.preparationBody}>
      <div className={styles.caseBrief}><small>庭前会读</small><h1>{current.title}</h1><p className={styles.briefQuestion}>{current.question}</p><p>{current.background}</p>
        {current.personalSituation && <div className={styles.personalNote}><small>我的情况 · 玩家自述</small><p>{current.personalSituation}</p></div>}
        <div className={styles.caseSeal}>待开庭</div>
      </div>
      <div className={styles.preparationChoices}>
        <fieldset><legend>选择你要探索的一方</legend><div className={styles.positionGrid}>{current.positions.map(position => <label key={position.id} className={styles.positionCard} data-selected={state.side === position.id}><input type="radio" name="ui-side" checked={state.side === position.id} onChange={() => dispatch({ type: 'side', side: position.id })} /><span>{position.name}</span><strong>{position.label}</strong><p>{position.summary}</p></label>)}</div></fieldset>
        <label className={styles.fieldLabel} htmlFor="ui-initial">开庭前的想法 <small>选填</small></label><textarea id="ui-initial" rows={3} value={state.initialThought} onChange={event => dispatch({ type: 'initial-thought', value: event.target.value })} placeholder="我现在更倾向于……因为……" />
        <div className={styles.preparationStart}><span>由对方先提出论点。你可随时暂停，返回大厅。</span><button className={styles.primary} disabled={!state.side} onClick={() => dispatch({ type: 'start' })}>正式开庭 →</button></div>
      </div>
    </div>
  </section></div>;
}
