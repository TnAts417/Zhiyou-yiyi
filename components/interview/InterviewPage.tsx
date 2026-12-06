'use client';

import { useEffect, useState } from 'react';
import InterviewChat from './InterviewChat';
import InterviewFrame from './InterviewFrame';
import TestimonyDialog from './TestimonyDialog';
import WitnessList from './WitnessList';
import { demoAnswer, demoSearchKeywords, witnesses } from './interview.data';
import type { InterviewMessage, WitnessId } from './interview.types';
import styles from './interview.module.css';

type DialogState = { kind: 'collect' | 'basis' | 'source'; message?: InterviewMessage };

function openingMessages(): Record<WitnessId, InterviewMessage[]> {
  return Object.fromEntries(witnesses.map(witness => [witness.id, [
    { id: `${witness.id}-welcome`, role: 'witness', text: witness.welcome, isWelcome: true },
    { id: `${witness.id}-demo-question`, role: 'player', text: witness.questions[0] },
    { id: `${witness.id}-demo-answer`, role: 'witness', text: witness.answers[0], question: witness.questions[0] },
  ]])) as Record<WitnessId, InterviewMessage[]>;
}

export default function InterviewPage({ onClose, searchKeywords = demoSearchKeywords }: { onClose?: () => void; searchKeywords?: string[] } = {}) {
  const [selectedId, setSelectedId] = useState<WitnessId>('A');
  const [conversations, setConversations] = useState(openingMessages);
  const [drafts, setDrafts] = useState<Record<WitnessId, string>>({ A: '', B: '', C: '', D: '' });
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const witness = witnesses.find(item => item.id === selectedId)!;

  useEffect(() => {
    if (!dialog) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setDialog(null); } };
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

  return <main className={styles.page}>
    <InterviewFrame caseTitle="消失的三年" topic="读研还是工作？" title="证人访谈" subtitle="· 访谈记录 ·" onClose={onClose}>
      <WitnessList witnesses={witnesses} searchKeywords={searchKeywords} selectedId={selectedId} onSelect={id => { setSelectedId(id); setDialog(null); }} />
      <InterviewChat witness={witness} messages={conversations[selectedId]} draft={drafts[selectedId]} collectedIds={collectedIds} onDraft={value => setDrafts(previous => ({ ...previous, [selectedId]: value }))} onAsk={ask}
        onCollect={message => setDialog({ kind: 'collect', message })} onBasis={message => setDialog({ kind: 'basis', message })} onSource={() => setDialog({ kind: 'source' })} />
    </InterviewFrame>
    {dialog && <TestimonyDialog witness={witness} state={dialog} collected={Boolean(dialog.message && collectedIds.includes(dialog.message.id))} onClose={() => setDialog(null)} onCollect={message => { setCollectedIds(previous => previous.includes(message.id) ? previous : [...previous, message.id]); setDialog(null); }} />}
  </main>;
}
