export const locations = [
  { id: "archive", name: "研究档案馆", focus: "研究 · 数据", hint: "查找能被检验的说法", strategy: "读研 工作 机会成本 就业 研究训练" },
  { id: "witness", name: "证人访谈室", focus: "经验 · 案例", hint: "听听具体岗位的经历", strategy: "研究生 导师 项目 工作 培养 经验" },
  { id: "counterexample", name: "反例实验室", focus: "反例 · 边界", hint: "寻找论点失效的情境", strategy: "读研 导师 指导 工作 项目 对比 反例" },
  { id: "forum", name: "观点交流所", focus: "立场 · 价值", hint: "比较不同的职业目标", strategy: "深造 就业 职业目标 学历 门槛 机会成本" },
] as const;

export type Place = typeof locations[number]["id"];
export type Depth = "quick" | "guided" | "deep";
