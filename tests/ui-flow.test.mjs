import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

registerHooks({resolve(path,context,next){
  if(path.startsWith('.') && !/\.[a-z]+$/i.test(path) && context.parentURL?.startsWith(new URL('../',import.meta.url).href) && !context.parentURL.includes('/node_modules/'))return next(path+'.ts',context)
  return next(path,context)
}})
const {dossierCase}=await import('../features/ui-skeleton/live-case.ts')
const {mvpCase,initialState}=await import('../features/ui-skeleton/state.ts')
const {begin,opponentTargets,applyMove,editClaim}=await import('../lib/game.ts')
const {projectCourt}=await import('../features/ui-skeleton/live-court.ts')
const {projectEvidence,resolveCard}=await import('../features/ui-skeleton/live-evidence.ts')

test('UI 卷宗的两份开场原文可直接在正式法庭中引用',()=>{
  for(const [side,id] of [['正方','pro'],['反方','con']]){
    const g=begin(side,'',dossierCase)
    assert.equal(g.lines[0].text,mvpCase.openingTargets[id].text)
    const c=opponentTargets(g)[0]
    assert.ok(c && g.lines[c.sourceLine].text.includes(c.text))
    assert.equal(projectCourt(g,initialState).pendingQuestion,g.question)
  }
})
test('同一知乎内容的两次检索保留各自来源，编辑观点后仍显示当时的举证目标',()=>{
  const older={id:'answer',title:'岗位实录',type:'案例',source:'zhihu',relevance:'带教',summary:'第一次摘录',receipt:'old'}
  const newer={...older,summary:'新的摘录',receipt:'new'}
  const key=c=>JSON.stringify([c.id,c.receipt])
  const history={cards:{[key(older)]:older,[key(newer)]:newer},records:[
    {id:'r1',origin:'investigation',time:'2026-12-06',topic:'带教',goal:'实际反馈',query:'反馈',status:'success',cardKeys:[key(older),key(newer)]}]}
  const projected=projectEvidence([newer],history)
  const [a,b]=projected.searchHistory[0].evidenceIds
  assert.notEqual(a,b)
  assert.equal(resolveCard(a,[newer],history).summary,older.summary)
  assert.equal(resolveCard(a,[newer],history).receipt,'old')
  assert.equal(resolveCard(b,[newer],history).receipt,'new')
  const game={...begin('正方','我支持系统训练。',dossierCase),cards:[older]}
  const move={action:'回应',text:'我把适用条件限定为有反馈的岗位。',target:'initial',replacement:'',cardIds:[older.id]}
  const g=applyMove(game,move,{reason:'承认条件限制。',dialogue:'可以按反馈频率来比较。',emotion:'neutral',events:[],proposal:null,mode:'固定响应',support:'部分支持',sustained:false,basisCardIds:[],change:null,question:null,playerClaim:null,opponentClaim:null})
  const revised=editClaim(g,{action:'修正',target:'initial',replacement:'我支持有反馈的系统训练。',text:'补充条件。',cardIds:[]})
  const record=projectCourt({...revised,cards:[newer]},initialState).messages[0]
  assert.equal(record.target.text,'我支持系统训练。')
  assert.equal(revised.lines.find(l=>l.evidence).evidence.cards[0].receipt,'old')
})

test('证人访谈按案例保存未发送草稿，并能读取旧调查存档',async()=>{
  const {emptyPlaceWorkspace,investigationWorkspaceSchema}=await import('../features/ui-skeleton/investigation-workspace.ts')
  const old={witness:{...emptyPlaceWorkspace,selectedSource:'a',question:'旧草稿'}}
  const restored=investigationWorkspaceSchema.parse(old)
  assert.equal(restored.witness.witnessDrafts.a,'旧草稿')
  const updated={witness:{...restored.witness,witnessDrafts:{a:'问 A 的经历',b:'问 B 的经历'}}}
  const reload=investigationWorkspaceSchema.parse(JSON.parse(JSON.stringify(updated)))
  assert.deepEqual(reload.witness.witnessDrafts,{a:'问 A 的经历',b:'问 B 的经历'})
})
