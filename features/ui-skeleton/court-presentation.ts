import type { CourtAction, SkeletonState } from './state';
import type { Game } from '../../types';

export type Identity = 'defense' | 'prosecution' | 'judge';
export type Semantic = 'neutral' | 'question' | 'answer' | 'counter_question' | 'objection' | 'think' | 'pressured' | 'surprised' | 'evidence' | 'relieved' | 'judge_neutral' | 'judge_warning' | 'judge_decision';
const variants: Record<Identity, Partial<Record<Semantic, string>>> = {
  defense: { neutral: 'neutral', question: 'thoughtful', answer: 'confident', counter_question: 'confident', objection: 'objection', think: 'thoughtful', pressured: 'downcast', surprised: 'surprised', evidence: 'confident', relieved: 'neutral' },
  prosecution: { neutral: 'neutral', question: 'thoughtful', answer: 'confident', counter_question: 'counterattack', objection: 'counterattack', think: 'thoughtful', pressured: 'thoughtful', surprised: 'surprised', evidence: 'confident', relieved: 'acknowledging' },
  judge: { neutral: 'listening', judge_neutral: 'listening', judge_warning: 'neutral', judge_decision: 'gavel', think: 'listening', surprised: 'surprised', answer: 'listening' },
};
export function portraitPath(identity: Identity, semantic: string = 'neutral') {
  return `/assets/court-v3/${identity}-${variants[identity][semantic as Semantic] ?? variants[identity].neutral}.webp`;
}
export function actionSemantic(action: CourtAction, evidence = false): Semantic {
  return evidence ? 'evidence' : action === '异议' ? 'objection' : action === '追问' ? 'question' : 'answer';
}
/** Only new committed messages are eligible. Restore/read/attachment changes never count. */
export function newCourtMessage(previous: SkeletonState['messages'], next: SkeletonState['messages']) {
  if (next.length <= previous.length) return null;
  const message = next.at(-1)!;
  return previous.some(item => item.id === message.id) ? null : message;
}
/** Display the evidence frozen at submission, even if inventory later changes. */
export function submittedEvidence(game: Pick<Game, 'lines'> | null, message: { id: string; evidenceId?: string | null } | null) {
  if (!game || !message?.evidenceId) return undefined;
  return game.lines[Number(message.id)]?.evidence?.cards.find(card => card.id === message.evidenceId);
}
// Keep the V3 camera interface available; V3.1 uses one fixed game view.
export const courtPresentation = { dynamicCamera: false } as const;
export const actorAnchors = {
  defense: { headX: 242, headTop: 278, visibleHeight: 440, layer: 5 },
  prosecution: { headX: 1370, headTop: 278, visibleHeight: 440, layer: 5 },
  judge: { headX: 836, headTop: 228, visibleHeight: 260, layer: 2 },
} as const;

/** Local furniture occlusion only below the desk edge. Original portraits are untouched. */
export function actorClipPath(identity: Identity): string | undefined {
  if (identity === 'judge') return 'inset(0 0 25% 0)';
  const anchor = actorAnchors[identity], scale = anchor.visibleHeight / 1000;
  const left = anchor.headX - 550 * scale, top = anchor.headTop - 100 * scale;
  const edgeY = (500 - top) / (1200 * scale) * 100;
  const lowerY = (600 - top) / (1200 * scale) * 100;
  if (identity === 'defense') {
    const edgeX = (76 - left) / (1100 * scale) * 100;
    return `polygon(0 0,100% 0,100% ${lowerY}%,${edgeX}% ${lowerY}%,${edgeX}% ${edgeY}%,0 ${edgeY}%)`;
  }
  const edgeX = (1605 - left) / (1100 * scale) * 100;
  return `polygon(0 0,100% 0,100% ${edgeY}%,${edgeX}% ${edgeY}%,${edgeX}% ${lowerY}%,0 ${lowerY}%)`;
}
