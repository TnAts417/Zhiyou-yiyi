'use client';

import { useEffect, useState } from 'react';
import InterviewChat from './InterviewChat';
import TestimonyDialog from './TestimonyDialog';
import WitnessList from './WitnessList';
import { demoAnswer, witnesses } from './interview.data';
import type { InterviewMessage, WitnessId } from './interview.types';
import styles from './interview.module.css';

type DialogState = { kind: 'collect' | 'basis' | 'source'; message?: InterviewMessage };

function openingMessages(): Record<WitnessId, InterviewMessage[]> {
  return Object.fromEntries(witnesses.map(witness => [witness.id, [{ id: `${witness.id}-welcome`, role: 'witness', text: witness.welcome, isWelcome: true }]])) as Record<WitnessId, InterviewMessage[]>;
}

export default function InterviewPage({ onClose }: { onClose?: () => void } = {}) {
  const [selectedId, setSelectedId] = useState<WitnessId>('A');
  const [conversations, setConversations] = useState(openingMessages);
  const [drafts, setDrafts] = useState<Record<WitnessId, string>>({ A: '', B: '', C: '', D: '' });
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const witness = witnesses.find(item => item.id === selectedId)!;

  useEffect(() => {
    if (!dialog) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setDialog(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [dialog]);

  function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    const key = `${selectedId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const pair: InterviewMessage[] = [
      { id: `${key}-question`, role: 'player', text },
      { id: `${key}-answer`, role: 'witness', text: demoAnswer(witness, text), question: text },
    ];
    setConversations(previous => ({ ...previous, [selectedId]: [...previous[selectedId], ...pair] }));
    setDrafts(previous => ({ ...previous, [selectedId]: '' }));
  }

  return <main className={styles.page}><div className={styles.frame} role="dialog" aria-modal="true" aria-labelledby="interview-heading">
    <header className={styles.topbar}><div><small className={styles.modalBreadcrumb}>研究档案馆 / 证人访谈</small><h1 id="interview-heading">证人访谈</h1></div><div className={styles.topbarRight}><span>独立预览 · 模拟数据</span>{onClose ? <button type="button" className={styles.closeButton} onClick={onClose} aria-label="关闭证人访谈">×</button> : <a className={styles.closeButton} href="/" aria-label="关闭证人访谈并返回首页">×</a>}</div></header>
    <div className={styles.workspace}><WitnessList witnesses={witnesses} selectedId={selectedId} onSelect={id => { setSelectedId(id); setDialog(null); }} /><InterviewChat witness={witness} messages={conversations[selectedId]} draft={drafts[selectedId]} collectedIds={collectedIds} onDraft={value => setDrafts(previous => ({ ...previous, [selectedId]: value }))} onAsk={ask} onCollect={message => setDialog({ kind: 'collect', message })} onBasis={message => setDialog({ kind: 'basis', message })} onSource={() => setDialog({ kind: 'source' })} /></div>
    <footer className={styles.footer}><span>INTERVIEW ARCHIVE · CASE 02</span><span>模拟证言已收录 {collectedIds.length} 条</span></footer>
  </div>{dialog && <TestimonyDialog witness={witness} state={dialog} collected={Boolean(dialog.message && collectedIds.includes(dialog.message.id))} onClose={() => setDialog(null)} onCollect={message => { setCollectedIds(previous => previous.includes(message.id) ? previous : [...previous, message.id]); setDialog(null); }} />}</main>;
}
