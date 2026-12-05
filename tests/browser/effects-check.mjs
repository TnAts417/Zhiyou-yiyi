// Optional real-browser acceptance. Uses an existing Playwright install; no app dependency added.
// node tests/browser/effects-check.mjs --playwright <module-path> --browser <chrome-path> [--production]
import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'

const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
if (args.includes('--court-only')) {await import('./court-effects-check.mjs'); process.exit(0)}
const base = option('--url','http://localhost:3000')
const temp = resolve('tmp/effects-browser')
await mkdir(temp,{recursive:true})
process.env.TEMP = temp
process.env.TMP = temp
const {chromium} = createRequire(import.meta.url)(option('--playwright','playwright'))
const browser = await chromium.launch({headless:true, executablePath:option('--browser',undefined),
  args:['--no-sandbox','--no-proxy-server',`--disk-cache-dir=${temp}/cache`]})
const report = []
const errors = []
const failed = []
const api = []
const page = await browser.newPage({viewport:{width:1280,height:900}})
page.on('pageerror', error => errors.push(error.message))
page.on('response', response => {if (response.url().includes('/assets/effects/') && !response.ok()) failed.push(response.url())})
page.on('request', request => {if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url())})
const overlay = page.locator('[data-effect]')
const control = name => page.getByRole('button',{name,exact:true})
const sleep = ms => page.waitForTimeout(ms)
async function clear() {if (await control('跳过').isEnabled()) await control('跳过').click(); await overlay.waitFor({state:'detached'})}
async function click(name) {await control(name).click()}
async function absent() {await overlay.waitFor({state:'detached'})}
try {
  const response = await page.goto(base + '/dev/effects')
  if (args.includes('--production')) {
    assert.equal(response.status(),404)
    assert.equal(await page.getByRole('heading',{name:'特殊演出测试',exact:true}).count(),0)
    console.log('PASS production /dev/effects returns 404')
  } else {
    assert.equal(response.status(),200)
    await page.getByText('已加载',{exact:true}).nth(3).waitFor()
    await page.evaluate(() => localStorage.setItem('effects-acceptance-sentinel','untouched'))
    const storageBefore = await page.evaluate(() => JSON.stringify({...localStorage}))
    report.push('4 originals loaded without 404; standalone route is interactive')
    await page.getByLabel('播放速度').selectOption('0.5')
    for (const [name,kind] of [['异议','objection'],['追问','press'],['举证','present'],['认知逆转','reversal']]) {
      await click(name)
      await overlay.waitFor()
      const eventId = await overlay.getAttribute('data-event-id')
      assert.equal(await overlay.getAttribute('data-effect'),kind)
      await sleep(kind === 'reversal' ? 1900 : 600)
      const image = overlay.locator('img')
      assert.equal(await image.evaluate(element => element.complete && element.naturalWidth > 0),true)
      const box = await image.boundingBox(), stage = await page.getByLabel('演出预览舞台').locator('[data-background]').boundingBox()
      assert.ok(box.x >= stage.x && box.y >= stage.y && box.x + box.width <= stage.x + stage.width + 1 && box.y + box.height <= stage.y + stage.height + 1,'image remains inside stage')
      assert.ok(Math.abs(box.width / box.height - await image.evaluate(element => element.naturalWidth / element.naturalHeight)) < .01)
      if (kind === 'reversal') await page.screenshot({path:resolve(temp,'reversal-1280.png'),fullPage:true})
      await absent()
      assert.equal(await page.locator('li code').filter({hasText:new RegExp('^' + eventId + '$')}).count(),1,'completion callback occurs exactly once')
    }
    report.push('all 4 effects finish with distinct timing, natural aspect ratio and no residual overlay')
    await click('重播上一个'); await overlay.waitFor(); await click('跳过'); await absent()
    await page.getByLabel('播放速度').selectOption('1')
    await click('同一 ID 发送两次'); await overlay.waitFor(); await clear()
    await click('同一 ID 发送两次'); await absent()
    await page.getByRole('status').filter({hasText:'同一 ID 连续发送：第一次去重'}).waitFor()
    report.push('replay, skip and duplicate event ID controls work')
    await click('异议'); await click('追问'); await click('举证'); await click('认知逆转')
    assert.equal(await overlay.getAttribute('data-effect'),'reversal')
    await click('取消 / 模拟暂停'); await absent()
    await sleep(100)
    await click('恢复预览'); await absent()
    await click('模拟晚到响应'); await click('取消 / 模拟暂停'); await sleep(1200); await absent()
    await page.getByRole('status').filter({hasText:'晚到响应已丢弃'}).waitFor()
    await click('恢复预览')
    report.push('reversal interrupts queue; pause clears it; late response ignored')
    await click('模拟无效异议'); await absent()
    await click('模拟有效异议'); await overlay.waitFor(); await clear()
    await click('模拟保留原辩题'); await absent()
    await click('模拟搁置逆转'); await absent()
    await click('模拟接受逆转'); await overlay.waitFor(); assert.equal(await overlay.getAttribute('data-effect'),'reversal'); await clear()
    report.push('mock business adapter respects sustained objection and accepted/rejected/deferred reversal')
    await page.getByLabel('减少动态效果',{exact:false}).check()
    await click('异议'); await overlay.waitFor()
    assert.equal(await overlay.getAttribute('data-motion'),'reduced')
    assert.equal(await overlay.locator('img').evaluate(element => getComputedStyle(element.parentElement).transform),'none')
    await absent()
    await page.getByLabel('减少动态效果',{exact:false}).uncheck()
    await page.emulateMedia({reducedMotion:'reduce'})
    await click('追问'); await overlay.waitFor(); assert.equal(await overlay.getAttribute('data-motion'),'reduced'); await absent()
    await page.emulateMedia({reducedMotion:'no-preference'})
    report.push('manual and system reduced motion remove all translation and scale')
    await page.getByLabel('播放速度').selectOption('0.5')
    for (const viewport of [{width:1920,height:1080},{width:1280,height:720},{width:390,height:844}]) {
      await page.setViewportSize(viewport)
      for (const background of ['dark','light']) {
        await page.getByLabel('测试背景').selectOption(background)
        await click('异议'); await sleep(650)
        const image = overlay.locator('img')
        const stage = await page.locator('[data-background]').boundingBox(), box = await image.boundingBox()
        assert.ok(box.x >= stage.x - 1 && box.y >= stage.y - 1 && box.x+box.width <= stage.x+stage.width+1 && box.y+box.height <= stage.y+stage.height+1)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
        await page.screenshot({path:resolve(temp,`objection-${viewport.width}-${background}.png`),fullPage:true})
        await clear()
      }
    }
    report.push('1920×1080, 1280×720, 390×844; light/dark backgrounds; no clipping or horizontal scroll')
    await page.setViewportSize({width:1280,height:900})
    await click('异议')
    const skip = control('跳过演出'); await skip.focus(); await page.keyboard.press('Enter'); await absent()
    report.push('overlay skip is keyboard operable')
    assert.equal(await page.evaluate(() => JSON.stringify({...localStorage})),storageBefore)
    assert.deepEqual(api,[])
    assert.deepEqual(errors,[])
    assert.deepEqual(failed,[])
    report.push('no API requests, save writes, page errors or failed original assets')

    // A fresh context bypasses the successful preload cache. Missing PNG still finishes via text.
    const fallback = await browser.newPage()
    await fallback.route('**/assets/effects/objection.png', route => route.fulfill({status:404,body:'missing'}))
    await fallback.goto(base + '/dev/effects')
    await fallback.getByText('加载失败',{exact:true}).waitFor()
    await fallback.getByLabel('播放速度').selectOption('0.5')
    await fallback.getByRole('button',{name:'异议',exact:true}).click()
    await fallback.getByText('图片未能载入，已使用文字演出').waitFor()
    await fallback.locator('[data-effect]').waitFor({state:'detached'})
    await fallback.unroute('**/assets/effects/objection.png')
    await fallback.getByRole('button',{name:'重试加载检查',exact:true}).click()
    await fallback.getByText('已加载',{exact:true}).nth(3).waitFor()
    await fallback.getByRole('button',{name:'异议',exact:true}).click()
    await fallback.locator('[data-effect] img').waitFor()
    await fallback.getByRole('button',{name:'跳过演出',exact:true}).click()
    report.push('missing PNG gives bounded text fallback; retry restores original image')
    await fallback.close()
    console.log(report.map(item => 'PASS ' + item).join('\n'))
    await writeFile(resolve(temp,'report.json'),JSON.stringify(report,null,2))
  }
} finally {await browser.close()}
if (args.includes('--court') && !args.includes('--production')) await import('./court-effects-check.mjs')
