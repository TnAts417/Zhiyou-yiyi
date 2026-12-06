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

test('查证建议随开庭、追问和深化同步，忽略展示案占位论点',async()=>{
  const {getSearchGuide}=await import('../features/ui-skeleton/fixtures.ts')
  const topic='晚餐吃三明治是否有助于减脂？'
  const directions=['三明治 配料 份量 热量']
  const state={...initialState,activeCase:{...mvpCase,origin:'custom',question:topic}}
  const opening=getSearchGuide(state,{directions})
  assert.match(opening.goal,/三明治/)
  assert.equal(opening.keywords[0],directions[0])
  const pending='不同份量的晚餐如何影响总能量摄入？'
  const queried=getSearchGuide({...state,courtHasOpened:true,pendingQuestion:pending})
  assert.equal(queried.goal,pending)
  assert.equal(queried.keywords[0],pending)
  const selected='只看晚餐这一餐就能判断减脂效果。'
  assert.match(getSearchGuide({...state,courtHasOpened:true},{target:selected}).goal,/只看晚餐/)
  const deepened='同等总热量时，晚餐的饱腹感有何差异？'
  const next=getSearchGuide({...state,courtHasOpened:true,deepenedQuestion:deepened},{directions})
  assert.equal(next.topic,deepened)
  assert.equal(next.keywords[0],deepened)
  assert.doesNotMatch(next.goal,/三年|三明治/)
})

test('调查编辑按辩题和争议保留，重新进入可拿回原稿',async()=>{
  const {saveInvestigationDraft,findInvestigationDraft,investigationWorkspaceSchema,emptyPlaceWorkspace}=await import('../features/ui-skeleton/investigation-workspace.ts')
  const first={topic:'晚餐吃三明治是否有助于减脂？',issue:'配料与热量'}
  const next={topic:first.topic,issue:'份量与饱腹感'}
  const area=saveInvestigationDraft(emptyPlaceWorkspace,first,{goal:'手填目标',keywords:'手填词'})
  assert.equal(findInvestigationDraft(area,next),undefined)
  const saved={archive:saveInvestigationDraft(area,next,{keywords:'份量 饱腹感'})}
  const restored=investigationWorkspaceSchema.parse(JSON.parse(JSON.stringify(saved))).archive
  assert.equal(findInvestigationDraft(restored,first).keywords,'手填词')
  assert.equal(findInvestigationDraft(restored,next).keywords,'份量 饱腹感')
})

test('session storage restores a legacy draft, then saves edits independently from case history', async()=>{
  const {freshView,readSession,writeSession,writeSessionDraft}=await import('../features/ui-skeleton/session-storage.ts')
  const {begin}=await import('../lib/game.ts')
  const values=new Map()
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}
  const game=begin('正方','')
  const key='zhiyou-court-v2'
  const draft={action:'举证',text:'旧举证说明',target:'opponent-0',cardIds:['old','extra']}
  storage.setItem(key,JSON.stringify({game,room:true,draft}))
  const prior=readSession(storage)
  assert.equal(prior.view.screen,'evidence-room')
  assert.equal(prior.draft.action,'回应')
  assert.deepEqual(prior.draft.cardIds,['old'])
  writeSession(storage,{game,view:{...freshView,screen:'evidence-room',roomFrom:'investigation'},prepared:null,preCards:[],investigationWorkspace:{},final:'',atEntrance:false,inIntake:false})
  const persisted=storage.getItem(key)
  writeSessionDraft(storage,{...prior.draft,text:'新的说明',cardIds:['next']})
  assert.equal(storage.getItem(key),persisted)
  const restored=readSession(storage)
  assert.equal(restored.view.roomFrom,'investigation')
  assert.equal(restored.game.question,game.question)
  assert.equal(restored.draft.text,'新的说明')
  assert.deepEqual(restored.draft.cardIds,['next'])
})

test('a stale tab cannot replace case progress and can recover its draft separately', async()=>{
  const {freshView,readSession,writeSession,writeSessionDraft,currentSession,activateSession,rememberSession}=await import('../features/ui-skeleton/session-storage.ts')
  const {begin}=await import('../lib/game.ts')
  const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}}
  const storage=memory(), tabA=memory(), tabB=memory()
  const save={game:begin('正方',''),view:{...freshView,screen:'court'},prepared:null,preCards:[],investigationWorkspace:{},final:'',atEntrance:false,inIntake:false}
  activateSession(storage,tabA,'case-a')
  rememberSession(tabB,'case-a')
  assert.equal(writeSession(storage,save,'case-a'),true)
  const a=readSession(storage,'case-a',tabA), b=readSession(storage,'case-a',tabB)
  const line={speaker:'user',text:'A 已提交',topic:save.game.topic,round:1}
  assert.equal(writeSession(storage,{...save,game:{...save.game,lines:[...save.game.lines,line]}},a.id,a.revision),true)
  assert.equal(writeSession(storage,save,b.id,b.revision),false)
  writeSessionDraft(tabB,{action:'回应',text:'B 未提交',target:'initial',cardIds:['attachment']},b.id)
  assert.equal(readSession(storage,b.id,tabB).game.lines.at(-1).text,'A 已提交')
  assert.equal(readSession(storage,b.id,tabB).draft.text,'B 未提交')
  activateSession(storage,tabA,'case-new')
  assert.equal(writeSession(storage,save,'case-new'),true)
  assert.equal(currentSession(storage,tabA),'case-new')
  assert.equal(currentSession(storage,tabB),'case-a')
  assert.equal(readSession(storage,'case-new',tabA).draft.text,'')
  assert.equal(readSession(storage,'case-a',tabB).draft.cardIds[0],'attachment')
})
