import {z} from 'zod'
import type {Card} from '../types'
import {cardSchema} from './game-input'

const place=z.enum(['archive','witness','counterexample','forum'])
const depth=z.enum(['quick','guided','deep'])
const result=z.object({mode:z.enum(['demo','zhihu']),place,query:z.string(),cards:z.array(cardSchema),organizationIncomplete:z.boolean().optional()})
export const searchWorkspaceSchema=z.object({depth,place,keywords:z.string(),result:result.nullable(),error:z.string()})
export type SearchWorkspace=z.infer<typeof searchWorkspaceSchema>

const querySchema=z.object({
  origin:z.enum(['intake','investigation']),topic:z.string(),issue:z.string().optional(),
  goal:z.string(),place:place.optional(),depth:depth.optional(),query:z.string()
})
const recordSchema=querySchema.extend({
  id:z.string(),time:z.string(),status:z.enum(['success','empty','error']),
  cardKeys:z.array(z.string()),error:z.string().optional()
})
export const searchHistorySchema=z.object({records:z.array(recordSchema),cards:z.record(z.string(),cardSchema)})
export type SearchHistory=z.infer<typeof searchHistorySchema>

export function searchStamp(){
  return {id:crypto.randomUUID(),time:new Date().toISOString()}
}

export function searchCardKey(card:Card) {
  return JSON.stringify(card.lead?[card.id,card.receipt??card.summary,"lead"]:[card.id,card.receipt??card.summary])
}

export function recordSearch(history:SearchHistory|undefined, query:z.infer<typeof querySchema>, cards:Card[], stamp:ReturnType<typeof searchStamp>, error?:string):SearchHistory {
  const stored={...history?.cards}
  const cardKeys=cards.map(card=>{
    const key=searchCardKey(card)
    stored[key]=card
    return key
  })
  return {
    cards:stored,
    records:[...(history?.records??[]).filter(record=>record.id!==stamp.id),{
      ...query,...stamp,
      status:error?'error':cards.length?'success':'empty',error,cardKeys
    }]
  }
}
