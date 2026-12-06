import type { Screen, DemoScene, PlaceId, SkeletonState } from './state';
import { mvpCase, mvpEvidence } from './state';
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
export const casePreview = { ...mvpCase, deepenedQuestion: '面对不同的职业目标，我们需要怎样的成长路径？' };
export const positions = mvpCase.positions;
export const openingBySide = { pro: mvpCase.openingTargets.pro.text, con: mvpCase.openingTargets.con.text };
export const places = [
  { id: 'archive', number: '01', title: '研究档案馆', kind: '概念与研究', description: '把抽象的说法变成可以追问的问题。' },
  { id: 'witness', number: '02', title: '证人访谈室', kind: '经历与案例', description: '看看亲历者的经验，以及每种选择成立的条件。' },
  { id: 'counterexample', number: '03', title: '反例实验室', kind: '边界与例外', description: '寻找现有论点解释不了的情况。' },
  { id: 'forum', number: '04', title: '观点交流所', kind: '立场与价值', description: '比较“值得”背后不同的评价尺度。' },
] as const;
export const evidencePreviews = mvpEvidence;
export const achievementPreviews = [
  ['发现者', '发现一个被忽略的前提'], ['求证者', '用真实材料说明论点边界'],
  ['自省者', '有理由地调整自己的主张'], ['开放思考者', '为未解决的问题保留空间'],
] as const;


export const openingTargets = {
  pro: { id: 'opening-con', text: openingBySide.pro },
  con: { id: 'opening-pro', text: openingBySide.con },
};
const incomeClaim = { id: 'demo-income', text: '只要三年工资更高，工作就一定比读研更值得。' };
const trainingClaim = { id: 'demo-training', text: '系统训练只可能来自研究生教育，工作无法提供同类机会。' };
const deepen = {
  id: 'deepen-goals', question: casePreview.deepenedQuestion,
  reason: '双方分别把收入和训练当作主要尺度，却还没有约定职业目标。',
  basis: '片段中的陈述明确区分了评价尺度和希望获得的成长。',
  nextClaim: { id: 'goals-opening', text: '如果先明确职业目标，你会选择哪一种成长作为比较起点？' },
};
export const demoScenes: DemoScene[] = [
  {
    id: 'ordinary', title: '普通回应', description: '有陈述、有回应，不产生逆转或深化建议。',
    action: '回应', target: incomeClaim, evidenceId: null,
    text: '我想先把学费、生活成本和工作收入放到同一张表里，再比较三年的实际投入。',
    reply: '可以，我们先把比较条件说清楚。还需要说明这些投入分别换来了哪些机会。',
    reversal: null, deepening: null,
  },
  {
    id: 'logic-breakthrough', title: '无证据的有力异议', description: '用推理指出单一尺度的缺口，体验同题逆转。',
    action: '异议', target: incomeClaim, evidenceId: null,
    text: '工资只衡量收入，不能独自代表“值得”。即使三年工资更高，也还没有比较特定职业所需的训练、进入门槛和个人目标，所以“一定更值得”的结论不成立。',
    reply: '……这个异议成立。我把收入当成了唯一尺度，却没有证明其他目标可以忽略。我撤回“一定更值得”的说法。',
    reversal: { reason: '指出从收入差异跳到整体价值判断时遗漏了其他评价条件。', concession: '对手撤回“工资更高就一定更值得”的绝对判断。' },
    deepening: null,
  },
  {
    id: 'evidence-breakthrough', title: '附证回应的突破', description: '主动收录模拟材料，再用一次回应附证提交。',
    action: '回应', target: trainingClaim, evidenceId: 'evidence-2',
    text: '这张模拟材料呈现了岗位实践也可能提供训练机会的情境。它只能帮助反驳“工作绝不可能提供系统训练”的全称说法，不能证明所有岗位都能替代研究生教育。',
    reply: '我承认，“只可能来自研究生教育”说得太绝对了。这个例子说明工作路径也可能提供训练；接下来需要比较具体条件。',
    reversal: { reason: '在示例中，材料作为反例挑战“只可能”这一绝对前提，且陈述主动限定了支持范围。', concession: '对手收回对工作训练机会的全面否定。' },
    deepening: null,
  },
  {
    id: 'deepen-only', title: '发现评价尺度差异', description: '没有击败对手，独立提出深化问题建议。',
    action: '追问', target: incomeClaim, evidenceId: null,
    text: '我们是否在用不同的标准谈“值得”？你更看重收入，我更关注特定训练。能否先讨论各自的职业目标，再比较路径？',
    reply: '这里确实存在评价尺度差异。双方的理由都还可以保留，我们可以考虑先把问题问得更准确。',
    reversal: null, deepening: deepen,
  },
  {
    id: 'both', title: '逆转后，再深化问题', description: '先看到对手让步，再由你决定是否更换问题。',
    action: '异议', target: incomeClaim, evidenceId: null,
    text: '从三年工资推出整体更值得，遗漏了目标和训练条件。我反对这个绝对结论；进一步说，双方也许应该先明确希望获得哪一种成长，再讨论读研或工作的价值。',
    reply: '我撤回仅凭工资就作出绝对判断的说法。你也提出了一个值得继续的问题：先明确目标，也许能让比较更准确。',
    reversal: { reason: '先指出绝对结论的前提缺口，再明确提出新的比较框架。', concession: '对手承认收入不足以独自推出整体价值结论。' },
    deepening: deepen,
  },
];
export function getSearchGuide(state: SkeletonState) {
  const directions: Record<typeof state.action, { prompt: string; keywords: string[]; place: PlaceId }> = {
    回应: { prompt: '寻找支持理由的材料，同时检查其适用条件。', keywords: ['研究训练 成长能力', '岗位学习 训练条件', '读研 机会成本'], place: 'archive' },
    追问: { prompt: '查清定义、判断标准或对方结论依赖的依据。', keywords: ['成长 定义 评价标准', '训练机制 证据来源', '学历收入 影响因素'], place: 'forum' },
    异议: { prompt: '寻找反例、遗漏前提和结论不能覆盖的情况。', keywords: ['读研收益 反例', '岗位培训 系统知识', '单一评价 适用边界'], place: 'counterexample' },
  };
  const direction = state.activeCase.origin === 'custom'
    ? { ...directions[state.action], keywords: [state.activeCase.question, state.action === '异议' ? '反例 适用边界' : state.action === '追问' ? '定义 判断依据' : '收益 成立条件'] }
    : directions[state.action];
  return { ...direction, goal: `核实“${state.draft.trim() || state.target.text}”的依据与适用范围。` };
}
