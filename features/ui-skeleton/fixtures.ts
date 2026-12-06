import type { Screen, PlaceId, SkeletonState } from './state';

export const screens: { id: Screen; title: string; caption: string }[] = [
  { id: 'entrance', title: '思辨法庭大门', caption: '选择案件' },
  { id: 'case-file', title: '案件卷宗', caption: '确认本案' },
  { id: 'hub', title: '案件大厅', caption: '案件地点' },
  { id: 'intake', title: '自主议题', caption: '议题与个人情况' },
  { id: 'stance', title: '探索立场', caption: '从不同角度出发' },
  { id: 'court', title: '交叉质询', caption: '让理由接受追问' },
  { id: 'investigation', title: '暂停调查', caption: '带着问题找材料' },
  { id: 'evidence-room', title: '证物管理室', caption: '选证、收集与搜索历史' },
  { id: 'deepening', title: '深化问题', caption: '重新界定所讨论的问题' },
  { id: 'verdict', title: '认知判决书', caption: '留下本场的发现' },
];
export const places = [
  { id: 'archive', number: '01', title: '研究档案馆', kind: '概念与研究', description: '把抽象的说法变成可以追问的问题。' },
  { id: 'witness', number: '02', title: '证人访谈室', kind: '经历与案例', description: '看看亲历者的经验，以及每种选择成立的条件。' },
  { id: 'counterexample', number: '03', title: '反例实验室', kind: '边界与例外', description: '寻找现有论点解释不了的情况。' },
  { id: 'forum', number: '04', title: '观点交流所', kind: '立场与价值', description: '比较“值得”背后不同的评价尺度。' },
] as const;

export const achievementPreviews = [
  ['发现者', '发现一个被忽略的前提'], ['求证者', '用真实材料说明论点边界'],
  ['自省者', '有理由地调整自己的主张'], ['开放思考者', '为未解决的问题保留空间'],
] as const;


export function getSearchGuide(state:SkeletonState,{target,directions:preparation=[]}:{target?:string;directions?:string[]}={}) {
  const directions: Record<typeof state.action, { prompt: string; keywords: string[]; place: PlaceId }> = {
    回应: { prompt: '寻找支持理由的材料，同时检查其适用条件。', keywords: ['研究训练 成长能力', '岗位学习 训练条件', '读研 机会成本'], place: 'archive' },
    追问: { prompt: '查清定义、判断标准或对方结论依赖的依据。', keywords: ['成长 定义 评价标准', '训练机制 证据来源', '学历收入 影响因素'], place: 'forum' },
    异议: { prompt: '寻找反例、遗漏前提和结论不能覆盖的情况。', keywords: ['读研收益 反例', '岗位培训 系统知识', '单一评价 适用边界'], place: 'counterexample' },
  };
  const direction=directions[state.action];
  const topic=state.deepenedQuestion??state.activeCase.question;
  const question=state.courtHasOpened?state.pendingQuestion.trim():'';
  const focus=question||target?.trim()||topic;
  const prepared=state.courtHasOpened?[]:preparation.filter(word=>word.trim());
  const keywords=[...new Set((prepared.length?[...prepared,topic]:[focus,topic]).map(word=>word.slice(0,160)))];
  if(state.activeCase.origin==='seed'&&!state.deepenedQuestion)keywords.push(...direction.keywords);
  const goal=question||(target?.trim()
    ? '核实「'+focus+'」的依据与适用范围。'
    : prepared[0]?'围绕「'+topic+'」，查清「'+prepared[0]+'」有哪些依据。':topic);
  return {...direction,topic,focus,goal,keywords};
}
