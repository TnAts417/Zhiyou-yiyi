import type { Card } from '../../types';
import type { ReactNode } from 'react';
import InterviewFrame from '../../components/interview/InterviewFrame';
import interviewStyles from '../../components/interview/interview.module.css';
import styles from './witness-investigation-results.module.css';

type Props = {
  caseTitle:string; topic:string; query:string; cases:Card[]; selectedId:string;
  onSelect:(id:string)=>void; onClose:()=>void; action:(card:Card)=>ReactNode; footer:ReactNode;
};

export default function WitnessInvestigationResults({caseTitle,topic,query,cases,selectedId,onSelect,onClose,action,footer}:Props) {
  const card=cases.find(item=>item.id===selectedId)??cases[0];
  const isZhihu=card.source==='zhihu';
  const courtUse=card.courtUse||card.relevance;
  return <InterviewFrame caseTitle={caseTitle} topic={topic} title="证人访谈室"
      className={styles.frame} workspaceClassName={styles.workspace} onClose={onClose}>
      <aside className={styles.directory} aria-label="检索材料">
        <div className={styles.keywords}><strong>本次关键词</strong><p>{query || '未填写'}</p></div>
        <div className={styles.materialList}>
          {cases.map(result => <button key={result.id} type="button" className={interviewStyles.witnessCard}
            aria-pressed={result.id === card.id}
            onClick={() => onSelect(result.id)}>
            <span className={interviewStyles.witnessCopy}>
              <strong>{result.title}</strong>
              <small>{result.source === 'zhihu' ? result.author || '知乎搜索结果' : '演示材料'}</small>
            </span>
            <span className={interviewStyles.witnessArrow} aria-hidden="true">›</span>
          </button>)}
        </div>
      </aside>

      <article key={card.id} className={styles.material} aria-label="经历材料">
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
        <div className={styles.actions}>{action(card)}</div>
      </article>
      <footer className={styles.actions}>{footer}</footer>
    </InterviewFrame>;
}
