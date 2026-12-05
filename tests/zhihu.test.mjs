import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

registerHooks({resolve(specifier, context, next) {
  if (context.parentURL?.endsWith('/lib/zhihu.ts') && ['./locations','./ai'].includes(specifier)) {
    return next(specifier + '.ts', context)
  }
  return next(specifier, context)
}})

const {investigate} = await import('../lib/zhihu.ts')

test('知乎搜索摘要保留来源、初判、读取范围和更新时间', async () => {
  const previousSecret = process.env.ZHIHU_ACCESS_SECRET
  const previousModelKey = process.env.LLM_API_KEY
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  delete process.env.LLM_API_KEY
  globalThis.fetch = async url => {
    assert.equal(new URL(url).searchParams.get('Query'), '本科毕业 直接工作 系统分析能力 研究 数据对比 能力培养')
    return Response.json({Code:0, Data:{Items:[{
    Title:'读研与就业经历', ContentType:'Answer', ContentID:'123',
    ContentText:'我毕业后入职，后来比较过读研和工作的机会成本。',
    Url:'https://www.zhihu.com/question/1/answer/123', AuthorName:'测试作者', EditTime:1735689600,
    }]}})
  }
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'archive',depth:'guided',keywords:''})
    assert.equal(result.mode, 'zhihu')
    assert.equal(result.cards.length, 1)
    const card = result.cards[0]
    assert.equal(card.sourceType, '回答')
    assert.equal(card.materialType, '个人经验')
    assert.equal(card.readScope, '仅搜索摘要')
    assert.equal(card.updatedAt, '2025-01-01')
    assert.equal(card.argumentRole, '待判断')
    assert.match(card.relevance, /仍需核对原文/)
  } finally {
    globalThis.fetch = previousFetch
    if (previousSecret === undefined) delete process.env.ZHIHU_ACCESS_SECRET
    else process.env.ZHIHU_ACCESS_SECRET = previousSecret
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('四个地点结合争点和调查目标生成不同检索词，深度调查保留手填词', async () => {
  const previousModelKey = process.env.LLM_API_KEY
  delete process.env.LLM_API_KEY
  const argument = '本科毕业后直接工作，很难培养系统的分析能力'
  const topic = '读研与就业'
  const goal = '核对工作岗位是否也能培养分析能力'
  const actual = []
  const provider = {async search(query) {actual.push(query); return []}}
  const places = ['archive','witness','counterexample','forum']
  const strategies = ['研究 数据对比 能力培养','职场经历 项目训练 个人经验','工作实践 项目训练 反例','职业发展 教育选择 观点']
  try {
    for (const [index, place] of places.entries()) {
      const defaultResult = await investigate({topic,argument,context:'',place,depth:'guided',keywords:''}, provider)
      assert.equal(defaultResult.query, `本科毕业 直接工作 系统分析能力 ${strategies[index]}`)
      const result = await investigate({topic,argument,context:'',place,depth:'guided',keywords:goal}, provider)
      assert.equal(result.query, `本科毕业 直接工作 系统分析能力 ${goal} ${strategies[index]}`)
    }
    assert.equal(new Set(actual.filter((_, index) => index % 2 === 0)).size, 4)
    assert.equal(new Set(actual.filter((_, index) => index % 2 === 1)).size, 4)
    for (const place of places) {
      const result = await investigate({topic,argument,context:'',place,depth:'deep',keywords:'岗位 项目分析'}, provider)
      assert.equal(result.query, '岗位 项目分析')
    }
    const quick = await investigate({topic,argument,context:'',place:'forum',depth:'quick',keywords:''}, provider)
    assert.equal(quick.place, 'archive')
    assert.equal(quick.query, '本科毕业 直接工作 系统分析能力 研究 数据对比 能力培养')
  } finally {
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})
