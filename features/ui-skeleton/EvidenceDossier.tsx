import { useEffect, useRef, useState } from 'react';
import type { ViewProps } from './components';
import EvidenceSource from './EvidenceSource';
import { places } from './fixtures';
import { useLive } from './live-context';
import { resolveCard } from './live-evidence';
import type { RoomTab, SearchRecord, UIEvidence } from './state';
import styles from './evidence-dossier.module.css';

const dossierArt = '/assets/evidence-room/evidence-dossier-card.webp';
const paperArt = '/assets/evidence-room/evidence-detail-paper.webp';

function recordTitle(record: SearchRecord) {
  return record.keywords || record.goal || '自由调查';
}

function emptyText(area: RoomTab, record?: SearchRecord) {
  if (area === 'selected') return '还没有选作本次附件的证物。';
  if (area === 'collected') return '证物柜暂时是空的。可以在调查所得中收录材料。';
  if (!record) return '还没有搜索记录。';
  if (record.outcome === 'error') return '这次搜索失败。';
  return '这次搜索没有找到可查看的证物。';
}

function DossierDetail({ state, dispatch, card }: ViewProps & { card: UIEvidence }) {
  const { game, preCards, history } = useLive();
  const snapshot = resolveCard(card.id, game?.cards ?? preCards, history);
  const used = game?.lines.filter(line => snapshot && line.evidence?.cards.some(item =>
    item.id === snapshot.id && (item.receipt ?? item.summary) === (snapshot.receipt ?? snapshot.summary))) ?? [];
  const legacyUse = snapshot && game?.lines.some(line => !line.evidence && line.cardIds?.includes(snapshot.id));
  const collected = state.collectedIds.includes(card.id);
  const selected = card.id === state.roomCandidateId;
  const canAttach = state.roomMode==='select';

  return <>
    <p className={styles.kind}>{card.type}</p>
    <h3 id="room-dossier-detail-title">{card.title}</h3>
    <h4>材料要点</h4>
    <p>{card.summary}</p>
    <h4>材料的边界</h4>
    <p>{card.limit}</p>
    <EvidenceSource id={card.id} />
    <label htmlFor="room-dossier-note">证物笔记</label>
    <textarea id="room-dossier-note" rows={2} value={state.evidenceNotes[card.id] ?? ''} readOnly={state.closed}
      onChange={event => dispatch({ type: 'evidence-note', id: card.id, value: event.target.value })} />
    {!state.closed && !snapshot?.lead && <div className={styles.actions}>
      {collected ? <>
        {canAttach && selected ? <button type="button" onClick={() => dispatch({ type: 'room-candidate', id: null })}>移除本次附件</button>
          : canAttach && <button type="button" onClick={() => dispatch({ type: 'room-candidate', id: card.id })}>选作本次附件</button>}
        {legacyUse ? <small>早期举证仍引用这件证物</small>
          : <button type="button" onClick={() => dispatch({ type: 'uncollect', id: card.id })}>取消收录</button>}
      </> : <button type="button" onClick={() => dispatch({ type: 'collect', id: card.id })}>收录证物</button>}
    </div>}
    <h4>历史使用 · {used.length}</h4>
    {used.length ? <ol className={styles.uses}>{used.map((line, index) => <li key={index}>
      <strong>第 {line.round} 轮{line.action && ` · ${line.action}`}</strong>
      <p>{line.text}</p><small>目标　{line.evidence?.target.text}</small>
    </li>)}</ol> : <p>没有随行动提交的记录。</p>}
  </>;
}

export default function EvidenceDossier({ state, dispatch, area, title, closing, onClose }: ViewProps & {
  area: RoomTab; title: string; closing: boolean; onClose: () => void;
}) {
  const [recordId, setRecordId] = useState(state.room.recordId);
  const [cardId, setCardId] = useState<string | null>(null);
  const panelScroll = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const records = state.searchHistory;
  const record = records.find(item => item.id === recordId) ?? records.at(-1);
  const ids = area === 'history' ? record?.evidenceIds ?? []
    : area === 'collected' ? state.collectedIds
      : state.selectedEvidenceId ? [state.selectedEvidenceId] : [];
  const inventory = new Map(state.evidenceCards.map(card => [card.id, card]));
  const cards = ids.map(id => inventory.get(id)).filter(card => card !== undefined);
  const card = cards.find(item => item.id === cardId);
  const detailId = card?.id;
  const closeText = area === 'selected' ? '合上证物簿' : card ? '关闭详情' : '收回抽屉';
  const closeLabel = area !== 'selected' && card ? '关闭详情并收回抽屉' : closeText;

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!detailId || !details.current) return;
    details.current.scrollTop = 0;
    details.current.focus({ preventScroll: true });
    if (matchMedia('(max-width: 670px)').matches && panelScroll.current) {
      const content = panelScroll.current;
      content.scrollTop += details.current.getBoundingClientRect().top - content.getBoundingClientRect().top - 16;
    }
  }, [detailId]);

  return <section id="room-dossiers" className={styles.panel} data-closing={closing} inert={closing}
    aria-labelledby="room-dossier-title">
    <header className={styles.header}>
      <h2 id="room-dossier-title">{title}</h2>
      <button ref={closeButton} type="button" onClick={onClose} aria-label={closeLabel}>
        <span aria-hidden="true">×</span> {closeText}
      </button>
    </header>
    <div ref={panelScroll} className={styles.layout}>
      <div className={styles.inventory} role="region" aria-label="证物档案列表">
        {area === 'history' && record && <div className={styles.record}>
          <label htmlFor="room-history-record">搜索记录</label>
          <select id="room-history-record" value={record.id} onChange={event => {
            setRecordId(event.target.value);
            setCardId(null);
          }}>
            {[...records].reverse().map(item => <option key={item.id} value={item.id}>
              {recordTitle(item)} · {item.at === 'now' ? '本次试玩' : new Date(item.at).toLocaleString('zh-CN', { hour12: false })}
            </option>)}
          </select>
          <small>{places.find(place => place.id === record.place)?.title} · {record.mode}</small>
          {record.goal && record.goal !== recordTitle(record) && <small>{record.goal}</small>}
        </div>}
        {area === 'selected' && state.composing && <p className={styles.scope}>本次{state.action} · {state.target.text}</p>}
        {cards.length ? <ul className={styles.cards}>{cards.map(item => <li key={item.id}>
          <button type="button" aria-pressed={item.id === card?.id} onClick={() => setCardId(item.id)}>
            <img src={dossierArt} alt="" width="1536" height="1024" draggable={false} />
            <span className={styles.cardText}>
              <small>{state.selectedEvidenceId === item.id ? '本次已选' : state.collectedIds.includes(item.id) ? '已收集' : '未收录'}</small>
              <strong>{item.title}</strong>
            </span>
          </button>
        </li>)}</ul> : <p className={styles.empty}>{emptyText(area, record)}</p>}
      </div>
      <div className={styles.paper} data-empty={!card}>
        <img src={paperArt} alt="" width="1402" height="1122" draggable={false} />
        {card
          ? <article ref={details} className={styles.details} tabIndex={-1} aria-labelledby="room-dossier-detail-title">
              <DossierDetail card={card} state={state} dispatch={dispatch} />
            </article>
          : <p className={styles.placeholder}>{cards.length ? '选择左侧档案查看详情' : '暂无证物档案'}</p>}
      </div>
    </div>
  </section>;
}

