import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Scene, type ViewProps } from './components';
import { ArchiveIcon } from './archive-ui';
import styles from './pre-court.module.css';

export function StanceView({ state, dispatch }: ViewProps) {
  const current = state.activeCase;
  const id = useId();
  const stampId = `pre-court-ink-${id.replace(/[^a-z0-9_-]/gi, '')}`;
  const status = state.closed ? '已归档' : state.courtHasOpened ? '庭审中' : '待开庭';
  const [entering, setEntering] = useState(false);
  const starting = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function start(event: FormEvent) {
    event.preventDefault();
    if (!state.side || starting.current) return;
    starting.current = true;
    setEntering(true);
    timer.current = window.setTimeout(() => dispatch({ type: 'start' }),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180);
  }

  return <div className={styles.scene} data-pre-court data-entering={entering}>
    <Scene name="hallInterior" />
    <form className={styles.paper} aria-label="开庭准备" onSubmit={start} aria-busy={entering}>
      <div className={styles.paperArt} aria-hidden="true"><span className={styles.paperEdges} /><span className={styles.paperBlend} /></div>
      <div className={styles.reading} data-pre-court-reading>
        <header className={styles.heading}><h1>{current.title}</h1>
          <span className={styles.stage} data-pre-court-stamp role="img" aria-label={`案件状态：${status}`}>
            <svg viewBox="0 0 160 76" aria-hidden="true">
              <defs><filter id={stampId} x="-4%" y="-8%" width="108%" height="116%">
                <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="8" result="grain" />
                <feColorMatrix in="grain" type="luminanceToAlpha" />
                <feComponentTransfer result="ink"><feFuncA type="discrete" tableValues=".3 .65 .9 1" /></feComponentTransfer>
                <feComposite in="SourceGraphic" in2="ink" operator="in" />
              </filter></defs>
              <g filter={`url(#${stampId})`}>
                <path className={styles.stampOuter} d="M6 7 153 5 154 68 7 70Z" />
                <path className={styles.stampInner} d="m12 13 135-2 1 51-135 2Z" />
                <text x="80" y="49" textAnchor="middle">{status}</text>
              </g>
            </svg>
          </span>
        </header>
        <section className={styles.brief} aria-label="案情摘要">
          <p className={styles.question}>{current.question}</p>
          <p className={styles.background}>{current.background}</p>
          {current.personalSituation && <div className={styles.personal}><small>我的情况 · 玩家自述</small><p>{current.personalSituation}</p></div>}
        </section>
        <fieldset className={styles.positions} disabled={entering}>
          <legend className={styles.sectionTitle}>选择你的立场</legend>
          <div className={styles.positionGrid}>{current.positions.map(position => <label key={position.id} className={styles.position} data-side={position.id} data-selected={state.side === position.id}>
            <svg className={styles.positionEdge} viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1h583l15 15v163H16L1 164Z" /><path d="M6 6h575l13 13v155H19L6 161Z" /></svg>
            <input type="radio" name="ui-side" value={position.id} checked={state.side === position.id}
              aria-labelledby={`${id}-${position.id}-name ${id}-${position.id}-title`} aria-describedby={`${id}-${position.id}-summary`}
              onChange={() => dispatch({ type: 'side', side: position.id })} />
            <span className={styles.positionTop}><span id={`${id}-${position.id}-name`}>{position.name}</span><span className={styles.selection} aria-hidden="true">{state.side === position.id ? '已选' : ''}<svg viewBox="0 0 28 28"><path className={styles.confirmation} d="m14 2 12 12-12 12L2 14Z" />{state.side === position.id && <path className={styles.check} d="m8.5 14 4 4 7-9" />}</svg></span></span>
            <strong id={`${id}-${position.id}-title`}>{position.label}</strong>
            <p id={`${id}-${position.id}-summary`}>{position.summary}</p>
          </label>)}</div>
        </fieldset>
      </div>
      <footer className={styles.footer}>
        <label htmlFor="ui-initial" className={`${styles.sectionTitle} ${styles.notesTitle}`}>开庭前的想法 <small>（选填）</small></label>
        <div className={styles.operationRow} data-pre-court-operations>
          <div className={styles.notes}>
            <textarea id="ui-initial" className={styles.notesInput} rows={2} disabled={entering} value={state.initialThought}
              onChange={event => dispatch({ type: 'initial-thought', value: event.target.value })}
              placeholder={state.side ? '你为什么选择这一立场？试着写下你的理由……' : '写下你对这个问题的初步想法……'} />
          </div>
          <div className={styles.actionColumn}>
            <span className={styles.startStatus} id={`${id}-status`} role="status">{entering ? '正在入庭…' : !state.side ? '请先选择立场' : ''}</span>
            <button type="submit" className={styles.start} disabled={!state.side || entering} aria-describedby={`${id}-status`}><ArchiveIcon name="gavel" /><span>{entering ? '正在入庭…' : '正式开庭'}</span></button>
          </div>
        </div>
      </footer>
    </form>
  </div>;
}
