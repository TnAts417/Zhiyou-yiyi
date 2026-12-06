import type {Side} from '../../lib/case';
const seats={正方:{side:'正方',identity:'defense',name:'刘看山律师',tone:'blue'},反方:{side:'反方',identity:'prosecution',name:'刘看山检察官',tone:'red'}} as const;
export function courtIdentity(playerSide:Side) {
  const opponentSide=playerSide==='正方'?'反方':'正方';
  return {player:seats[playerSide],opponent:seats[opponentSide],
    left:{...seats.正方,control:playerSide==='正方'?'我方':'对席'},
    right:{...seats.反方,control:playerSide==='反方'?'我方':'对席'}};
}
