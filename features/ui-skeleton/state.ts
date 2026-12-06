export type Screen = 'entrance' | 'case-file' | 'intake' | 'hub' | 'stance' | 'court' | 'investigation' | 'evidence-room' | 'deepening' | 'verdict';
export type Side = 'pro' | 'con';
export type CourtAction = '回应' | '追问' | '异议';
export type DeepeningDecision = 'accept' | 'keep' | 'defer';
export type PlaceId = 'archive' | 'witness' | 'counterexample' | 'forum';
export type InvestigationMode = '快速调查' | '自主调查' | '深度调查';
export interface ClaimTarget { id: string; text: string }
export interface UIPosition { id: Side; name: string; label: string; summary: string }
export interface UICase {
  number: string; title: string; question: string; background: string; origin: 'seed' | 'custom';
  personalSituation: string; positions: UIPosition[]; openingTargets: Record<Side, ClaimTarget>;
}
export interface UIEvidence { id: string; title: string; type: string; summary: string; limit: string }
export type IntakeStatus = 'ready' | 'needs_clarification' | 'insufficient_material' | 'not_suitable' | 'service_error';
export interface TopicIntake {
  topic: string; personalSituation: string; clarification: string; status: IntakeStatus | null;
  positionA: string; positionB: string; reasonA: string; reasonB: string;
}
export type RoomTab = 'selected' | 'collected' | 'history';
export interface SearchRecord {
  id: string; at: string; origin: 'intake' | 'investigation'; topic: string; goal: string;
  keywords: string; place: PlaceId; mode: InvestigationMode;
  outcome: 'success' | 'empty' | 'error'; evidenceIds: string[];
}
export const mvpCase: UICase = {
  number: '02', title: '消失的三年', question: '本科毕业后，读研三年比工作三年更值得吗？',
  background: '同样是三年，有人走进实验室，有人走进职场。时间、收入、知识与成长放在同一张天平上，该怎样理解“值得”？',
  origin: 'seed', personalSituation: '',
  positions: [
    { id: 'pro', name: '正方', label: '支持继续读研', summary: '探索系统知识、科研训练与长期成长的价值，以及这些价值成立的条件。' },
    { id: 'con', name: '反方', label: '支持先去工作', summary: '探索实践经验、收入与职业信息的价值，同时检视读研的机会成本。' },
  ],
  openingTargets: {
    pro: { id: 'opening-con', text: '三年也意味着放弃三年的收入与工作经验。你认为研究生阶段带来的哪些成长，足以让这笔投入值得？' },
    con: { id: 'opening-pro', text: '工作确实能积累经验。但如果某类能力需要长期、系统的训练，直接工作能提供同样的机会吗？' },
  },
};
export const mvpEvidence: UIEvidence[] = [
  { id: 'evidence-1', title: '一份三年时间账本', type: '情境示例', summary: '把学费、生活成本、收入与时间投入放在同一张比较表中。这里仅展示证物卡结构。', limit: '成本比较还不能替代对个人目标的讨论。' },
  { id: 'evidence-2', title: '同一种成长，不同的路径', type: '情境示例', summary: '比较研究训练和岗位实践分别提供了哪些学习机会。这里不包含真实研究或访谈。', limit: '需要具体说明专业、岗位和训练条件。' },
  { id: 'evidence-3', title: '“值得”的尺度', type: '观点示例', summary: '收入、兴趣、职业门槛与长期选择可能对应不同的评价标准。', limit: '评价标准需要由讨论者自己澄清。' },
];
export interface DeepeningProposal { id: string; question: string; reason: string; basis: string; nextClaim: ClaimTarget }
export interface DemoScene {
  id: string; title: string; description: string; action: CourtAction; text: string; target: ClaimTarget;
  evidenceId: string | null; reply: string;
  reversal: { reason: string; concession: string } | null; deepening: DeepeningProposal | null;
}
export interface PreviewMessage {
  id: string; text: string; action: CourtAction; target: ClaimTarget; evidenceId: string | null;
  deepened: boolean; source: 'free-input' | 'scripted-demo';
  opponentReply?: string;
}
export interface ClaimEdit {
  messageId: string;
  kind: 'revise' | 'withdraw' | 'defer';
  before: string;
  after: string;
  reason: string;
  afterMessages: number;
}
export interface ReversalEvent {
  id: string; messageId: string; target: ClaimTarget; reason: string; concession: string;
  evidenceId: string | null; deepened: boolean; source: 'scripted-demo';
}
export type PendingDeepening = DeepeningProposal & { messageId: string };
export type DeepeningRecord = PendingDeepening & { decision: DeepeningDecision };
export interface SkeletonState {
  activeCase: UICase; hasSession: boolean; intake: TopicIntake; evidenceCards: UIEvidence[];
  searchHistory: SearchRecord[]; room: { tab: RoomTab; recordId: string | null; cardId: string | null };
  evidenceNotes: Record<string, string>;
  courtHasOpened: boolean; closed: boolean; round: number; pendingQuestion: string;
  seenEvidenceIds: string[]; dialogueRead: boolean;
  claimEdits: ClaimEdit[];
  screen: Screen; side: Side | null; initialThought: string; draft: string; action: CourtAction; courtSpeaker: 'player' | 'opponent';
  target: ClaimTarget; composing: boolean; collectedIds: string[]; selectedEvidenceId: string | null;
  messages: PreviewMessage[]; draftScene: DemoScene | null; playedSceneIds: string[]; reply: string | null;
  reversals: ReversalEvent[]; activeReversalId: string | null;
  pendingDeepening: PendingDeepening | null; deepeningRecords: DeepeningRecord[];
  deepenedQuestion: string | null; deepeningStance: string; finalThought: string;
  research: { goal: string; keywords: string; place: PlaceId; mode: InvestigationMode; dialog: 'query' | 'results' | null; selectedId: string | null; currentRecordId: string | null };
}
export const initialState: SkeletonState = {
  activeCase: mvpCase, hasSession: false, evidenceCards: mvpEvidence, searchHistory: [],
  room: { tab: 'collected', recordId: null, cardId: null }, evidenceNotes: {},
  courtHasOpened: false, closed: false, round: 0, pendingQuestion: '',
  seenEvidenceIds: [], dialogueRead: false, claimEdits: [],
  intake: { topic: '', personalSituation: '', clarification: '', status: null, positionA: '支持这项主张或路径', positionB: '质疑这项主张或比较其他路径', reasonA: '从可能的收益与成立条件出发，说明为什么值得考虑。', reasonB: '从代价、适用边界与其他选择出发，检视何时需要调整。' },
  screen: 'entrance', side: null, initialThought: '', draft: '', action: '回应', courtSpeaker: 'opponent',
  target: { id: 'claim-opening', text: '三年的投入与成长，应该怎样比较？' },
  composing: false, collectedIds: [], selectedEvidenceId: null, messages: [],
  draftScene: null, playedSceneIds: [], reply: null, reversals: [], activeReversalId: null,
  pendingDeepening: null, deepeningRecords: [], deepenedQuestion: null,
  deepeningStance: '按职业目标比较', finalThought: '',
  research: { goal: '', keywords: '', place: 'archive', mode: '自主调查', dialog: null, selectedId: null, currentRecordId: null },
};
export type SkeletonEvent =
  | { type: 'intake-field'; name: Exclude<keyof TopicIntake, 'status'>; value: string }
  | { type: 'preview-intake'; status: IntakeStatus }
  | { type: 'confirm-intake'; at: string }
  | { type: 'prepare-mvp' }
  | { type: 'open-room' }
  | { type: 'room-tab'; tab: RoomTab }
  | { type: 'room-read'; recordId?: string; cardId: string | null }
  | { type: 'evidence-note'; id: string; value: string }
  | { type: 'edit-claim'; messageId: string; kind: ClaimEdit['kind']; text: string; reason: string }
  | { type: 'close-room' }
  | { type: 'pause-to-investigate'; goal: string; keywords: string; place: PlaceId }
  | { type: 'search'; outcome: SearchRecord['outcome']; at: string }
  | { type: 'uncollect'; id: string }
  | { type: 'restore-state'; state: SkeletonState }
  | { type: 'court-speaker'; speaker: 'player' | 'opponent' }
  | { type: 'read-dialogue' }
  | { type: 'navigate'; screen: Screen }
  | { type: 'side'; side: Side }
  | { type: 'initial-thought' | 'draft' | 'final-thought' | 'deepening-stance'; value: string }
  | { type: 'compose'; action?: CourtAction }
  | { type: 'close-compose' }
  | { type: 'collect'; id: string }
  | { type: 'select-evidence'; id: string | null }
  | { type: 'research'; patch: Partial<SkeletonState['research']> }
  | { type: 'load-demo'; scene: DemoScene }
  | { type: 'acknowledge-reversal'; viewDeepening?: boolean }
  | { type: 'decide-deepening'; decision: DeepeningDecision }
  | { type: 'start'; target?: ClaimTarget }
  | { type: 'submit' };

function navigate(state: SkeletonState, screen: Screen): SkeletonState {
  const from = state.screen;
  if (from === 'entrance' && screen === 'case-file' || from === 'case-file' && screen === 'entrance' || from === 'intake' && screen === 'entrance') {
    return { ...state, screen };
  }
  if (from === 'hub') {
    if (screen === 'court') {
      return { ...state, screen: state.closed ? 'verdict' : state.courtHasOpened ? 'court' : 'stance', seenEvidenceIds: state.collectedIds };
    }
    if (screen === 'investigation' || screen === 'evidence-room') return { ...state, screen };
  }
  if (screen === 'hub' && ['stance', 'court', 'deepening', 'investigation', 'evidence-room', 'verdict'].includes(from)) {
    return { ...state, screen, dialogueRead: from === 'court' || from === 'deepening' ? true : state.dialogueRead };
  }
  if (screen === 'verdict' && state.courtHasOpened && ['court', 'deepening', 'hub'].includes(from)) return { ...state, screen, closed: true };
  if (from === 'court' && screen === 'deepening' && state.pendingDeepening && !state.activeReversalId) return { ...state, screen };
  if (from === 'deepening' && screen === 'court') return { ...state, screen };
  return state;
}

export function skeletonReducer(state: SkeletonState, event: SkeletonEvent): SkeletonState {
  switch (event.type) {
    case 'restore-state': return event.state;
    case 'court-speaker': return { ...state, courtSpeaker: event.speaker, dialogueRead: true };
    case 'read-dialogue': return state.dialogueRead ? state : { ...state, dialogueRead: true };
    case 'intake-field': return { ...state, intake: { ...state.intake, [event.name]: event.value, status: ['topic', 'personalSituation', 'clarification'].includes(event.name) ? null : state.intake.status } };
    case 'preview-intake': return state.intake.topic.trim() ? { ...state, intake: { ...state.intake, status: event.status } } : state;
    case 'confirm-intake': {
      const intake = state.intake;
      if (intake.status !== 'ready' || !intake.topic.trim() || !intake.positionA.trim() || !intake.positionB.trim()) return state;
      const question = intake.topic.trim();
      const evidenceCards = ['收益与条件', '代价与反例', '个人情况与适用范围'].map((title, i) => ({
        id: `custom-${i + 1}`, title: `${title} · 卡片结构`, type: '结构占位',
        summary: `围绕“${question}”预留的${title}材料区。这里没有实际知乎内容，不能作为事实依据。`,
        limit: '待真实检索后填写来源、摘要与支持范围；当前仅用于走通收录与选证。',
      }));
      const activeCase: UICase = {
        number: 'FREE', title: '我的议题', question, origin: 'custom', personalSituation: intake.personalSituation.trim(),
        background: intake.clarification.trim() || '这是你提出的讨论。当前为本地流程预览，双方观点结构由你编辑确认，尚未经知乎检索或AI分析。',
        positions: [
          { id: 'pro', name: '立场 A', label: intake.positionA.trim(), summary: intake.reasonA.trim() },
          { id: 'con', name: '立场 B', label: intake.positionB.trim(), summary: intake.reasonB.trim() },
        ],
        openingTargets: {
          pro: { id: 'custom-opening-b', text: `关于“${question}”，你愿意先说明支持“${intake.positionA.trim()}”的条件与理由吗？${intake.personalSituation.trim() ? '也请结合你补充的个人情况。' : ''}` },
          con: { id: 'custom-opening-a', text: `关于“${question}”，你为什么倾向于“${intake.positionB.trim()}”？哪些条件会影响你的选择？${intake.personalSituation.trim() ? '也请结合你补充的个人情况。' : ''}` },
        },
      };
      return { ...initialState, screen: 'hub', hasSession: true, activeCase, intake, evidenceCards,
        searchHistory: [{ id: 'search-1', at: event.at, origin: 'intake', topic: question, goal: '开庭准备流程预览', keywords: question, place: 'forum', mode: '快速调查', outcome: 'success', evidenceIds: evidenceCards.map(card => card.id) }],
      };
    }
    case 'prepare-mvp': return state.screen === 'case-file' ? { ...initialState, intake: state.intake, hasSession: true, screen: 'hub' } : state;
    case 'open-room': return navigate(state, 'evidence-room');
    case 'room-tab': return { ...state, room: { ...state.room, tab: event.tab } };
    case 'room-read': return { ...state, room: { tab: state.room.tab, recordId: event.recordId ?? state.room.recordId, cardId: event.cardId } };
    case 'evidence-note': return state.evidenceCards.some(card => card.id === event.id) ? { ...state, evidenceNotes: { ...state.evidenceNotes, [event.id]: event.value } } : state;
    case 'edit-claim': {
      const message = state.messages.find(item => item.id === event.messageId);
      if (state.screen !== 'court' || state.closed || message?.source !== 'free-input' || message.action === '追问') return state;
      const last = state.claimEdits.findLast(edit => edit.messageId === message.id);
      if (last?.kind === 'withdraw' || (last?.kind === 'defer' && event.kind === 'defer')) return state;
      const before = last?.after || message.text;
      const after = event.kind === 'revise' ? event.text.trim() : '';
      if (event.kind === 'revise' && (!after || (before === after && last?.kind !== 'defer'))) return state;
      return { ...state, claimEdits: [...state.claimEdits, { messageId: message.id, kind: event.kind, before, after, reason: event.reason.trim(), afterMessages: state.messages.length }] };
    }
    case 'close-room': return state.screen === 'evidence-room' ? navigate(state, 'hub') : state;
    case 'pause-to-investigate': {
      if (state.screen !== 'court') return state;
      const keepResearch = Boolean(state.research.currentRecordId || state.research.goal || state.research.keywords);
      return {
        ...navigate(state, 'hub'), pendingQuestion: event.goal,
        research: keepResearch ? state.research : { ...state.research, goal: event.goal, keywords: event.keywords, place: event.place },
      };
    }
    case 'search': {
      if (state.screen !== 'investigation' || state.closed) return state;
      const record: SearchRecord = {
        id: `search-${state.searchHistory.length + 1}`, at: event.at, origin: 'investigation', topic: state.deepenedQuestion ?? state.activeCase.question,
        goal: state.research.goal, keywords: state.research.keywords, place: state.research.place, mode: state.research.mode,
        outcome: event.outcome, evidenceIds: event.outcome === 'success' ? state.evidenceCards.map(card => card.id) : [],
      };
      return { ...state, searchHistory: [...state.searchHistory, record], research: { ...state.research, dialog: 'results', currentRecordId: record.id, selectedId: record.evidenceIds[0] ?? null } };
    }
    case 'uncollect': return { ...state, collectedIds: state.collectedIds.filter(id => id !== event.id), selectedEvidenceId: state.selectedEvidenceId === event.id ? null : state.selectedEvidenceId, draftScene: state.selectedEvidenceId === event.id ? null : state.draftScene };
    case 'navigate': return navigate(state, event.screen);
    case 'side': return state.screen === 'stance' ? { ...state, side: event.side } : state;
    case 'initial-thought': return { ...state, initialThought: event.value };
    case 'draft': return { ...state, draft: event.value, draftScene: null };
    case 'final-thought': return { ...state, finalThought: event.value };
    case 'deepening-stance': return { ...state, deepeningStance: event.value };
    case 'compose': return { ...state, composing: true, action: event.action ?? state.action, draftScene: event.action && event.action !== state.action ? null : state.draftScene };
    case 'close-compose': return { ...state, composing: false };
    case 'collect': return state.closed || state.collectedIds.includes(event.id) || !state.evidenceCards.some(card => card.id === event.id) ? state : { ...state, collectedIds: [...state.collectedIds, event.id] };
    case 'select-evidence': return state.closed ? state : {
      ...state, selectedEvidenceId: event.id && state.collectedIds.includes(event.id) ? event.id : null,
      draftScene: event.id === state.selectedEvidenceId ? state.draftScene : null,
    };
    case 'research': return { ...state, research: { ...state.research, ...event.patch } };
    case 'start':
      if (state.screen !== 'stance' || !state.side || state.courtHasOpened) return state;
      return { ...state, courtHasOpened: true, round: 1, screen: 'court', target: event.target ?? state.activeCase.openingTargets[state.side] };
    case 'load-demo':
      if (state.screen !== 'court' || state.activeCase.origin === 'custom' || state.deepenedQuestion || state.playedSceneIds.includes(event.scene.id) || state.reversals.some(item => item.target.id === event.scene.target.id) || (event.scene.evidenceId && !state.collectedIds.includes(event.scene.evidenceId))) return state;
      return { ...state, action: event.scene.action, target: event.scene.target, draft: event.scene.text, selectedEvidenceId: event.scene.evidenceId, draftScene: event.scene, composing: true, reply: null, courtSpeaker: 'opponent', dialogueRead: true };
    case 'submit': {
      if (state.screen !== 'court' || state.closed || !state.draft.trim()) return state;
      const scene = state.draftScene;
      const message: PreviewMessage = {
        id: `message-${state.messages.length + 1}`, text: state.draft.trim(), action: state.action,
        target: state.target, evidenceId: state.selectedEvidenceId,
        deepened: Boolean(state.deepenedQuestion), source: scene ? 'scripted-demo' : 'free-input', ...(scene ? { opponentReply: scene.reply } : {}),
      };
      const reversal: ReversalEvent | null = scene?.reversal ? {
        id: `reversal-${message.id}`, messageId: message.id, target: message.target,
        reason: scene.reversal.reason, concession: scene.reversal.concession,
        evidenceId: message.evidenceId, deepened: message.deepened, source: 'scripted-demo',
      } : null;
      const newProposal = scene?.deepening;
      const pendingDeepening = newProposal && !state.deepeningRecords.some(record => record.id === newProposal.id) && !state.pendingDeepening
        ? { ...newProposal, messageId: message.id } : state.pendingDeepening;
      return {
        ...state, screen: 'court', composing: false, draft: '', selectedEvidenceId: null, draftScene: null,
        pendingQuestion: '', dialogueRead: false,
        messages: [...state.messages, message], reply: scene?.reply ?? null, courtSpeaker: scene ? 'opponent' : 'player',
        reversals: reversal ? [...state.reversals, reversal] : state.reversals,
        activeReversalId: reversal?.id ?? state.activeReversalId, pendingDeepening,
        playedSceneIds: scene ? [...state.playedSceneIds, scene.id] : state.playedSceneIds,
      };
    }
    case 'acknowledge-reversal': return state.screen === 'court' && state.activeReversalId ? { ...state, activeReversalId: null, screen: event.viewDeepening && state.pendingDeepening ? 'deepening' : 'court' } : state;
    case 'decide-deepening': {
      const proposal = state.pendingDeepening;
      if (!proposal || state.closed || state.activeReversalId || !['court', 'deepening'].includes(state.screen) || (event.decision === 'accept' && state.draft.trim())) return state;
      return {
        ...state, screen: 'court', pendingDeepening: null,
        deepeningRecords: [...state.deepeningRecords, { ...proposal, decision: event.decision }],
        deepenedQuestion: event.decision === 'accept' ? proposal.question : state.deepenedQuestion,
        target: event.decision === 'accept' ? proposal.nextClaim : state.target,
        reply: event.decision === 'accept' ? null : state.reply,
        round: event.decision === 'accept' ? state.round + 1 : state.round,
        pendingQuestion: event.decision === 'accept' ? '' : state.pendingQuestion,
        dialogueRead: event.decision === 'accept' ? false : state.dialogueRead,
        courtSpeaker: event.decision === 'accept' ? 'opponent' : state.courtSpeaker,
      };
    }
  }
}
