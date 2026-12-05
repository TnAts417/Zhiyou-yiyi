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
  globalThis.fetch = async () => Response.json({Code:0, Data:{Items:[{
    Title:'读研与就业经历', ContentType:'Answer', ContentID:'123',
    ContentText:'我毕业后入职，后来比较过读研和工作的机会成本。',
    Url:'https://www.zhihu.com/question/1/answer/123', AuthorName:'测试作者', EditTime:1735689600,
  }]}})
  try {
    const result = await investigate({topic:'大学生是否应该读研？',argument:'读研与就业的取舍',context:'',place:'archive',depth:'deep',keywords:'读研 就业'})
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
