import styles from './interview.module.css';

export default function RecommendedQuestions({ questions, onAsk }: { questions: string[]; onAsk: (question: string) => void }) {
  return <section className={styles.recommendations} aria-label="推荐问题"><div className={styles.recommendationHeading}>推荐提问</div><div className={styles.questionList}>{questions.map(question => <button key={question} type="button" onClick={() => onAsk(question)}>{question}</button>)}</div></section>;
}
