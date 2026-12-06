import type { Card } from '../../types';
import { useState } from 'react';
import InterviewPage from '../../components/interview/InterviewPage';
import InterviewFrame from '../../components/interview/InterviewFrame';
import interviewStyles from '../../components/interview/interview.module.css';
import { GameDialog, type ViewProps } from './components';
import { useLive } from './live-context';
import type { SearchRecord } from './state';
import styles from './witness-investigation-results.module.css';

type Props = ViewProps & {
  record: SearchRecord;
  results: { id: string; card: Card }[];
  onClose: () => void;
  onReturn: () => void;
};

export default function WitnessInvestigationResults({ state, dispatch, record, results, onClose, onReturn }: Props) {
  const { game } = useLive();
  const [showChat, setShowChat] = useState(!state.closed);
  const selected = results.find(result => result.card.id === state.research.selectedId) ?? results[0];
  const { card } = selected;
  const collected = state.collectedIds.includes(card.id);
  const locked = collected && game?.lines.some(line => !line.evidence && line.cardIds?.includes(card.id));
  const isZhihu = card.source === 'zhihu';
  const courtUse = card.courtUse || card.relevance;

  return <GameDialog title="证人访谈室" className={styles.dialog} onClose={onClose} hideHeader>
    {!state.closed && <div hidden={!showChat} className={styles.chatView}>
      <nav className={styles.actions}><button type="button" onClick={() => setShowChat(false)}>查看本次检索材料</button></nav>
      <InterviewPage searchKeywords={[record.keywords]} onClose={onClose} />
    </div>}
    <div hidden={showChat && !state.closed}>
    <InterviewFrame caseTitle={state.activeCase.title} topic={record.topic} title="证人访谈室"
      className={styles.frame} workspaceClassName={styles.workspace} onClose={onClose}>
      <aside className={styles.directory} aria-label="检索材料">
        <div className={styles.keywords}><strong>本次关键词</strong><p>{record.keywords || '未填写'}</p></div>
        <div className={styles.materialList}>
          {results.map(result => <button key={result.id} type="button" className={interviewStyles.witnessCard}
            aria-pressed={result.id === selected.id}
            onClick={() => dispatch({ type: 'research', patch: { selectedId: result.card.id } })}>
            <span className={interviewStyles.witnessCopy}>
              <strong>{result.card.title}</strong>
              <small>{result.card.source === 'zhihu' ? result.card.author || '知乎搜索结果' : '演示材料'}</small>
            </span>
            <span className={interviewStyles.witnessArrow} aria-hidden="true">›</span>
          </button>)}
        </div>
      </aside>

      <article key={selected.id} className={styles.material} aria-label="经历材料">
        <header className={styles.materialHeader}>
          <div>
            <p>{isZhihu ? '知乎搜索结果' : '演示材料'}</p>
            <h3>{card.title}</h3>
          </div>
          {isZhihu && card.url && <a className={styles.sourceLink} href={card.url} target="_blank" rel="noreferrer">查看原始材料（知乎）</a>}
        </header>
        <div className={styles.paper}>
          <ul className={styles.metadata} aria-label="来源信息">
            {card.author && <li>作者 {card.author}</li>}
            {(card.materialType || card.sourceType) && <li>{card.materialType || card.sourceType}</li>}
            {card.readScope && <li>{card.readScope}</li>}
            {card.updatedAt && <li>更新于 {card.updatedAt.slice(0, 10)}</li>}
          </ul>
          <section><h4>经历摘要</h4><p>{card.summary}</p></section>
          {courtUse && <section><h4>庭审用途</h4><p>{courtUse}</p></section>}
          {card.limitation && <section><h4>使用限制</h4><p>{card.limitation}</p></section>}
          {card.excerpt && <details><summary>查看检索摘录</summary><blockquote>{card.excerpt}</blockquote></details>}
        </div>
        <div className={styles.collection}>
          {!state.closed && (collected
            ? <button type="button" disabled={locked} onClick={() => dispatch({ type: 'uncollect', id: card.id })}>取消收录</button>
            : <button type="button" onClick={() => dispatch({ type: 'collect', id: selected.id })}>收录证物</button>)}
          <span role="status">{locked ? '已被早期庭审引用' : collected ? '已收录' : '未收录'}</span>
        </div>
      </article>

      <footer className={styles.actions}>
        {!state.closed && <button type="button" onClick={() => setShowChat(true)}>返回模拟访谈</button>}
        {!state.closed && <button type="button" onClick={() => dispatch({ type: 'research', patch: { dialog: 'query' } })}>继续调查</button>}
        <button type="button" onClick={onReturn}>返回大厅</button>
      </footer>
    </InterviewFrame>
    </div>
  </GameDialog>;
}
