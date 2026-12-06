type AssetKind = 'scene' | 'portrait' | 'paper' | 'effect' | 'cover' | 'evidence' | 'foreground';
type PortraitGeometry = { width: number; height: number; bounds: [number, number, number, number] };
export type AssetSpec = { src: string | null; label: string; kind: AssetKind; geometry?: PortraitGeometry };

const asset = (kind: AssetKind, label: string, src: string | null): AssetSpec => ({ kind, label, src });
const background = (file: string, label: string) => asset('scene', label, `/assets/backgrounds/${file}.png`);
const effect = (file: string, label: string) => asset('effect', label, `/assets/effects/${file}.png`);
const portrait = (file: string, label: string, width: number, height: number, bounds: PortraitGeometry['bounds']): AssetSpec => ({
  ...asset('portrait', label, `/assets/characters/${file}.png`), geometry: { width, height, bounds },
});

export const skeletonAssets = {
  titleBackdrop: background('archive', '门前背景'),
  gateLeftLeaf: asset('foreground', '大门左门扉', null),
  gateRightLeaf: asset('foreground', '大门右门扉', null),
  gateLock: asset('foreground', '大门中央门锁', null),
  dossierSeal: asset('foreground', '卷宗确认印章', null),
  caseCover: asset('cover', '消失的三年 卷宗封面', null),
  caseHall: background('case-hall', '案件大厅'),
  hallInterior: asset('scene', 'Hall V3 内部主厅', '/assets/hall-v3/01案件大厅最最新.webp'),
  notebookPaper: asset('paper', 'Hall V3.1 新版本案手记羊皮纸', '/assets/hall-v31/case-notebook-v2.webp'),
  hubInvestigation: asset('foreground', '调查入口覆盖图', null),
  hubCourt: asset('foreground', '法庭入口覆盖图', null),
  hubEvidenceRoom: asset('foreground', '证物室入口覆盖图', null),
  courtNotebook: asset('paper', '本案手记', null),
  courtroom: asset('scene', 'V3 无桌法庭底图', '/assets/court-v3/background.webp'),
  courtroomForeground: asset('foreground', '法庭前景', null),
  investigationHall: background('investigation-hall', '调查资料板'),
  archive: background('archive', '研究档案馆'),
  witness: background('witness-room', '证人访谈室'),
  counterexample: background('counterexample', '反例实验室'),
  forum: background('forum', '观点交流所'),
  evidenceRoom: background('archive', '证物管理室临时背景'),
  evidencePaper: asset('paper', '证物与卷宗纸面', '/assets/ui/evidence-paper.png'),
  evidenceTime: asset('evidence', '时间账本', null),
  evidenceGrowth: asset('evidence', '成长路径笔记', null),
  evidenceValues: asset('evidence', '评价尺度卡', null),
  verdictPaper: asset('paper', '认知判决书纸面', '/assets/backgrounds/verdict-document.png'),
  prosecutionNeutral: portrait('prosecution/neutral', '刘看山检察官 · 默认', 1024, 1536, [150, 111, 1006, 1506]),
  defenseNeutral: portrait('defense/neutral', '刘看山律师 · 默认', 1024, 1536, [0, 118, 1006, 1506]),
  judgeNeutral: portrait('judge/neutral', '刘看山法官 · 默认', 1024, 1536, [0, 19, 990, 1506]),
  judgeListening: portrait('judge/listening', '刘看山法官 · 平静聆听', 512, 1024, [141, 277, 381, 756]),
  judgeGavel: portrait('judge/gavel', '刘看山法官 · 愉快敲槌', 512, 1024, [117, 278, 395, 754]),
  judgeSurprised: portrait('judge/surprised', '刘看山法官 · 惊讶捂嘴', 512, 1024, [128, 267, 387, 754]),
  prosecutionCounterattack: portrait('prosecution/counterattack', '刘看山检察官 · 反击', 1122, 1402, [73, 17, 1084, 1382]),
  prosecutionThoughtful: portrait('prosecution/thoughtful', '刘看山检察官 · 沉思', 1122, 1402, [129, 21, 1094, 1386]),
  prosecutionAcknowledging: portrait('prosecution/acknowledging', '刘看山检察官 · 羞愧认可', 1122, 1402, [33, 30, 1066, 1372]),
  prosecutionConfident: portrait('prosecution/confident', '刘看山检察官 · 自信陈述', 1122, 1402, [73, 17, 1092, 1378]),
  prosecutionSurprised: portrait('prosecution/surprised', '刘看山检察官 · 震惊', 1122, 1402, [55, 15, 1092, 1384]),
  defenseDowncast: portrait('defense/downcast', '刘看山律师 · 失落', 1086, 1448, [66, 71, 1027, 1418]),
  defenseObjection: portrait('defense/objection', '刘看山律师 · 异议', 1086, 1448, [25, 71, 1054, 1416]),
  defenseThoughtful: portrait('defense/thoughtful', '刘看山律师 · 思考', 1086, 1448, [98, 49, 1068, 1418]),
  defenseConfident: portrait('defense/confident', '刘看山律师 · 自信', 1086, 1448, [0, 47, 1035, 1416]),
  defenseSurprised: portrait('defense/surprised', '刘看山律师 · 震惊', 1086, 1448, [107, 80, 1021, 1415]),
  objectionEffect: effect('objection', '提出异议'),
  pressEffect: effect('press', '追问论点'),
  presentEffect: effect('present', '随行动出示证物'),
  reversalEffect: effect('reversal', '逆转突破'),
};

export type AssetName = keyof typeof skeletonAssets;
export const evidenceAssets: Record<string, AssetName> = {
  'evidence-1': 'evidenceTime', 'evidence-2': 'evidenceGrowth', 'evidence-3': 'evidenceValues',
  'custom-1': 'evidenceTime', 'custom-2': 'evidenceGrowth', 'custom-3': 'evidenceValues',
};

// 固定席位只用于本地演示。角色身份与正反方立场独立，旧「闻砚」身份待团队确认。
export const courtCast = {
  player: { name: '刘看山律师', neutral: 'defenseNeutral' },
  opponent: { name: '刘看山检察官', neutral: 'prosecutionNeutral', concession: 'prosecutionAcknowledging' },
  judge: { name: '刘看山法官', neutral: 'judgeNeutral' },
} as const;
