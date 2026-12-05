// Optional acceptance with an existing Playwright install. No app dependency or remote APIs.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const args=process.argv.slice(2)
const option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback
const base=option('--url','http://127.0.0.1:3000')
const temporary=resolve('tmp/visual-check/browser')
await mkdir(temporary,{recursive:true});process.env.TEMP=temporary;process.env.TMP=temporary
const {chromium}=createRequire(import.meta.url)(option('--playwright','playwright'))
const browser=await chromium.launch({headless:true,executablePath:option('--browser',undefined),args:['--no-sandbox','--no-proxy-server']})
const context=await browser.newContext({viewport:{width:1600,height:1000}})
const page=await context.newPage(),errors=[],failed=[],api=[],report=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('response',response=>{if(response.url().includes('/assets/')&&!response.ok()&&response.status()!==304)failed.push({url:response.url(),status:response.status()})})
page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/api/'))api.push(request.url())})
const button=name=>page.getByRole('button',{name,exact:true})
const check=message=>{report.push(message);console.log('PASS '+message)}
const storageKey='zhiyouyiyi.dev.scene-presets.v1'
async function imagesReady(){await page.waitForFunction(()=>[...document.querySelectorAll('[data-scene] img')].every(image=>image.complete&&image.naturalWidth>0))}
try{
  if(args.includes('--production')){
    for(const path of ['/dev/ui','/dev/scenes','/dev/effects'])assert.equal((await page.goto(base+path)).status(),404)
    check('Production: all three development routes return 404')
  }else if(args.includes('--expressions-only')){
    await page.goto(base+'/dev/scenes');await imagesReady()
    const storageBefore=await page.evaluate(()=>JSON.stringify({...localStorage}))
    for(const [identity,variants] of Object.entries({defense:['confident','thoughtful','downcast','objection','surprised'],prosecution:['counterattack','thoughtful','acknowledging','confident','surprised']})){
      await page.getByLabel('角色组合',{exact:true}).selectOption(identity)
      const selection=page.getByLabel(identity+'立绘',{exact:true})
      assert.equal(await selection.locator('option').count(),6)
      for(const variant of variants){
        const id=identity+'-'+variant
        await selection.selectOption(id);await imagesReady()
        const sprite=page.locator(`[data-asset-id="${id}"]`),image=sprite.locator('img')
        assert.equal(await sprite.count(),1)
        assert.equal(await image.getAttribute('src'),`/assets/characters/${identity}/${variant}.png`)
        const naturalRatio=await image.evaluate(element=>element.naturalWidth/element.naturalHeight),box=await image.boundingBox()
        assert.ok(Math.abs(box.width/box.height-naturalRatio)<.01,'sprite preserves PNG aspect ratio')
        assert.match(await sprite.getAttribute('style'),/bottom: 12%/)
        if(variant==='objection'||variant==='counterattack')await page.locator('[data-scene]').screenshot({path:resolve(temporary,id+'.png')})
      }
    }
    assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),storageBefore)
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(api,[])
    check('Expressions: 10 actual transparent variants selectable through runtime index; 6 options per identity, preserved aspect/baseline, no failed requests or save/API changes')
  }else{
    if(!args.includes('--fallback-only')){
    assert.equal((await page.goto(base+'/dev/ui')).status(),200)
    await button('主要操作').click();assert.match(await page.getByRole('status').first().innerText(),/主要按钮已点击/)
    const before=await page.getByRole('status').first().innerText()
    await page.getByRole('button',{name:'处理中…',exact:true}).evaluate(element=>element.click())
    assert.equal(await page.getByRole('status').first().innerText(),before)
    const input=page.getByLabel('检索输入',{exact:true})
    await input.fill('中文组合输入');await input.dispatchEvent('compositionstart');await input.press('Enter')
    assert.equal(await page.getByRole('status').first().innerText(),before)
    await input.dispatchEvent('compositionend');await input.press('Enter')
    assert.match(await page.getByRole('status').first().innerText(),/输入提交：中文组合输入/)
    await button('长对话').click();await button('显示全文').click()
    const dialogue=page.getByLabel('角色对话').first()
    assert.ok((await dialogue.innerText()).includes('相同的三年'))
    await button('空对话').click();await page.getByText('暂无对话',{exact:true}).waitFor()
    const trigger=button('打开弹窗');await trigger.click()
    const modal=page.getByRole('dialog');await modal.waitFor()
    for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert.equal(await modal.evaluate(element=>element.contains(document.activeElement)),true)}
    await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'})
    assert.equal(await trigger.evaluate(element=>element===document.activeElement),true)
    await button('展示成就提示').click();await button('关闭成就提示').click()
    assert.equal(await page.getByRole('link',{name:'查看提供的来源链接',exact:true}).count(),1)
    await button('小窗口预览').click()
    await page.screenshot({path:resolve(temporary,'ui-gallery-1600.png'),fullPage:true})
    check('UI: real buttons, loading prevention, IME Enter, short/long/empty dialogue, modal focus/Escape/return focus, toast, source states')
    await page.setViewportSize({width:390,height:844})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    await page.screenshot({path:resolve(temporary,'ui-gallery-390.png'),fullPage:true})
    check('UI: narrow viewport remains accessible without horizontal page overflow')

    await page.setViewportSize({width:1600,height:1000})
    await page.goto(base+'/dev/scenes');await imagesReady()
    await page.evaluate(()=>{localStorage.setItem('zhiyou-court-v2','sentinel-do-not-read-or-write');localStorage.setItem('effects-sentinel','unchanged')})
    const sentinel=await page.evaluate(()=>localStorage.getItem('zhiyou-court-v2'))
    const stage=page.locator('[data-scene]')
    await page.getByLabel('defense X %',{exact:true}).fill('31')
    assert.match(await stage.locator('[data-character=defense]').getAttribute('style'),/left: 31%/)
    await page.getByLabel('场景',{exact:true}).selectOption('archive')
    await page.getByLabel('defense X %',{exact:true}).fill('63')
    await page.getByLabel('场景',{exact:true}).selectOption('courtroom')
    assert.equal(await page.getByLabel('defense X %',{exact:true}).inputValue(),'31')
    await button('保存场景预设').click();await page.reload();await imagesReady()
    await page.getByRole('status').first().filter({hasText:'已恢复独立场景草稿'}).waitFor()
    assert.equal(await page.getByLabel('defense X %',{exact:true}).inputValue(),'31')
    await button('复制当前 JSON').click()
    const exported=JSON.parse(await page.getByLabel('场景 JSON（schemaVersion: 1）').inputValue())
    assert.equal(exported.scenes[0].sprites[0].xPercent,31)
    const invalid=structuredClone(exported);invalid.scenes[0].backgroundAssetId='https://bad.example/file.png'
    await page.getByLabel('场景 JSON（schemaVersion: 1）').fill(JSON.stringify(invalid));await button('校验并导入 JSON').click()
    assert.match(await page.getByRole('status').first().innerText(),/导入失败/)
    assert.equal(await page.getByLabel('defense X %',{exact:true}).inputValue(),'31')
    exported.scenes[0].sprites[0].xPercent=36
    await page.getByLabel('场景 JSON（schemaVersion: 1）').fill(JSON.stringify(exported));await button('校验并导入 JSON').click()
    assert.equal(await page.getByLabel('defense X %',{exact:true}).inputValue(),'36')
    const downloadPromise=page.waitForEvent('download');await button('导出全部 JSON').click();const download=await downloadPromise
    assert.equal(download.suggestedFilename(),'zhiyou-scene-presets-v1.json')
    await button('恢复当前默认').click();assert.equal(await page.getByLabel('defense X %',{exact:true}).inputValue(),'25')
    assert.equal(await page.evaluate(()=>localStorage.getItem('zhiyou-court-v2')),sentinel)
    const keys=await page.evaluate(()=>Object.keys(localStorage))
    assert.deepEqual(keys.sort(),['zhiyou-court-v2','effects-sentinel',storageKey].sort())
    check('Scenes: immediate parameters, independent drafts, refresh, save, JSON copy/download, atomic invalid import, valid import, defaults; game storage untouched')

    await page.getByLabel('角色组合',{exact:true}).selectOption('judge')
    for(const value of ['judge-neutral','judge-listening','judge-gavel','judge-surprised']){
      await page.getByLabel('judge立绘',{exact:true}).selectOption(value);await imagesReady()
      const image=stage.locator('[data-character=judge] img')
      assert.ok(await image.evaluate(element=>element.naturalWidth>0))
      await page.screenshot({path:resolve(temporary,value+'.png')})
    }
    await page.getByLabel('场景',{exact:true}).selectOption('courtroom')
    for(const kind of ['异议','追问','举证','认知逆转']){
      await page.getByLabel('播放速度',{exact:true}).selectOption('.5'.replace(/^\./,'0.'))
      await button(kind).last().click();await page.locator('[data-effect]').waitFor()
      await page.getByRole('button',{name:'跳过演出',exact:true}).click();await page.locator('[data-effect]').waitFor({state:'detached'})
    }
    await button('重播').click();await page.locator('[data-effect]').waitFor()
    await page.getByLabel('场景',{exact:true}).selectOption('archive');await page.locator('[data-effect]').waitFor({state:'detached'})
    await page.getByLabel('减少动态效果',{exact:false}).check();await button('认知逆转').click();await page.locator('[data-effect]').waitFor()
    assert.equal(await page.locator('[data-effect]').getAttribute('data-motion'),'reduced')
    await button('清除 / 模拟暂停').click();await page.locator('[data-effect]').waitFor({state:'detached'})
    check('Scenes: all supplemental transparent judge variants, original effect Overlay, skip/replay, scene switch cancellation and reduced motion')

    for(const scene of ['case-hall','courtroom','investigation','archive','witness','counterexample','forum','verdict']){
      await page.getByLabel('场景',{exact:true}).selectOption(scene);await imagesReady()
    }
    await page.getByLabel('场景',{exact:true}).selectOption('courtroom');await imagesReady()
    for(const [width,height] of [[1920,1080],[1600,900],[1280,720],[390,844]]){
      await page.setViewportSize({width,height});await page.getByLabel('分辨率',{exact:true}).selectOption(width===390?'current':String(width))
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      const box=await stage.boundingBox();assert.ok(Math.abs(box.width/box.height-16/9)<.02)
      await page.screenshot({path:resolve(temporary,`scene-${width}.png`),fullPage:true})
      await stage.screenshot({path:resolve(temporary,`scene-stage-${width}.png`)})
    }
    await button('长中文').click();assert.ok((await page.getByLabel('角色对话').innerText()).length>300)
    await page.getByLabel('显示公共 UI',{exact:true}).uncheck();assert.equal(await page.getByLabel('角色对话').count(),0)
    await page.getByLabel('显示公共 UI',{exact:true}).check()
    check('Scenes: all 8 backgrounds, 1920/1600/1280 and 390 viewport, 16:9, long Chinese, pure-scene mode')
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(api,[])
    check('Normal UI/scenes: no API requests, runtime errors or failed asset requests')
    }

    const fallback=await browser.newPage()
    await fallback.route('**/assets/backgrounds/courtroom.png',route=>route.fulfill({status:404,body:'missing'}))
    await fallback.route('**/assets/characters/defense/neutral.png',route=>route.fulfill({status:404,body:'missing'}))
    await fallback.goto(base+'/dev/scenes')
    await fallback.getByText('场景未能载入 · 统一纯色回退',{exact:true}).waitFor();await fallback.getByText('人物素材缺失',{exact:true}).waitFor()
    await fallback.screenshot({path:resolve(temporary,'image-fallback.png'),fullPage:true})
    await fallback.close()
    const corrupt=await context.newPage();await corrupt.goto(base+'/dev/scenes');await corrupt.evaluate(key=>localStorage.setItem(key,'broken JSON'),storageKey);await corrupt.reload()
    await corrupt.getByRole('status').first().filter({hasText:'无法恢复场景草稿'}).waitFor();await corrupt.close()
    const blocked=await browser.newPage()
    await blocked.addInitScript(()=>{Storage.prototype.getItem=()=>{throw new Error('blocked')};Storage.prototype.setItem=()=>{throw new Error('blocked')}})
    await blocked.goto(base+'/dev/scenes');await blocked.getByRole('button',{name:'保存场景预设',exact:true}).click();await blocked.getByRole('status').first().filter({hasText:'保存失败'}).waitFor();await blocked.close()
    check('Failure paths: background/character 404 placeholders, corrupt presets, disabled storage remain usable')
  }
  await writeFile(resolve(temporary,'report'+(args.includes('--production')?'-production':args.includes('--expressions-only')?'-expressions':'')+'.json'),JSON.stringify(report,null,2))
}catch(error){await page.screenshot({path:resolve(temporary,'failure.png'),fullPage:true}).catch(()=>{});throw error}
finally{await browser.close()}
