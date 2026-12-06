import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import type { InterviewMessage, Witness } from './interview.types';
import ChatMessage from './ChatMessage';
import RecommendedQuestions from './RecommendedQuestions';
import styles from './interview.module.css';

type Props = {
  witness: Witness;
  messages: InterviewMessage[];
  draft: string;
  collectedIds: string[];
  onDraft: (value: string) => void;
  onAsk: (question: string) => void;
  onCollect: (message: InterviewMessage) => void;
  onBasis: (message: InterviewMessage) => void;
  onSource: () => void;
};

export default function InterviewChat({ witness, messages, draft, collectedIds, onDraft, onAsk, onCollect, onBasis, onSource }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [witness.id, messages.length]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.trim()) onAsk(draft.trim());
  }

  return <section className={styles.chatPanel} aria-label={`${witness.name}的访谈`}>
    <header className={styles.chatHeader}><div className={styles.chatTitle}><span className={styles.eyebrow}>访谈记录 · 演示模式</span><h2>与{witness.name}的访谈</h2><p>{witness.identity} · {witness.experience}</p></div><button type="button" className={styles.sourceButton} onClick={onSource}>查看原始材料（知乎） ↗</button></header>
    <div className={styles.currentKeywords}><strong>本次关键词</strong><span>{witness.keywords.join(' · ')}</span></div>
    <div className={styles.transcript} ref={scrollRef} aria-live="polite"><div className={styles.transcriptInner}>{messages.map(message => <ChatMessage key={message.id} message={message} collected={collectedIds.includes(message.id)} onCollect={() => onCollect(message)} onBasis={() => onBasis(message)} />)}</div></div>
    <RecommendedQuestions questions={witness.questions} onAsk={onAsk} />
    <form className={styles.composer} onSubmit={submit}><label className={styles.srOnly} htmlFor="interview-question">输入你想询问的问题</label><div className={styles.composerRow}><input id="interview-question" value={draft} maxLength={240} onChange={event => onDraft(event.target.value)} placeholder="输入你想询问的问题……" /><button type="submit" disabled={!draft.trim()}>发送</button></div></form>
  </section>;
}
