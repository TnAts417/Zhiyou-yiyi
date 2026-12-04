export const locations = [
  { id: "archive", name: "研究档案馆", focus: "研究 · 数据", hint: "查找能被检验的说法", strategy: "编程教育 基础知识 学习迁移 验证" },
  { id: "witness", name: "证人访谈室", focus: "经验 · 案例", hint: "听听具体岗位的经历", strategy: "非技术岗位 AI 工具 编程经验 案例" },
  { id: "counterexample", name: "反例实验室", focus: "反例 · 边界", hint: "寻找论点失效的情境", strategy: "复杂系统 轻量脚本 代码局限 反例" },
  { id: "forum", name: "观点交流所", focus: "立场 · 价值", hint: "比较不同的学习目标", strategy: "职业方向 学习深度 机会成本" },
] as const;

export type Place = typeof locations[number]["id"];
export type Depth = "quick" | "guided" | "deep";
