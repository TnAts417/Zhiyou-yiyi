import type { Card } from '../../types';
import {searchCardKey, type SearchHistory} from '../../lib/search-history';
import type { SkeletonState, InvestigationMode } from './state';

export const modesByDepth = { quick: '快速调查', guided: '自主调查', deep: '深度调查' } as const;
export const depthsByMode: Record<InvestigationMode, keyof typeof modesByDepth> = { 快速调查:'quick', 自主调查:'guided', 深度调查:'deep' };
const snapshot = searchCardKey;
function inventory(cards: Card[], history?: SearchHistory) {
  const all = new Map<string, Card>();
  for (const card of [...cards,...Object.values(history?.cards ?? {})]) {
    const first = all.get(card.id);
    all.set(!first || snapshot(first)===snapshot(card) ? card.id : snapshot(card),card);
  }
  return all;
}
export function resolveCard(id:string,cards:Card[],history?:SearchHistory) {
  return inventory(cards,history).get(id);
}
export function projectEvidence(cards: Card[], history?:SearchHistory): Partial<SkeletonState> {
  const all = inventory(cards,history);
  const ids = new Map([...all].map(([id,c])=>[snapshot(c),id]));
  return {collectedIds:cards.map(c=>c.id),evidenceCards:[...all].map(([id,c])=>({id,title:c.title,type:c.lead?'待查证线索':c.investigation?c.type:c.source==='zhihu'?'知乎搜索结果':'演示材料',summary:c.summary,limit:c.limitation||c.readScope||'请结合原文判断适用范围。'})),
    searchHistory:(history?.records??[]).map(r=>({id:r.id,at:r.time,origin:r.origin,topic:r.topic,goal:r.goal,keywords:r.query,place:r.place??'forum',mode:modesByDepth[r.depth??'quick'],outcome:r.status,evidenceIds:r.cardKeys.map(k=>ids.get(k)!).filter(Boolean)}))};
}
