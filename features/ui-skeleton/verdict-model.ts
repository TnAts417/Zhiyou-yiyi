import type { Card, Claim, Game, Line } from '../../types';
import { targetText } from '../../lib/game';
import type { SkeletonState } from './state';
import { achievementPreviews } from './fixtures';

export type PresentedEvidenceEntry = {
  lineIndex: number;
  topic: string;
  round: number;
  action: string;
  targetText: string;
  explanation: string;
  cards: Card[];
  unverified: boolean;
};

export type OpenQuestionItem = {
  text: string;
  tag?: string;
};

export type AchievementEntry = {
  title: string;
  description: string;
  earned: boolean;
  reason: string | null;
  round: number | null;
};

function dedupeTexts(items: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const clean = raw?.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

/**
 * Pure presentation projection for Verdict V2.0.
 * Performs display-layer deduplication, empty-state consolidation, and honest counting
 * without mutating game records or fabricating discoveries/achievements.
 */
export function buildVerdictModel(state: SkeletonState, game: Game | null) {
  const current = state.activeCase;
  const originalQuestion = current.question.trim();
  const currentQuestion = (state.deepenedQuestion ?? current.question).trim();
  const questionChanged = Boolean(state.deepenedQuestion && currentQuestion !== originalQuestion);

  const firstSide: '正方' | '反方' | null =
    game?.firstSide ?? (state.side === 'pro' ? '正方' : state.side === 'con' ? '反方' : null);
  const currentSide: '正方' | '反方' | null = game?.side ?? firstSide;
  const chosenPosition = current.positions.find(p => p.id === (firstSide === '反方' ? 'con' : 'pro')) ?? null;

  const initialThought = state.initialThought.trim();
  const finalThought = (game?.finalView ?? state.finalThought ?? '').trim();
  const conceded = Boolean(game?.conceded);

  const verdict = game?.verdict;
  const modeRaw = verdict?.mode?.trim() ?? '';
  const isDemoOrFallback =
    !modeRaw || /演示|模拟|默认|本地|demo|fallback/i.test(modeRaw);
  const sourceColophon = conceded ? '庭审探索卷宗 · 认输归档' : '庭审探索卷宗 · 已归档';

  // Chapter 2: Cognitive Findings (deduplicated display projection)
  const earlyClose = state.messages.length === 0;
  const openingLine: Line | undefined = game?.lines.find(l => l.speaker === 'opponent');
  const openingStatement = openingLine?.text?.trim() ?? '';

  const challengedTargets = dedupeTexts(state.messages.map(m => m.target.text)).filter(
    text => text !== openingStatement,
  );

  const rawReplies = state.messages.flatMap(m => (m.opponentReply ? [m.opponentReply] : []));
  if (state.reply) rawReplies.push(state.reply);
  const followUpReplies = dedupeTexts(rawReplies).filter(text => text !== openingStatement);

  const commonGround = dedupeTexts(verdict?.commonGround ?? []);
  const conditionalConclusions = dedupeTexts(verdict?.conditionalConclusions ?? []);
  const disagreements = dedupeTexts(verdict?.disagreements ?? []);

  const opponentClaimChanges: Claim[] = (game?.claims ?? []).filter(
    claim => claim.owner === 'opponent' && claim.status !== '有效',
  );
  const playerClaimEdits = state.claimEdits;
  const hasAnyClaimChanges = opponentClaimChanges.length > 0 || playerClaimEdits.length > 0;

  // Deduplicate open questions by exact trimmed text while preserving distinct source tags
  const openQuestionItems: OpenQuestionItem[] = [];
  const seenQuestions = new Set<string>();
  const pushQuestion = (text: string | null | undefined, tag?: string) => {
    const clean = text?.trim();
    if (!clean || seenQuestions.has(clean)) return;
    seenQuestions.add(clean);
    const resolvedTag = tag ?? (openingStatement && openingStatement.includes(clean) ? '开庭遗留追问' : undefined);
    openQuestionItems.push({ text: clean, tag: resolvedTag });
  };
  for (const q of verdict?.openQuestions ?? []) pushQuestion(q);
  if (state.pendingQuestion) pushQuestion(state.pendingQuestion, '待查证');
  for (const record of state.deepeningRecords.filter(r => r.decision === 'defer')) {
    pushQuestion(record.question, '已搁置');
  }
  if (state.pendingDeepening) pushQuestion(state.pendingDeepening.question, '待深化');

  const isSparseFindings =
    earlyClose ||
    (challengedTargets.length === 0 &&
      followUpReplies.length === 0 &&
      commonGround.length === 0 &&
      conditionalConclusions.length === 0 &&
      disagreements.length === 0 &&
      !hasAnyClaimChanges &&
      state.reversals.length === 0);

  // Chapter 3: Archival Records & Achievements
  const presentedEvidence: PresentedEvidenceEntry[] = [];
  if (game) {
    game.lines.forEach((line, lineIndex) => {
      if (!line.cardIds?.length) return;
      const cards = line.evidence?.cards ?? game.cards.filter(card => line.cardIds?.includes(card.id));
      const originalTarget =
        line.evidence?.target.text ?? (line.target ? targetText(game, line.target) : '原记录未注明');
      const unverified = Boolean(game.verdict?.unverifiedEvidence?.includes(lineIndex));
      presentedEvidence.push({
        lineIndex,
        topic: line.topic,
        round: line.round,
        action: line.action ?? '陈述',
        targetText: originalTarget,
        explanation: line.evidence?.explanation ?? line.text,
        cards,
        unverified,
      });
    });
  }

  const achievements: AchievementEntry[] = achievementPreviews.map(([title, description]) => {
    const found = game?.events.find(event => event.name === title);
    return {
      title,
      description,
      earned: Boolean(found),
      reason: found?.reason ?? null,
      round: found?.round ?? null,
    };
  });
  const earnedCount = achievements.filter(a => a.earned).length;

  const deepeningCount = state.deepeningRecords.length + (state.pendingDeepening ? 1 : 0);
  const totalRecords =
    presentedEvidence.length + state.messages.length + state.reversals.length + deepeningCount;

  return {
    caseNumber: current.number,
    caseTitle: current.title,
    positions: current.positions,
    personalSituation: current.personalSituation.trim(),
    originalQuestion,
    currentQuestion,
    questionChanged,
    firstSide,
    currentSide,
    chosenPosition,
    initialThought,
    finalThought,
    conceded,
    summary: verdict?.summary?.trim() ?? '',
    sourceColophon,
    isDemoOrFallback,
    earlyClose,
    isSparseFindings,
    openingStatement,
    challengedTargets,
    followUpReplies,
    commonGround,
    conditionalConclusions,
    disagreements,
    opponentClaimChanges,
    playerClaimEdits,
    hasAnyClaimChanges,
    openQuestionItems,
    presentedEvidence,
    messages: state.messages,
    reversals: state.reversals,
    deepeningRecords: state.deepeningRecords,
    pendingDeepening: state.pendingDeepening,
    deepeningCount,
    totalRecords,
    achievements,
    earnedCount,
  };
}
