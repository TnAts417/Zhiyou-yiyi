import {z} from 'zod'
import {cardSchema,sourceCardSchema} from './game-input'

const place=z.enum(['archive','witness','counterexample','forum'])
const short=z.string().trim().min(1).max(600)
const text=z.string().max(6000).default('')
const profile=z.object({claim:short,premise:short,scope:short})
export const investigationQuoteSchema=z.object({sourceId:z.string(),quote:z.string().trim().min(1).max(1600)})
export const investigationReplySchema=z.object({
  answer:short,basis:z.enum(['source','mixed','inference','unknown']),quotes:z.array(investigationQuoteSchema).max(2).nullish().transform(quotes=>quotes??[])
})
export const investigationRequest=z.object({
  operation:z.enum(['suggest','search','analyze','openWitness','reply','testimony']),
  place,topic:z.string().trim().min(1).max(1200),goal:text,keywords:text,argument:text,context:text,
  positions:z.array(z.string().max(1500)).max(2).default([]),
  target:z.object({id:z.string().min(1),text:z.string().trim().min(1).max(6000)}).optional(),
  sources:z.array(sourceCardSchema).max(10).default([]),query:z.string().max(160).default(''),
  breakdown:profile.optional(),question:z.string().trim().max(1000).default(''),
  turns:z.array(z.object({question:z.string().max(1000),answer:z.string().max(600)})).max(8).default([]),
  searchOnly:z.boolean().optional(),quote:investigationQuoteSchema.shape.quote.optional()
})
export const investigationResultSchema=z.object({
  mode:z.enum(['zhihu','demo']),place,query:z.string(),sources:z.array(sourceCardSchema),cards:z.array(cardSchema),
  status:z.enum(['unprocessed','ready','empty','insufficient','analysis_error']),
  reason:z.string().optional(),breakdown:profile.optional(),candidates:z.array(sourceCardSchema).optional(),
  witnessQuestions:z.record(z.string(),z.array(z.string()).max(2)).optional()
})
export type InvestigationInput=z.infer<typeof investigationRequest>
export type InvestigationProfile=z.infer<typeof profile>
export type InvestigationResult=z.infer<typeof investigationResultSchema>
export type InvestigationReply=z.infer<typeof investigationReplySchema>
