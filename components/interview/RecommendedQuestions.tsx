import styles from './interview.module.css';

export default function RecommendedQuestions({ questions, onAsk }: { questions: string[]; onAsk: (question: string) => void }) {
  return <section className={styles.recommendations} aria-label="推荐问题"><div className={styles.recommendationHeading}><span>推荐你从这些角度提问</span><small>轻点提问 · 直接发送</small></div><div className={styles.questionList}>{questions.map((question, index) => <button key={question} type="button" onClick={() => onAsk(question)}><span>0{index + 1}</span>{question}<b aria-hidden="true">↗</b></button>)}</div></section>;
}
