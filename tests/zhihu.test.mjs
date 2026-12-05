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
    assert.equal(card.summary, '我毕业后入职，后来比较过读研和工作的机会成本。')
    assert.equal(card.courtUse, '补充了读研与就业的费用或收入比较背景。')
    assert.equal(card.limitation, '这是作者的个人经历，不能直接推及所有人或岗位。')
    assert.equal(card.relevance, card.courtUse)
    assert.equal(card.excerpt, card.summary)
  } finally {
    globalThis.fetch = previousFetch
    if (previousSecret === undefined) delete process.env.ZHIHU_ACCESS_SECRET
    else process.env.ZHIHU_ACCESS_SECRET = previousSecret
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('长搜索摘录保留全文线索，材料要点不超过80字，普通材料不编造使用限制', async () => {
  const previousSecret = process.env.ZHIHU_ACCESS_SECRET
  const previousModelKey = process.env.LLM_API_KEY
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  delete process.env.LLM_API_KEY
  const excerpt = '如果岗位有定期复盘，员工可以在项目中练习分析业务数据。缺少反馈时，同样的岗位不一定带来这种训练。' + '后续需要核对具体任务和反馈方式。'.repeat(5)
  const lateCondition = '作者先叙述岗位背景与一般培养安排，说明不同团队会有不同的工作节奏和项目分工，也介绍了实习与正式岗位的区别，以及需要比较培训资源与反馈频率，还讨论了入职培训、项目责任、同事协作和具体任务的差异。' + '如果岗位有定期复盘，员工才有机会反复练习分析数据。'
  globalThis.fetch = async () => Response.json({Code:0,Data:{Items:[{
    Title:'岗位训练条件',ContentType:'Article',ContentID:'long-1',ContentText:excerpt,
    Url:'https://www.zhihu.com/p/long-1',AuthorName:'测试作者',
  },{
    Title:'训练前提',ContentType:'Article',ContentID:'long-2',ContentText:lateCondition,
    Url:'https://www.zhihu.com/p/long-2',AuthorName:'另一位作者',
  }]}})
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'witness',depth:'deep',keywords:'岗位训练'},undefined)
    const card = result.cards[0]
    assert.ok(card.summary.length <= 80)
    assert.match(card.summary, /如果岗位有定期复盘/)
    assert.match(card.summary, /缺少反馈时/)
    assert.equal(card.excerpt, excerpt)
    assert.equal(card.limitation, null)
    assert.match(card.courtUse, /限定当前论点中“直接工作难培养系统分析能力”/)
    assert.ok(result.cards[1].summary.length <= 80)
    assert.match(result.cards[1].summary, /如果岗位有定期复盘/)
  } finally {
    globalThis.fetch = previousFetch
    if (previousSecret === undefined) delete process.env.ZHIHU_ACCESS_SECRET
    else process.env.ZHIHU_ACCESS_SECRET = previousSecret
    if (previousModelKey === undefined) delete process.env.LLM_API_KEY
    else process.env.LLM_API_KEY = previousModelKey
  }
})

test('模型按证据卡提示词整理用途和限制，作者链接与读取范围仍取知乎结果', async () => {
  const prior = Object.fromEntries(['ZHIHU_ACCESS_SECRET','LLM_API_KEY','LLM_MODEL','LLM_BASE_URL'].map(key => [key,process.env[key]]))
  const previousFetch = globalThis.fetch
  process.env.ZHIHU_ACCESS_SECRET = 'mock-secret'
  process.env.LLM_API_KEY = 'mock-model-key'
  process.env.LLM_MODEL = 'mock-model'
  process.env.LLM_BASE_URL = 'https://model.invalid/v1'
  globalThis.fetch = async (url, options) => {
    if (new URL(url).hostname === 'developer.zhihu.com') return Response.json({Code:0,Data:{Items:[{
      Title:'项目中的分析训练',ContentType:'Answer',ContentID:'model-1',
      ContentText:'如果岗位有导师反馈，我在项目中逐步学会分析数据。',
      Url:'https://www.zhihu.com/question/2/answer/model-1',AuthorName:'原作者',
    }]}})
    const body = JSON.parse(options.body)
    assert.match(body.messages[0].content, /summary.*80字/)
    assert.match(body.messages[0].content, /courtUse/)
    assert.match(body.messages[0].content, /limitation/)
    assert.match(body.messages[0].content, /否则必须返回 null/)
    assert.equal(JSON.parse(body.messages[1].content).cards[0].title, '项目中的分析训练')
    return Response.json({choices:[{message:{content:JSON.stringify({cards:[{
      id:'zhihu-Answer-model-1',summary:'作者称有导师反馈时，自己在工作项目中逐步学会分析数据。',
      courtUse:'可限定当前论点中“直接工作难培养分析能力”的判断：有反馈的岗位可能提供训练。',
      limitation:'这只是作者的个人经历，不能推及所有岗位。',
    }]})}}]})
  }
  try {
    const result = await investigate({topic:'读研与就业',argument:'本科毕业后直接工作，很难培养系统的分析能力',context:'',place:'witness',depth:'deep',keywords:'岗位训练'})
    const card = result.cards[0]
    assert.match(card.courtUse, /限定当前论点/)
    assert.match(card.summary, /有导师反馈时/)
    assert.match(card.limitation, /个人经历/)
    assert.equal(card.author, '原作者')
    assert.equal(card.readScope, '仅搜索摘要')
    assert.equal(card.url, 'https://www.zhihu.com/question/2/answer/model-1')
  } finally {
    globalThis.fetch = previousFetch
    for (const [key,value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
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
