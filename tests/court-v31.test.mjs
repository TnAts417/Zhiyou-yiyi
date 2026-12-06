import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s)&&!c.parentURL?.includes('/node_modules/'))return next(s+'.ts',c);return next(s,c)}});
const {courtIdentity}=await import('../features/ui-skeleton/court-identity.ts');
const {CourtRequestGuard}=await import('../features/ui-skeleton/court-request-guard.ts');
const {begin,applyMove,opponentTargets}=await import('../lib/game.ts');
const {courtResultEvents}=await import('../features/ui-skeleton/court-fx.ts');
const {projectCourt}=await import('../features/ui-skeleton/live-court.ts');
const {initialState}=await import('../features/ui-skeleton/state.ts');

test('physical blue/pro defense and red/con prosecution never swap with player control',()=>{
  const pro=courtIdentity('正方'),con=courtIdentity('反方');
  assert.equal(pro.player.identity,'defense');assert.equal(pro.opponent.identity,'prosecution');
  assert.equal(con.player.identity,'prosecution');assert.equal(con.opponent.identity,'defense');
  assert.equal(con.left.control,'对席');assert.equal(con.left.side,'正方');assert.equal(con.right.control,'我方');
});
test('one request per session, cancellation invalidates old results across remounts and revisions',()=>{
  const guard=new CourtRequestGuard();const a=guard.begin('a');assert.ok(a);assert.equal(guard.begin('b'),null);
  guard.cancel();assert.equal(a.controller.signal.aborted,true);assert.equal(guard.accepts(a),false);
  const b=guard.begin('b');guard.finish(a);assert.equal(guard.accepts(b),true);
  guard.finish(b);assert.equal(guard.busy,false);assert.equal(guard.accepts(b),false);
});
test('committed action identifiers are idempotent and preserve result mode',()=>{
  const game=begin('反方','');const move={action:'回应',text:'我会比较实际指导条件。',target:opponentTargets(game)[0].id,replacement:'',cardIds:[],id:'stable-action'};
  const r={reason:'按实际条件比较',dialogue:'需要比较两边的条件。',emotion:'neutral',events:[],proposal:null,mode:'真实模型',support:'无需裁定',sustained:false,basisCardIds:[],playerClaim:null,opponentClaim:null,question:null,change:null};
  const next=applyMove(game,move,r);assert.equal(next.lines.at(-3).actionId,'stable-action');assert.equal(next.lines.at(-3).mode,'真实模型');
  assert.equal(applyMove(next,move,r),next);
});

test('confirmed evidence, ruling, reply, reversal and deepening stay in order and use actual affected side',()=>{
  const game=begin('反方',''),target=opponentTargets(game)[0];
  const card={id:'fixture',title:'隔离测试证物',summary:'材料原文',type:'案例',source:'demo',relevance:'条件'};
  game.cards=[card];
  const index=game.lines.length;
  const move={id:'ordered',action:'异议',target:target.id,text:'原主张需要条件。',cardIds:[card.id],replacement:''};
  const reply={mode:'测试结果',reason:'测试裁定',dialogue:'我撤回这个判断。新的范围需要调查。',emotion:'thoughtful',support:'得到支持',sustained:true,basisCardIds:[card.id],events:[],question:null,playerClaim:null,opponentClaim:null,
    change:{target:target.id,kind:'撤回',quote:null},reversal:{target,reason:'真实版本变化',quote:move.text,concession:'我撤回这个判断。',basisCardIds:[card.id]},proposal:{discovery:'范围未明',question:'什么条件会改变判断？',quote:'新的范围需要调查。'}};
  const next=applyMove(game,move,reply),events=courtResultEvents(next,index);
  assert.deepEqual(events.map(e=>e.kind),['evidence','ruling','reply','reversal','deepening']);
  assert.equal(events[3].actor,'反方');assert.equal(events[3].affected,'正方');
  assert.equal(events[0].evidenceId,card.id);assert.equal(events[3].targetClaimId,target.id);
  assert.equal(new Set(events.map(e=>e.id)).size,events.length);
  assert.ok(projectCourt(next,initialState).pendingDeepening.sourceText.includes('新的范围需要调查。'));
  const invalid={...next,claims:game.claims};
  assert.equal(courtResultEvents(invalid,index).some(e=>e.kind==='reversal'),false);
  assert.deepEqual(courtResultEvents(game,0),[]);
  const narrowed=applyMove(game,move,{...reply,change:{target:target.id,kind:'限定',quote:'只在特定条件下成立。'}});
  assert.equal(narrowed.claims.find(c=>c.id===target.id).status,'已限定');
  assert.equal(courtResultEvents(narrowed,index).some(e=>e.kind==='reversal'),true);
});

test('debate rejects a mismatched submitted version before invoking a model',async()=>{
  const {POST}=await import('../app/api/debate/route.ts');
  const game={...begin('正方',''),version:4};
  const response=await POST(new Request('http://localhost/api/debate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({game,action:'回应',text:'比较具体条件。',cardIds:[],actionId:'version-check',baseVersion:3})}));
  assert.equal(response.status,409);
  assert.match((await response.json()).error,/状态已变化/);
});
