import {createHmac,timingSafeEqual} from 'node:crypto'
import type {Card,Game} from '../types'

function signature(card:Card,secret:string) {
  const snapshot=JSON.stringify([card.source,card.id,card.title,card.url,card.author,
    card.type,card.sourceType,card.readScope,card.updatedAt,card.fetchedAt,card.excerpt])
  return createHmac('sha256',secret).update(snapshot).digest('hex')
}

export function signSource(card:Card,secret:string) {
  return {...card,receipt:signature(card,secret)}
}

export function verifySource(card:Card) {
  const secret=process.env.SOURCE_RECEIPT_SECRET?.trim()
  return !!secret&&card.source==='zhihu'&&!!card.receipt&&/^[a-f0-9]{64}$/.test(card.receipt)
    &&timingSafeEqual(Buffer.from(card.receipt,'hex'),Buffer.from(signature(card,secret),'hex'))
}

function evidenceForModel(card:Card):Card {
  if(verifySource(card)) return {
    id:card.id,title:card.title,source:'zhihu',type:card.type,url:card.url,author:card.author,
    readScope:card.readScope,updatedAt:card.updatedAt,summary:card.excerpt??'',relevance:''
  }
  if(card.source==='demo'&&!card.receipt&&!card.id.startsWith('zhihu-')) return {
    id:card.id,title:card.title,source:'demo',type:card.type,summary:card.summary,relevance:card.relevance
  }
  return {id:card.id,title:card.title,source:'unverified',type:'来源未核验',summary:'历史材料，来源未核验。',relevance:''}
}

export function evidenceRecord(game:Game) {
  return {...game,cards:game.cards.map(evidenceForModel),lines:game.lines.map(line=>line.evidence
    ? {...line,evidence:{...line.evidence,cards:line.evidence.cards.map(evidenceForModel)}}:line)}
}

export const sourceRetryMessage='这张知乎证物的来源无法核验。请回调查重新查证并收录。'
