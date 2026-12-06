import {z} from 'zod'
import {supportLevels} from '../types'
import {restoreGame} from './game'

const text = z.string()
const side=z.enum(['正方','反方'])
const definition=z.object({
  id:text,title:text,question:text,background:text,
  positions:z.array(z.object({id:z.enum(['pro','con']),label:text,summary:text})),
  issues:z.array(z.object({title:text,openings:z.object({正方:text,反方:text})})).min(1),
})
const proposal = z.object({discovery:text, question:text, quote:text, cardId:text.optional(),sourceLine:z.number().int().nonnegative().optional()})
const claim=z.object({id:text,text,status:text,topic:text,reason:text.optional(),previousId:text.optional(),
  owner:z.enum(['user','opponent']).optional(),round:z.number().int().positive().optional(),issue:text.optional(),
  sourceLine:z.number().int().min(-1).optional()})
export const sourceCardSchema=z.object({id:text,title:text,summary:text,type:text,source:text,relevance:text,url:text.optional(),author:text.optional(),
  sourceType:text.optional(),materialType:text.optional(),argumentRole:z.enum(['待判断','可能支持','可能质疑','可能限定']).optional(),
  readScope:text.optional(),updatedAt:text.optional(),courtUse:text.optional(),limitation:text.nullable().optional(),
  excerpt:text.optional(),fetchedAt:text.optional(),receipt:text.optional()})
const investigation=z.object({
  kind:z.enum(['counterexample','comparison','testimony']),goal:text,details:z.array(text),
  target:z.object({id:text,text}).optional(),
  sources:z.array(z.object({card:sourceCardSchema,quote:text.min(1)})).min(1).max(2)
})
export const cardSchema=sourceCardSchema.extend({investigation:investigation.optional(),lead:z.boolean().optional()})

const assessment=z.object({support:z.enum(supportLevels),sustained:z.boolean(),basisCardIds:z.array(text)})
const evidence=z.object({target:claim,cards:z.array(cardSchema),explanation:text})
const reversal=z.object({target:claim,reason:text,quote:text,concession:text,basisCardIds:z.array(text)})
export const gameInput = z.object({
  version:z.number().int().nonnegative().optional(),
  phase:z.enum(['court','investigation','closing','verdict']), case:definition, issue:text, issueIndex:z.number().int().nonnegative(),
  topic:text.min(1), side, firstSide:side, initial:text,
  round:z.number().int().positive(), emotion:text, pending:proposal.nullable(), question:text.nullable().optional(),
  lines:z.array(z.object({round:z.number(),speaker:text,text,topic:text,cardIds:z.array(text).optional(),target:text.optional(),assessment:assessment.optional(),evidence:evidence.optional(),action:text.optional(),reversal:reversal.optional(),actionId:text.optional(),mode:text.optional()})),
  claims:z.array(claim),
  cards:z.array(cardSchema),
  events:z.array(z.object({name:text,reason:text,round:z.number()})),
  history:z.array(z.object({proposal,decision:text,from:text})),
  discussion:z.object({
    topic:text.max(300),personal:text.max(1200),clarification:text.max(1000),summary:text.max(400),inference:text.max(400),
    directions:z.array(text.max(100)).max(3)
  }).optional(),
  opening:z.boolean().optional(), finalView:text.optional(), conceded:z.boolean().optional(),
  verdict:z.object({summary:text,mode:text,commonGround:z.array(text),disagreements:z.array(text),conditionalConclusions:z.array(text),openQuestions:z.array(text),unverifiedEvidence:z.array(z.number().int().nonnegative()).optional()}).optional()
}).transform(restoreGame)
