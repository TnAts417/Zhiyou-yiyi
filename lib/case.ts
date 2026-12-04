export const question = "AI 时代，大学生还有必要系统学习编程吗？";

export const featuredCase = {
  id: "programming",
  title: question,
  background: "课程报名即将截止。面对同一门编程基础课，想做系统开发的学生和只想让报表自动更新的学生，遇到了同一道选课题。一个工具能写代码，意味着谁可以少学什么？",
  positions: [
    { id: "pro", label: "支持系统学习", summary: "基础知识帮助学生理解、检验并维护 AI 生成的代码，也为长期学习打下基础。" },
    { id: "con", label: "主张按需学习", summary: "时间有限，职业目标各异。把培养专业开发者的学习路线推广到所有学生，需要额外理由。" },
  ],
};

export function opening(side: string) {
  return ["pro","正方","支持系统学习",featuredCase.positions[0].summary].includes(side) || side.startsWith("正方") || side.startsWith("支持")
    ? "如果一位学生的目标只是把每周报表自动整理好，为什么要先修完一套编程课程？请说明这笔时间投入解决了什么问题。"
    : "AI 可以很快写出一段程序。可当它悄悄算错了结果，使用者凭什么发现？我主张系统学习能让人有能力检验工具的回答。";
}
