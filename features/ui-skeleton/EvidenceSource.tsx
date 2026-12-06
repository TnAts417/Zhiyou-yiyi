import { useLive } from './live-context';
import { resolveCard } from './live-evidence';
export default function EvidenceSource({id}:{id:string}){
  const {game,preCards,history}=useLive();
  const card=resolveCard(id,game?.cards??preCards,history);
  if(!card)return null;
  return <div><p>{card.source==='zhihu'?'知乎搜索结果':'演示材料'} · {card.author||card.sourceType||card.type} {card.readScope}</p>{card.materialType&&<p>材料类型 · {card.materialType}</p>}{card.updatedAt&&<p>来源更新时间 · {card.updatedAt}</p>}{card.fetchedAt&&<p>检索时间 · {card.fetchedAt}</p>}<p>材料摘要，未经独立事实核验。</p>{card.courtUse&&<p>庭审用途 · {card.courtUse}</p>}{card.url&&<a href={card.url} target="_blank" rel="noreferrer">阅读原文 ↗</a>}</div>;
}
