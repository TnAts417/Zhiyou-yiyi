import type { Witness } from './interview.types';

// One query produces this whole demo result set; it does not change with the selected witness.
export const demoSearchKeywords = ['读研三年', '科研训练', '系统分析能力', '直接工作'];

// All dialogue below is invented preview material. No Zhihu author or source is implied.
export const witnesses: Witness[] = [
  {
    id: 'A', name: '研途深造者', identity: '硕士研究生（已毕业）', experience: '读研三年',
    quote: '三年的科研生活，改变了我看待问题的方式。',
    description: '硕士毕业，分享三年科研训练、压力与选择。',
    keywords: ['读研三年', '科研训练', '系统分析能力', '直接工作'],
    photo: '/images/interview/witness-a.png', photoAlt: '研途深造者头像',
    welcome: '你好。我读了三年硕士。你可以问我科研训练怎样改变思考方式，也可以问那些没有被写进简历的压力和代价。',
    questions: ['读研期间最大的收获是什么？', '科研压力主要体现在哪些方面？', '如果重新来一次，你还会选择读研吗？'],
    answers: [
      '最大的收获是学会把一个模糊问题拆成可验证的小问题。导师反复要求我解释依据；但这种训练也取决于课题、指导方式和自己投入的时间。',
      '压力主要来自实验反复失败、进度难以预测，以及同学之间看似同步的比较。我当时需要学习向导师求助，也需要承认有些问题短期没有答案。',
      '我大概还会读，但会更早了解课题组和毕业要求。那三年给了我方法训练，也让我放弃了直接工作的收入和经验。',
    ],
  },
  {
    id: 'B', name: '职场早行者', identity: '职场工作者', experience: '毕业后直接工作三年',
    quote: '从校园到职场的三年，我经历了许多真实的考验。',
    description: '本科毕业直接工作，谈项目中的学习与成长。',
    keywords: ['求职过渡', '职场成长', '工作体验'],
    photo: '/images/interview/witness-b.png', photoAlt: '职场早行者头像',
    welcome: '你好。我本科毕业后直接工作，已经过了三年。你可以问我第一份工作的选择、项目里的学习，或那些没有人替我安排好的难题。',
    questions: ['工作三年里你学到了什么？', '第一份工作最难适应的是什么？', '工作中能培养系统分析能力吗？'],
    answers: [
      '我学会了在时间和资源有限时做决定，也逐渐能把问题说清楚、和同事复盘。但这并不是每个岗位都会提供的机会。',
      '最难的是没有标准答案：客户需求会变，项目也不等人。我曾把忙碌误当成长，后来才开始记录每次决策的依据。',
      '有可能，前提是工作允许你追问原因，并有人反馈或一起复盘。重复执行任务本身，未必会自动带来系统训练。',
    ],
  },
  {
    id: 'C', name: '转向实践者', identity: '间隔年经历者', experience: '探索与实践三年',
    quote: '我没有立刻读研或工作，而是用三年去做了几件想做的事。',
    description: '用三年探索实践，回顾收获、压力和代价。',
    keywords: ['自我探索', '实践经历', '人生选择'],
    photo: '/images/interview/witness-c.png', photoAlt: '转向实践者头像',
    welcome: '你好。我把毕业后的三年留给了不同的实践和探索。你可以问我为何这样选择，经历给了我什么，也可以问它的现实成本。',
    questions: ['为什么没有立刻读研或工作？', '这三年最重要的发现是什么？', '探索的经济压力怎么处理？'],
    answers: [
      '毕业时我还不确定想进入哪一行，先做过短期项目和志愿工作。这不是一条轻松的路，我需要事先考虑生活费与下一步的期限。',
      '我发现自己喜欢和人一起解决具体问题，却不喜欢长期独自做某一类研究。这个发现来自几次不同的实践，不能替别人决定方向。',
      '我给自己设了预算，也接过阶段性的工作。若没有这些支持条件，我不会建议别人照搬我的做法。',
    ],
  },
  {
    id: 'D', name: '二次选择者', identity: '先工作后读研', experience: '工作三年后重新选择读研',
    quote: '工作三年后，我又回到了学校，这段经历让我有了新的思考。',
    description: '先工作后读研，比较两种经历与再次选择。',
    keywords: ['两种经历', '重新选择', '能力迁移'],
    photo: '/images/interview/witness-d.png', photoAlt: '二次选择者头像',
    welcome: '你好。我先工作了三年，后来又回到学校。你可以问我为什么重新选择读研，以及工作经验进入研究之后发生了什么。',
    questions: ['为什么工作三年后还去读研？', '工作经验对读研有帮助吗？', '两段经历最大的差别是什么？'],
    answers: [
      '工作让我看到了具体问题，也让我意识到自己需要更扎实的方法训练。读研是为了回应这个缺口，并不是否定过去三年的工作。',
      '有帮助。我更容易知道一个问题为何值得研究，也比较敢和导师讨论实际限制；但从实践经验走向严谨研究，仍要重新学习。',
      '工作要求我在限制中尽快行动，研究则常让我停下来确认问题和证据。我现在更愿意把两种方式放在一起，而非简单比较谁更值得。',
    ],
  },
];

export function demoAnswer(witness: Witness, question: string): string {
  const matched = witness.questions.findIndex(item => item === question);
  if (matched >= 0) return witness.answers[matched];
  if (/压力|困难|代价|成本|后悔/.test(question)) return witness.answers[1];
  if (/选择|重新|比较|区别|不同|值得/.test(question)) return witness.answers[2];
  return witness.answers[0];
}
