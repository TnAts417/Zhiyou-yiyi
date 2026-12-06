import { z } from 'zod';
import type { SkeletonState } from '../../features/ui-skeleton/state';

export const SESSION_KEY = 'zhiyou-ui-session-v1';
const side = z.enum(['pro', 'con']);
const action = z.enum(['回应', '追问', '异议']);
const place = z.enum(['archive', 'witness', 'counterexample', 'forum']);
const mode = z.enum(['快速调查', '自主调查', '深度调查']);
const target = z.object({ id: z.string(), text: z.string() });
const position = z.object({ id: side, name: z.string(), label: z.string(), summary: z.string() });
const breakthrough = z.object({ reason: z.string(), concession: z.string() });
const deepening = z.object({ id: z.string(), question: z.string(), reason: z.string(), basis: z.string(), nextClaim: target });
const scene = z.object({
  id: z.string(), title: z.string(), description: z.string(), action, text: z.string(), target,
  evidenceId: z.string().nullable(), reply: z.string(), reversal: breakthrough.nullable(), deepening: deepening.nullable(),
});
const pendingDeepening = deepening.extend({ messageId: z.string() });

// 仅在localStorage读取边界校验；内部状态继续使用普通reducer和TypeScript类型。
const legacyState = z.object({
  activeCase: z.object({
    number: z.string(), title: z.string(), question: z.string(), background: z.string(),
    origin: z.enum(['seed', 'custom']), personalSituation: z.string(), positions: z.array(position).length(2),
    openingTargets: z.object({ pro: target, con: target }),
  }),
  hasSession: z.boolean(),
  intake: z.object({
    topic: z.string(), personalSituation: z.string(), clarification: z.string(),
    status: z.enum(['ready', 'needs_clarification', 'insufficient_material', 'not_suitable', 'service_error']).nullable(),
    positionA: z.string(), positionB: z.string(), reasonA: z.string(), reasonB: z.string(),
  }),
  evidenceCards: z.array(z.object({ id: z.string(), title: z.string(), type: z.string(), summary: z.string(), limit: z.string() })),
  searchHistory: z.array(z.object({
    id: z.string(), at: z.string(), origin: z.enum(['intake', 'investigation']), topic: z.string(),
    goal: z.string(), keywords: z.string(), place, mode, outcome: z.enum(['success', 'empty', 'error']), evidenceIds: z.array(z.string()),
  })),
  room: z.object({ from: z.enum(['court', 'investigation']), tab: z.enum(['selected', 'collected', 'history']) }),
  screen: z.enum(['lobby', 'intake', 'stance', 'court', 'investigation', 'evidence-room', 'deepening', 'verdict']),
  side: side.nullable(), initialThought: z.string(), draft: z.string(), action,
  courtSpeaker: z.enum(['player', 'opponent']).default('opponent'), target, composing: z.boolean(),
  collectedIds: z.array(z.string()), selectedEvidenceId: z.string().nullable(),
  messages: z.array(z.object({
    id: z.string(), text: z.string(), action, target, evidenceId: z.string().nullable(), deepened: z.boolean(), source: z.enum(['free-input', 'scripted-demo']), opponentReply: z.string().optional(),
  })),
  draftScene: scene.nullable(), playedSceneIds: z.array(z.string()), reply: z.string().nullable(),
  reversals: z.array(z.object({
    id: z.string(), messageId: z.string(), target, reason: z.string(), concession: z.string(), evidenceId: z.string().nullable(),
    deepened: z.boolean(), source: z.literal('scripted-demo'),
  })),
  activeReversalId: z.string().nullable(), pendingDeepening: pendingDeepening.nullable(),
  deepeningRecords: z.array(pendingDeepening.extend({ decision: z.enum(['accept', 'keep', 'defer']) })),
  deepenedQuestion: z.string().nullable(), deepeningStance: z.string(), finalThought: z.string(),
  research: z.object({ goal: z.string(), keywords: z.string(), place, mode, dialog: z.enum(['query', 'results']).nullable(), selectedId: z.string().nullable(), currentRecordId: z.string().nullable() }),
});
const currentState = legacyState.extend({
  screen: z.enum(['entrance', 'case-file', 'intake', 'hub', 'stance', 'court', 'investigation', 'evidence-room', 'deepening', 'verdict']),
  room: z.object({ tab: z.enum(['selected', 'collected', 'history']), recordId: z.string().nullable(), cardId: z.string().nullable() }),
  evidenceNotes: z.record(z.string(), z.string()),
  courtHasOpened: z.boolean(),
  closed: z.boolean(),
  round: z.number().int().nonnegative(),
  pendingQuestion: z.string(),
  seenEvidenceIds: z.array(z.string()),
  dialogueRead: z.boolean(),
  claimEdits: z.array(z.object({ messageId: z.string(), kind: z.enum(['revise', 'withdraw', 'defer']), before: z.string(), after: z.string(), reason: z.string(), afterMessages: z.number() })).default([]),
});
const envelope = z.discriminatedUnion('version', [
  z.object({ version: z.literal(1), state: legacyState }),
  z.object({ version: z.literal(2), state: currentState }),
]);

export function encodeSession(state: SkeletonState): string {
  return JSON.stringify({ version: 2, state });
}
export function decodeSession(raw: string): SkeletonState | null {
  try {
    const result = envelope.safeParse(JSON.parse(raw));
    if (!result.success) return null;
    const state = result.data.version === 1 ? migrateSession(result.data.state) : result.data.state;
    if (state.activeReversalId && !state.reversals.some(event => event.id === state.activeReversalId && state.messages.some(message => message.id === event.messageId))) return null;
    if (state.courtHasOpened && (!state.hasSession || !state.side || state.round < 1)) return null;
    if (['hub', 'stance', 'court', 'investigation', 'evidence-room', 'deepening', 'verdict'].includes(state.screen) && !state.hasSession) return null;
    if (['court', 'deepening', 'verdict'].includes(state.screen) && !state.courtHasOpened) return null;
    if (state.closed && !state.courtHasOpened) return null;
    return state;
  } catch {
    return null;
  }
}

function migrateSession(old: z.infer<typeof legacyState>): SkeletonState {
  const courtHasOpened = old.hasSession && old.side !== null;
  const hasSession = old.hasSession || old.screen === 'stance';
  const screen = old.screen === 'lobby' || old.screen === 'intake' ? hasSession ? 'hub' : 'entrance' : old.screen;
  return {
    ...old, screen, hasSession, courtHasOpened, closed: old.screen === 'verdict' && courtHasOpened,
    round: courtHasOpened ? 1 + Number(Boolean(old.deepenedQuestion)) : 0,
    pendingQuestion: courtHasOpened && old.composing ? old.research.goal : '',
    room: { tab: old.room.tab, recordId: null, cardId: old.selectedEvidenceId },
    evidenceNotes: {}, seenEvidenceIds: old.collectedIds, dialogueRead: true, claimEdits: [],
  };
}
