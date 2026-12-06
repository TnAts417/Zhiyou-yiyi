import type {CaseDefinition} from '../../lib/case'
import {mvpCase,type UICase} from './state'

export const dossierCase:CaseDefinition={
  id:'three-years', title:mvpCase.title, question:mvpCase.question, background:mvpCase.background,
  positions:mvpCase.positions.map(({id,label,summary})=>({id,label,summary})),
  issues:[{title:mvpCase.question,openings:{正方:mvpCase.openingTargets.pro.text,反方:mvpCase.openingTargets.con.text}}]
}
export function displayCase(definition:CaseDefinition,personalSituation:string):UICase {
  if(definition.id===dossierCase.id)return mvpCase
  return {
    number:'FREE', title:definition.title,question:definition.question,background:definition.background,
    origin:'custom',personalSituation,
    positions:definition.positions.map(p=>({...p,name:p.id==='pro'?'立场 A':'立场 B'})),
    openingTargets:{pro:{id:'',text:definition.issues[0].openings.正方},con:{id:'',text:definition.issues[0].openings.反方}}
  }
}
