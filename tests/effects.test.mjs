import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
registerHooks({resolve(specifier, context, next) {
  if ((context.parentURL?.includes('/components/effects/') || context.parentURL?.endsWith('/lib/game.ts'))
    && specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(specifier + '.ts', context)
  return next(specifier, context)
}})
const {EffectController} = await import('../components/effects/effect-controller.ts')
const {effectConfig, effectKinds, effectTiming, playbackSpeed} = await import('../components/effects/effect-config.ts')
const {effectForMove, effectForDecision} = await import('../components/effects/effect-adapter.ts')
const {begin, decide, emptyMove} = await import('../lib/game.ts')
const reply = {reason:'具体异议成立', dialogue:'继续比较条件', emotion:'neutral', events:[], proposal:null, mode:'演示', sustained:true}
const proposal = {discovery:'机会的具体条件比身份标签更重要', quote:'双方已经讨论指导资源与岗位差异', question:'怎样比较两个具体机会？'}

test('四张真实 RGBA PNG 及独立动画时序配置存在', () => {
  assert.deepEqual(effectKinds.map(kind => effectConfig[kind].durationMs), [1050,850,1100,2200])
  for (const kind of effectKinds) {
    const config = effectConfig[kind]
    const png = readFileSync(new URL('../public' + config.src, import.meta.url))
    assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png[25], 6, 'PNG keeps RGBA color type')
    assert.ok(config.shade <= .35)
    assert.ok(config.delayMs + config.enterMs < config.durationMs - config.exitMs)
    assert.equal(effectTiming(kind,true).durationMs,450)
  }
  assert.equal(playbackSpeed(NaN),1)
  assert.equal(playbackSpeed(-5),.25)
  assert.equal(playbackSpeed(20),2)
})

test('同一 ID 在播放、等待、结束及取消后都不重播；回调只调用一次', () => {
  const completed = []
  const player = new EffectController((...args) => completed.push(args))
  const event = {id:'action-1', kind:'press'}
  assert.equal(player.play(event),true)
  assert.equal(player.play({...event}),false)
  player.skip()
  player.finish(event.id,'completed')
  player.cancel()
  assert.deepEqual(completed,[['action-1','skipped']])
  assert.equal(player.play(event),false)
  player.play({id:'action-2',kind:'press'})
  player.play({id:'action-3',kind:'present'})
  assert.equal(player.play({id:'action-3',kind:'present'}),false)
  player.cancel()
  assert.equal(player.play({id:'action-3',kind:'present'}),false)
  assert.deepEqual(completed.slice(1),[['action-2','cancelled'],['action-3','cancelled']])
})

test('有界队列最多三个等待项，按顺序播放，旧回调不影响新事件', () => {
  const player = new EffectController()
  for (let i=0; i<4; i++) assert.equal(player.play({id:String(i),kind:'press'}),true)
  assert.equal(player.play({id:'overflow',kind:'present'}),false)
  assert.equal(player.getSnapshot().queued,3)
  player.finish('0','completed')
  assert.equal(player.getSnapshot().event.id,'1')
  player.finish('0','cancelled')
  assert.equal(player.getSnapshot().event.id,'1')
  for (const id of ['1','2','3']) player.finish(id,'completed')
  assert.deepEqual(player.getSnapshot(),{event:null,queued:0})
})

test('逆转打断当前与队列；暂停清空，恢复不会重播', () => {
  const completed = []
  const player = new EffectController((...args) => completed.push(args))
  player.play({id:'a',kind:'objection'})
  player.play({id:'b',kind:'press'})
  player.play({id:'c',kind:'reversal'})
  assert.deepEqual(player.getSnapshot(),{event:{id:'c',kind:'reversal'},queued:0})
  assert.deepEqual(completed,[['a','cancelled'],['b','cancelled']])
  player.cancel()
  player.finish('c','completed')
  assert.deepEqual(completed.at(-1),['c','cancelled'])
  assert.equal(completed.length,3)
  assert.deepEqual(player.getSnapshot(),{event:null,queued:0})
  assert.equal(player.play({id:'c',kind:'reversal'}),false)
})

test('无效事件不入队，有限去重记录与订阅清理', () => {
  const player = new EffectController()
  assert.equal(player.play({id:'',kind:'press'}),false)
  assert.equal(player.play({id:'bad',kind:'unknown'}),false)
  let changes = 0
  const unsubscribe = player.subscribe(() => changes++)
  for (let i=0;i<600;i++) {player.play({id:'event-'+i,kind:'press'});player.skip()}
  assert.equal(changes,1200)
  unsubscribe()
  player.cancel()
  assert.equal(changes,1200)
})

test('适配器只将有效目标、明确成立的异议及已收录证据映射为演出', () => {
  const game = begin('正方','')
  const move = {...emptyMove, action:'异议',target:'opponent-0',text:'推理缺少条件'}
  assert.deepEqual(effectForMove('1',game,move,reply),{id:'1',kind:'objection'})
  assert.equal(effectForMove('2',game,move,{...reply,sustained:false}),null)
  assert.equal(effectForMove('2',game,move,{...reply,sustained:undefined}),null)
  assert.equal(effectForMove('2',game,{...move,text:' '},reply),null)
  assert.equal(effectForMove('2',game,{...move,target:'opponent-999'},reply),null)
  assert.equal(effectForMove('2',{...game,phase:'investigation'},move,reply),null)
  assert.deepEqual(effectForMove('3',game,{...move,action:'追问'},reply),{id:'3',kind:'press'})
  assert.equal(effectForMove('4',game,{...move,action:'举证',cardIds:[]},reply),null)
  assert.equal(effectForMove('4',game,{...move,action:'举证',cardIds:['missing']},reply),null)
  const evidenceGame = {...game,cards:[{id:'collected'}]}
  assert.deepEqual(effectForMove('4',evidenceGame,{...move,action:'举证',cardIds:['collected']},reply),{id:'4',kind:'present'})
  assert.equal(effectForMove('5',game,{...move,action:'回应'},reply),null)
})

test('逆转只在接受且已提交新辩题时映射；候选、保留、搁置、缺依据均不播放', () => {
  const before = {...begin('正方',''),pending:proposal}
  assert.equal(effectForDecision('r',before,before,'接受逆转'),null)
  for (const decision of ['保留原辩题','暂时搁置']) assert.equal(effectForDecision('r',before,decide(before,proposal,decision),decision),null)
  const after = decide(before,proposal,'接受逆转')
  assert.deepEqual(effectForDecision('r',before,after,'接受逆转'),{id:'r',kind:'reversal'})
  assert.equal(effectForDecision('r',{...before,pending:null},after,'接受逆转'),null)
  assert.equal(effectForDecision('r',{...before,pending:{...proposal,quote:''}},after,'接受逆转'),null)
  assert.equal(effectForDecision('r',{...before,phase:'investigation'},after,'接受逆转'),null)
})
