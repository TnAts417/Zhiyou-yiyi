import type {Game} from '../../types';
import type {Side} from '../../lib/case';
export type CourtFXKind='question'|'objection'|'evidence'|'ruling'|'reply'|'reversal'|'deepening';
export type CourtFX={id:string;kind:CourtFXKind;actor:Side|'法官';text:string;mode?:string;line?:number;affected?:Side;targetClaimId?:string;evidenceId?:string};
export function courtResultEvents(game:Game,index:number):CourtFX[]{
  const line=game.lines[index];
  if(!line||line.speaker!=='user'||!line.action)return [];
  const other=game.side==='正方'?'反方':'正方', key=line.actionId??String(index);
  const event=(kind:CourtFXKind,actor:CourtFX['actor'],text:string):CourtFX=>({id:key+':'+kind,kind,actor,text,mode:line.mode,line:index,targetClaimId:line.target,evidenceId:line.evidence?.cards[0]?.id});
  const result:CourtFX[]=[];
  if(line.evidence?.cards.length)result.push(event('evidence',game.side,line.evidence.cards.map(c=>c.title).join('、')));
  const judge=game.lines[index+1],opponent=game.lines[index+2];
  if(judge?.speaker==='judge')result.push(event('ruling','法官',judge.text));
  if(opponent?.speaker==='opponent')result.push(event('reply',other,opponent.text));
  if(line.reversal && game.claims.some(c=>c.id===line.reversal!.target.id&&['已限定','已撤回'].includes(c.status))){
    result.push({...event('reversal',game.side,'被击破论点：'+line.reversal.target.text+'\n实际让步：'+line.reversal.concession),affected:other});
  }
  if(game.pending?.sourceLine===index)result.push(event('deepening','法官',game.pending.question));
  return result;
}
export const courtFXDuration:Record<CourtFXKind,number>={question:750,objection:950,evidence:1100,ruling:1200,reply:1100,reversal:2000,deepening:1800};
