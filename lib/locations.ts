export const locations = [
  { id: "archive", name: "研究档案馆", focus: "研究 · 数据", hint: "查找能被检验的说法", strategy: "毕业后职业发展 跟踪调查 项目实践 样本" },
  { id: "witness", name: "证人访谈室", focus: "经验 · 案例", hint: "听听具体岗位的经历", strategy: "初入职场 参与项目 亲身经历" },
  { id: "counterexample", name: "反例实验室", focus: "反例 · 边界", hint: "寻找论点失效的情境", strategy: "重复性工作 成长受限 反例" },
  { id: "forum", name: "观点交流所", focus: "立场 · 价值", hint: "比较不同的职业目标", strategy: "职业发展 教育选择 观点" },
] as const;

export type Place = typeof locations[number]["id"];
export type Depth = "quick" | "guided" | "deep";
