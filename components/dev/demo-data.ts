import type {EvidenceView} from '../ui/Cards'
import type {Verdict} from '../../types'
export const shortDialogue='先把条件摆在一起，再看结论是否成立。'
export const longDialogue='讨论读研与工作时，需要区分具体机会、资源条件和个人目标。相同的三年，可能对应很不相同的训练与经历。我们先厘清证据支持的范围，再讨论哪些结论仍需保留。\n'.repeat(9)
export const demoEvidence:EvidenceView={id:'visual-demo-1',title:'指导资源与训练机会：用于排版检查的演示材料',summary:'这是 UI 开发演示数据，没有执行知乎检索，也不代表真实研究结论。这里展示摘要长度、读取范围与来源缺失时的视觉状态。',type:'经验材料',source:'demo',relevance:'用于检查证物卡的内容层级，不构成正式论证依据。',readScope:'演示摘要，未读取原文',collected:false}
export const demoVerdict:Verdict={summary:'本页仅展示结案文书样式，不是对真实庭审的总结。',commonGround:['比较具体机会之前，需要明确判断条件。'],disagreements:['不同目标的权重仍可能不同。'],conditionalConclusions:['有充分材料时再缩小判断范围。'],openQuestions:['还需要哪些证据？','如何核对资料适用范围？'],mode:'开发演示'}
