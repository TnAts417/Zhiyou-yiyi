import { useState } from 'react';
import type { SkeletonState } from './state';
import { useLive } from './live-context';
import { resolveCard } from './live-evidence';
import styles from './investigation-evidence-wall.module.css';

type ViewCard = SkeletonState['evidenceCards'][number];

type Props = {
  cards: ViewCard[];
  selectedId: string | null;
  collectedIds: string[];
  argument: string;
  query: string;
  error?: string;
  closed: boolean;
  onSelect: (id: string) => void;
  onCollect: (id: string) => void;
  onUncollect: (id: string) => void;
  onContinue: () => void;
  onReturn: () => void;
};

const pageSize = 4;
type Point = readonly [number, number];
const slots = [styles.slotOne, styles.slotTwo, styles.slotThree, styles.slotFour];
const photoClasses = [styles.photoOne, styles.photoTwo, styles.photoThree, styles.photoFour, styles.photoFive, styles.photoSix, styles.photoSeven, styles.photoEight];
const photoSources = [
  '/assets/backgrounds/archive.png',
  '/assets/backgrounds/investigation-hall.png',
  '/assets/backgrounds/witness-room.png',
  '/assets/backgrounds/case-hall.png',
  '/assets/backgrounds/forum.png',
  '/assets/backgrounds/courtroom.png',
  '/assets/backgrounds/counterexample.png',
  '/assets/backgrounds/archive.png',
];
const cardPins: Point[] = [[160, 186], [170, 384], [860, 186], [865, 384]];
const photoPins: Point[] = [[70, 25], [215, 81], [810, 74], [950, 43], [60, 366], [155, 558], [790, 366], [940, 558]];
const notePin: Point = [510, 16];
const detailPin: Point = [515, 112];
const photoForCard = [0, 5, 3, 7];

function threadPath(x1: number, y1: number, x2: number, y2: number) {
  const middle = (x1 + x2) / 2;
  const sag = Math.min(26, Math.abs(x2 - x1) * 0.025 + 8);
  return `M ${x1} ${y1} Q ${middle} ${Math.max(y1, y2) + sag} ${x2} ${y2}`;
}

function titleWithoutSuffix(title: string) {
  return title.replace(/\s*-\s*知乎\s*$/u, '').trimEnd();
}

function pinStyle([x, y]: Point) {
  return { left: `${x / 10}%`, top: `${y / 6.2}%` };
}

export default function InvestigationEvidenceWall({
  cards, selectedId, collectedIds, argument, query, error, closed,
  onSelect, onCollect, onUncollect, onContinue, onReturn,
}: Props) {
  const { game, preCards, history } = useLive();
  const [requestedPage, setRequestedPage] = useState(() => Math.max(0, Math.floor(cards.findIndex(item => item.id === selectedId) / pageSize)));
  const pageCount = Math.max(1, Math.ceil(cards.length / pageSize));
  const page = Math.min(requestedPage, pageCount - 1);
  const visibleCards = cards.slice(page * pageSize, (page + 1) * pageSize);
  const selected = cards.find(item => item.id === selectedId) ?? cards[0];
  const source = selected && resolveCard(selected.id, game?.cards ?? preCards, history);
  const selectedSlot = visibleCards.findIndex(item => item.id === selected?.id);
  const activePin = cardPins[selectedSlot];
  const visiblePins = cardPins.slice(0, visibleCards.length);
  const threadPairs: [Point, Point][] = [];
  visiblePins.forEach((pin, index) => {
    threadPairs.push([notePin, pin], [photoPins[photoForCard[index]], pin]);
    if (visiblePins.length > 1) threadPairs.push([pin, visiblePins[(index + 1) % visiblePins.length]]);
  });
  if (visiblePins[0]) threadPairs.push([photoPins[1], visiblePins[0]], [photoPins[4], visiblePins[0]]);
  if (visiblePins[2]) threadPairs.push([photoPins[2], visiblePins[2]]);
  if (visiblePins[3]) threadPairs.push([photoPins[6], visiblePins[3]]);
  if (visiblePins.length === 4) threadPairs.push([visiblePins[0], visiblePins[3]], [visiblePins[1], visiblePins[2]]);
  const saved = Boolean(selected && collectedIds.includes(selected.id));
  const legacyUse = Boolean(selected && game?.lines.some(line => !line.evidence && line.cardIds?.includes(selected.id)));
  const isZhihu = source?.source === 'zhihu';

  function changePage(next: number) {
    setRequestedPage(next);
    const firstCard = cards[next * pageSize];
    if (firstCard) onSelect(firstCard.id);
  }

  return <div className={styles.stage}>
    <div className={styles.board} aria-label={`调查所得的案件线索墙，共 ${cards.length} 张材料，检索词：${query}`}>
      <div className={styles.argumentNote}><i className={styles.mobilePin} aria-hidden="true" /><span>当前论点</span><p>{argument}</p></div>

      {cards.length > 0 && <svg className={styles.threads} viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
        <defs><filter id="evidence-thread-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="1" dy="2" stdDeviation="1.3" floodColor="#130d0c" floodOpacity=".75" /></filter></defs>
        <g filter="url(#evidence-thread-shadow)">{threadPairs.map(([start, end], index) => <path key={index} d={threadPath(...start, ...end)} className={styles.thread} />)}
          {activePin && <path d={threadPath(...activePin, ...detailPin)} className={styles.activeThread} />}
        </g>
      </svg>}

      <div className={styles.photos} aria-hidden="true">{photoSources.map((src, index) => <figure key={`${src}-${index}`} className={`${styles.photo} ${photoClasses[index]}`}><img src={src} alt="" /></figure>)}</div>

      {visibleCards.map((item, index) => {
        const original = resolveCard(item.id, game?.cards ?? preCards, history);
        const collected = collectedIds.includes(item.id);
        const courtUse = original?.courtUse?.trim() || original?.relevance?.trim() || '暂无庭审用途';
        const title = titleWithoutSuffix(item.title);
        const titleLength = Array.from(title).length;
        const compact = titleLength <= 24 && Array.from(courtUse).length <= 34;
        return <button key={item.id} type="button" className={`${styles.preview} ${slots[index]} ${compact ? styles.compact : ''}`} aria-pressed={selected?.id === item.id} onClick={() => onSelect(item.id)}>
          <i className={styles.mobilePin} aria-hidden="true" /><small>{original?.source === 'zhihu' ? '知乎搜索结果' : '演示材料'}{collected && ' · 已收录'}</small>
          <strong>{title}</strong><p className={styles.previewSummary}><em>庭审用途 · </em>{courtUse}</p>
        </button>;
      })}

      {selected ? <article className={styles.detail} aria-live="polite">
        <i className={styles.mobilePin} aria-hidden="true" />
        <header><span>{isZhihu ? '知乎搜索结果' : '演示材料'}</span>{source?.url && <a href={source.url} target="_blank" rel="noreferrer">阅读原文 ↗</a>}</header>
        <h3>{titleWithoutSuffix(selected.title)}</h3>
        <p className={styles.byline}>作者：{source?.author || '未提供'}{source?.sourceType && ` · ${source.sourceType}`}</p>
        <div className={styles.detailBody}>
          <section><h4>材料要点</h4><p>{source?.summary ?? selected.summary}</p></section>
          {(source?.courtUse || source?.relevance) && <section className={styles.courtUse}><h4>庭审用途</h4><p>{source.courtUse ?? source.relevance}</p></section>}
          {source?.limitation && <section className={styles.limitation}><h4>使用限制</h4><p>{source.limitation}</p></section>}
          {source?.excerpt && source.excerpt.length > 120 && <details><summary>查看检索摘录</summary><p>{source.excerpt}</p></details>}
        </div>
        <footer>{!closed && (saved
          ? <button type="button" className={styles.uncollectButton} disabled={legacyUse} onClick={() => onUncollect(selected.id)}>取消收录</button>
          : <button type="button" onClick={() => onCollect(selected.id)}>收录证物 ＋</button>)}<small role="status">{saved ? legacyUse ? '早期举证已引用这件证物，不能取消收录。' : '已收录；取消后材料仍保留在搜索记录中。' : '未收录的材料仍保存在搜索记录中。'}</small></footer>
      </article> : <div className={styles.empty} role={error ? 'alert' : 'status'}><h3>{error ? '调查暂未完成' : '本次没有相关结果'}</h3><p>{error || '可以更换地点或关键词后重试。'}</p></div>}

      {pageCount > 1 && <nav className={styles.pageControls} aria-label="更多搜索结果"><button type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>上一组</button><span>{page + 1} / {pageCount}</span><button type="button" disabled={page + 1 >= pageCount} onClick={() => changePage(page + 1)}>下一组</button></nav>}
      <div className={styles.pinLayer} aria-hidden="true">
        <i className={styles.boardPin} style={pinStyle(notePin)} />
        {photoPins.map((point, index) => <i key={`photo-${index}`} className={styles.boardPin} style={pinStyle(point)} />)}
        {visiblePins.map((point, index) => <i key={`card-${index}`} className={styles.boardPin} style={pinStyle(point)} />)}
        {selected && <i className={`${styles.boardPin} ${styles.detailPin}`} style={pinStyle(detailPin)} />}
      </div>
    </div>
    <div className={styles.actions}>{!closed && <button type="button" onClick={onContinue}>{error ? '重新调查' : '继续调查'}</button>}<button type="button" onClick={onReturn}>返回大厅 →</button></div>
  </div>;
}
