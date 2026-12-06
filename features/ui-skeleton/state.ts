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
export interface DeepeningProposal { id: string; question: string; reason: string; basis: string; nextClaim: ClaimTarget; sourceText?:string; cardId?:string }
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
  evidenceId: string | null; deepened: boolean; source: 'scripted-demo' | 'court';
}
export type PendingDeepening = DeepeningProposal & { messageId: string };
export type DeepeningRecord = PendingDeepening & { decision: DeepeningDecision };
export interface SkeletonState {
  roomMode?:'browse'|'select'; roomCandidateId?:string|null;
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
  research: { goal: string; keywords: string; place: PlaceId; mode: InvestigationMode; dialog: 'query' | 'results' | 'interview' | null; selectedId: string | null; currentRecordId: string | null };
}
export const initialState: SkeletonState = {
  activeCase: mvpCase, hasSession: false, evidenceCards: [], searchHistory: [],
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
  | { type: 'open-room'; mode?:'browse'|'select' }
  | { type: 'room-candidate'; id:string|null }
  | { type: 'confirm-room' }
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
  | { type: 'close-compose' | 'compose-exited' }
  | { type: 'collect'; id: string }
  | { type: 'select-evidence'; id: string | null }
  | { type: 'research'; patch: Partial<SkeletonState['research']> }
  | { type: 'load-demo'; scene: DemoScene }
  | { type: 'show-reversal'; id:string }
  | { type: 'acknowledge-reversal'; viewDeepening?: boolean }
  | { type: 'decide-deepening'; decision: DeepeningDecision }
  | { type: 'start'; target?: ClaimTarget }
  | { type: 'submit' };
