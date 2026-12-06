import {createHmac,timingSafeEqual} from 'node:crypto'
import type {Card,Game} from '../types'

function signature(card:Card,secret:string) {
  const snapshot:unknown[]=[card.source,card.id,card.title,card.url,card.author,
    card.type,card.sourceType,card.readScope,card.updatedAt,card.fetchedAt,card.excerpt]
  if(card.investigation){
    const {kind,goal,details,target,sources}=card.investigation
    snapshot.push(kind,goal,details,target?.id,target?.text,card.summary,card.courtUse,card.limitation,
      sources.map(({card,quote})=>[card.receipt,quote]))
  }
  return createHmac('sha256',secret).update(JSON.stringify(snapshot)).digest('hex')
}

export function signSource(card:Card,secret:string) {
  return {...card,receipt:signature(card,secret)}
}

export function signInvestigationCard(card:Card,secret:string):Card {
  return signSource(card,secret)
}

export function verifySource(card:Card):boolean {
  const investigation=card.investigation
  if(investigation){
    const {sources,kind}=investigation
    const count=kind==='comparison'?2:1
    if(sources.length!==count || new Set(sources.map(({card})=>card.id)).size!==count ||
      sources.some(({card,quote})=>!verifySource(card)||!quote.trim()||!card.excerpt?.includes(quote)))return false
  }
  const secret=process.env.SOURCE_RECEIPT_SECRET?.trim()
  return !!secret&&card.source==='zhihu'&&!!card.receipt&&/^[a-f0-9]{64}$/.test(card.receipt)
    &&timingSafeEqual(Buffer.from(card.receipt,'hex'),Buffer.from(signature(card,secret),'hex'))
}

function evidenceForModel(card:Card):Card {
  if(verifySource(card)) return {
    id:card.id,title:card.title,source:'zhihu',type:card.type,url:card.investigation?.sources[0]?.card.url??card.url,author:card.author,
    readScope:card.readScope,updatedAt:card.updatedAt,
    summary:card.investigation
      ? card.investigation.sources.map(({card,quote})=>card.title+' · '+quote).join('\n')
      : card.excerpt??'',relevance:'',
    investigation:card.investigation&&{...card.investigation,sources:card.investigation.sources.map(({card:source,quote})=>({quote,card:{
      id:source.id,title:source.title,type:source.type,source:source.source,relevance:'',summary:quote,url:source.url,
      author:source.author,readScope:source.readScope
    }}))}
  }
  if(card.source==='demo'&&!card.investigation&&!card.receipt&&!card.id.startsWith('zhihu-')) return {
    id:card.id,title:card.title,source:'demo',type:card.type,summary:card.summary,relevance:card.relevance
  }
  return {id:card.id,title:card.title,source:'unverified',type:'来源未核验',summary:'历史材料，来源未核验。',relevance:''}
}

export function evidenceRecord(game:Game) {
  return {...game,cards:game.cards.map(evidenceForModel),lines:game.lines.map(line=>line.evidence
    ? {...line,evidence:{...line.evidence,cards:line.evidence.cards.map(evidenceForModel)}}:line)}
}

export const sourceRetryMessage='这张知乎证物的来源无法核验。请回调查重新查证并收录。'
