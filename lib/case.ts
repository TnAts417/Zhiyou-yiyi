export type Side = '正方' | '反方'

export interface CaseDefinition {
  id: string
  title: string
  question: string
  background: string
  positions: {id: 'pro' | 'con'; label: string; summary: string}[]
  issues: {title: string; openings: Record<Side, string>}[]
}

export const question = '本科毕业后，读研三年比工作三年更值得吗？'
export const featuredCase: CaseDefinition = {
  id:'three-years',
  title:'消失的三年',
  question,
  background:'毕业前夜，一名本科生同时拿到了录取通知和工作邀请。三年后，两条路都会留下不同的经历、成本与机会。哪条路更值得，取决于你拿什么来衡量？',
  positions:[
    {id:'pro',label:'支持继续读研',summary:'系统训练、研究方法和专业机会有长期价值，值得投入三年。'},
    {id:'con',label:'支持先工作',summary:'工作能积累收入、实践和职业信息，读研的收益需要具体论证。'},
  ],
  issues:[
    {title:'投入与机会成本', openings:{
      正方:'我主张先工作。三年能换来收入、项目经历和试错机会。如果读研，你准备拿什么收益与这些机会比较？',
      反方:'我主张继续读研。在导师反馈下做完整的研究，可能比入职后只负责一个环节更有成长空间。你怎么衡量这种训练的长期价值？',
    }},
    {title:'成长质量与条件', openings:{
      正方:'同样是三年，课题和导师不同，成长也不同。你会在入学前核对哪些条件，来判断训练能兑现？',
      反方:'第一份工作也可能只让你重复交付。你怎样判断一份工作有反馈和自主权，能提供你期待的训练？',
    }},
    {title:'职业门槛与路径选择', openings:{
      正方:'如果目标岗位接受本科生，是否可以先入行，再用真实工作检验方向？什么情况下你仍会建议先读研？',
      反方:'有的岗位需要研究训练或学历门槛。假如毕业后才发现自己想走这条路，先工作的路径还好调整吗？',
    }},
    {title:'选择的可逆性', openings:{
      正方:'先读研后转行也要付出成本。遇到目标不明时，哪一步最能用较小代价验证方向？',
      反方:'先工作以后未必容易回到全日制学习。你会如何比较两条路在中途调整的成本？',
    }},
  ],
}
