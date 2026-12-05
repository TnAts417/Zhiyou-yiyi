import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
registerHooks({resolve(specifier, context, next) {
  if (specifier === './case' && context.parentURL.endsWith('/lib/game.ts')) return next('./case.ts',context)
  return next(specifier,context)
}})
const {begin, applyMove, advance, editClaim, opponentTargets} = await import('../lib/game.ts')

const reply = {reason:'已记录', dialogue:'需要再比较', emotion:'neutral', events:[], proposal:null, mode:'模型演示', sustained:false}

test('双方开庭，追问留在本轮，玩家推进才加轮', () => {
  const game = begin('正方', '')
  assert.match(game.topic, /读研三年/)
  assert.notEqual(game.lines[0].text, begin('反方','').lines[0].text)
  const target = opponentTargets(game)[0].id
  const updated = applyMove(game, {action:'追问',text:'依据是什么？',target,replacement:'',cardIds:[]}, reply)
  assert.equal(updated.round, 1)
  assert.equal(updated.lines[1].target, target)
  assert.equal(updated.lines[3].round, 1)
  assert.equal(advance(updated).round, 2)
})

test('收录独立于举证，修正保留旧观点，撤回和搁置即刻生效', () => {
  const game = {...begin('正方','研究训练值得投入'), cards:[{id:'demo-1',title:'模拟材料',summary:'示例',type:'经验',source:'demo',relevance:'仅限示例'}]}
  const move = {action:'回应',text:'有指导才值得投入',target:'',replacement:'',cardIds:['demo-1']}
  const responded = applyMove(game, move, reply)
  assert.deepEqual(responded.lines[1].cardIds, [])
  const amended = editClaim(responded,{...move,action:'修正',target:'initial',replacement:'优质指导值得投入'})
  assert.equal(amended.claims[0].text, game.initial)
  assert.equal(amended.claims[0].status,'已修正')
  const changed = amended.claims.at(-1)
  assert.equal(changed.previousId,'initial')
  for(const action of ['撤回','搁置']) {
    const edited = editClaim(amended,{...move,action,target:changed.id,text:'',replacement:''})
    assert.equal(edited.claims.at(-1).status,'已'+action)
    assert.equal(edited.round,1)
  }
})
