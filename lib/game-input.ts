import {z} from 'zod'

const text = z.string()
const proposal = z.object({discovery:text, question:text, quote:text})
export const gameInput = z.object({
  phase:text, topic:text.min(1), side:text.min(1), firstSide:text, initial:text,
  round:z.number().int().positive(), emotion:text, pending:proposal.nullable(),
  lines:z.array(z.object({round:z.number(),speaker:text,text,topic:text,cardIds:z.array(text).optional()})),
  claims:z.array(z.object({id:text,text,status:text,topic:text,reason:text.optional()})),
  cards:z.array(z.object({id:text,title:text,summary:text,type:text,source:text,relevance:text,url:text.optional(),author:text.optional()})),
  events:z.array(z.object({name:text,reason:text,round:z.number()})),
  history:z.array(z.object({proposal,decision:text,from:text}))
})
