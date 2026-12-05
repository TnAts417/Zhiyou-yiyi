// Real Court UI with intercepted, explicitly simulated API responses. No remote services.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRequire, registerHooks} from 'node:module'
registerHooks({resolve(specifier, context, next) {
  if (context.parentURL?.endsWith('/lib/game.ts') && specifier === './case') return next('./case.ts',context)
  return next(specifier,context)
}})
const {begin} = await import('../../lib/game.ts')
const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
const temp = resolve('tmp/effects-browser')
await mkdir(temp,{recursive:true})
process.env.TEMP = temp; process.env.TMP = temp
const {chromium} = createRequire(import.meta.url)(option('--playwright','playwright'))
const browser = await chromium.launch({headless:true,executablePath:option('--browser',undefined),args:['--no-sandbox','--no-proxy-server']})
const context = await browser.newContext({viewport:{width:1280,height:900}})
const page = await context.newPage()
const base = option('--url','http://127.0.0.1:3000')
const errors = []
page.on('pageerror',error => errors.push(error.message))
const button = name => page.getByRole('button',{name,exact:true})
const effect = page.locator('[data-effect]')
const reply = {reason:'模拟：已确认具体问题',dialogue:'模拟：继续比较机会条件。',emotion:'thoughtful',events:[],proposal:null,mode:'演示',sustained:false}
let response = reply
let status = 200
let delay = 0
await page.route('**/api/debate',async route => {
  const result = response, resultStatus = status, wait = delay
  if (wait) await new Promise(resolve => setTimeout(resolve,wait))
  try {await route.fulfill({status:resultStatus,contentType:'application/json',body:JSON.stringify(result)})} catch {} // Request may be aborted by pause.
})
const initial = {...begin('正方',''),cards:[{id:'test-card',title:'模拟已收录证物',summary:'仅测试举证动画',type:'经验',source:'demo',relevance:'演示'}]}
await context.addInitScript(save => {
  if (!localStorage.getItem('effects-test-seeded')) {
    localStorage.setItem('zhiyou-court-v2',JSON.stringify(save))
    localStorage.setItem('effects-test-seeded','yes')
  }
},{game:initial,draft:{action:'回应',text:'',target:'',replacement:'',cardIds:[]},final:''})
async function absent() {await effect.waitFor({state:'detached'})}
async function skip() {await button('跳过演出').click(); await absent()}
async function send(action,text) {
  await button(action === '异议' ? '异议！' : action).click()
  await page.locator('textarea').fill(text)
  await button('提交' + action).click()
}
async function saved() {return page.evaluate(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game)}
try {
  await page.goto(base)
  await button('继续上次探索').click()
  await absent()
  await send('异议','测试未成立异议')
  await button('提交回应').waitFor()
  await absent()
  response = {...reply,sustained:true}
  await send('异议','测试已成立异议')
  await effect.waitFor(); assert.equal(await effect.getAttribute('data-effect'),'objection'); await skip()
  console.log('PASS real Court bridge: sustained objection only')
  response = reply
  await send('追问','测试追问提交')
  await effect.waitFor(); assert.equal(await effect.getAttribute('data-effect'),'press'); await skip()
  await button('举证').click()
  await page.getByLabel('模拟已收录证物（演示）').check()
  await absent() // Selecting a card is not presenting it.
  await page.locator('textarea').fill('这张模拟证物用于比较具体的机会条件。')
  await button('提交举证').click()
  await effect.waitFor(); assert.equal(await effect.getAttribute('data-effect'),'present'); await skip()
  assert.deepEqual((await saved()).lines.filter(line => line.speaker === 'user').at(-1).cardIds,['test-card'])
  console.log('PASS real Court bridge: press/present after commit; selecting evidence does not play')
  status = 500; response = {error:'模拟接口失败'}
  await send('追问','测试请求失败')
  await page.getByText('模拟接口失败',{exact:true}).waitFor(); await absent()
  status = 200; response = reply
  await send('追问','重试成功')
  await effect.waitFor()
  const round = (await saved()).round
  await button('暂停调查').click(); await absent()
  await page.getByRole('button',{name:/^返回法庭 · 已收录/}).click()
  assert.equal((await saved()).round,round); await absent()
  delay = 600
  await send('追问','测试晚到响应')
  await button('暂停调查').click()
  await page.waitForTimeout(850)
  await absent()
  await page.getByRole('button',{name:/^返回法庭 · 已收录/}).click()
  assert.equal((await saved()).lines.some(line => line.text === '测试晚到响应'),false)
  console.log('PASS real Court bridge: API failure, pause and aborted late response do not play or advance round')
  delay = 0
  const proposal = {discovery:'模拟候选：需要比较具体机会',quote:'本轮测试已讨论条件差异',question:'模拟新问题：两个具体机会如何比较？'}
  response = {...reply,proposal}
  await send('追问','测试逆转候选')
  await effect.waitFor(); assert.equal(await effect.getAttribute('data-effect'),'press'); await skip()
  await button('查看新的辩题建议').click()
  await absent()
  await button('接受逆转').click()
  await effect.waitFor(); assert.equal(await effect.getAttribute('data-effect'),'reversal')
  const after = await saved()
  assert.equal(after.topic,proposal.question)
  assert.equal(after.history.at(-1).decision,'接受逆转')
  await skip()
  await page.reload(); await button('继续上次探索').click(); await absent()
  assert.equal((await saved()).topic,proposal.question)
  await button('结束探索').click(); await absent()
  assert.deepEqual(errors,[])
  console.log('PASS real Court bridge: candidate waits for confirmation; accept commits before visual; refresh never replays history; closing cancels')
} finally {await browser.close()}
