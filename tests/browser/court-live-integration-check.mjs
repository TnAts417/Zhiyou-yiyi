import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire, registerHooks } from 'node:module';

registerHooks({resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (error) {
    if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
    throw error;
  }
}});
const { begin, emptyMove } = await import('../../lib/game.ts');
const { dossierCase } = await import('../../features/ui-skeleton/live-case.ts');
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const { chromium } = createRequire(import.meta.url)(option('--playwright', 'playwright'));
const base = option('--url', 'http://127.0.0.1:3216');
const out = resolve('outputs/court-live-integration');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({headless:true, executablePath:option('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const checks = [], errors = [], investigationReceipts=[];
const check = name => { checks.push(name); console.log('PASS ' + name); };
const readSave = page => page.evaluate(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function seed(context) {
  // Add one issue only in this isolated fixture to exercise the engine's advance path.
  const definition = {...dossierCase, issues:[...dossierCase.issues, {title:'反馈条件',openings:{正方:'工作与读研都需要实际反馈，怎样核对？',反方:'训练需要反馈，怎样比较两条路径？'}}]};
  const game = begin('正方', '我认为读研需要结合目标和实际指导条件判断。', definition);
  game.cards = [{id:'integration-demo',title:'阶段整合演示证物',summary:'有固定反馈与完整项目经历的岗位也能提供系统训练。',type:'案例',source:'demo',relevance:'比较反馈条件',limitation:'演示材料，不能代替真实来源。'}];
  await context.addInitScript(save => {
    if (!localStorage.getItem('integration-seeded')) {
      localStorage.setItem('zhiyou-court-v2', JSON.stringify(save));
      localStorage.setItem('integration-seeded', '1');
    }
  }, {game,draft:emptyMove,final:'',view:{screen:'court',hasSession:true,side:'pro',courtSpeaker:'opponent',composing:false,activeReversalId:null},atEntrance:false});
}
async function ready(page) {
  await page.locator('[data-court-stage]').waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-court-stage] img')].every(image => image.complete && image.naturalWidth > 0));
  await page.evaluate(() => document.fonts.ready);
}
try {
  for (const [width,height] of [[1440,1000],[390,844],[844,390]]) {
    const context = await browser.newContext({viewport:{width,height}});
    await seed(context);
    const page = await context.newPage();
    page.setDefaultTimeout(Number(option('--timeout', '12000')));
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await ready(page);
    assert.equal(await page.locator('[data-court-effect]').count(), 0);
    assert.equal(await page.locator('[data-camera-world]').evaluate(el => getComputedStyle(el).transform), 'none');
    for (const action of await page.locator('[data-archive-action]').all()) {
      const box = await action.boundingBox();
      assert.ok(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, JSON.stringify({width,height,box}));
    }
    await page.screenshot({path:resolve(out, `court-${width}x${height}.png`),fullPage:true});
    check(`正式会话恢复、V3 场景、固定机位与操作可见 ${width}x${height}`);
    if (width !== 1440) { await context.close(); continue; }
    const button = name => page.getByRole('button', {name, exact:typeof name === 'string'});
    const before = (await readSave(page)).game.lines.length;
    let fail = true, debateRequests = 0;
    page.on('request', request => { if (request.url().endsWith('/api/debate')) debateRequests++; });
    await page.route('**/api/debate', async route => {
      if (fail) { fail = false; await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'临时故障（隔离回归测试）'})}); }
      else await route.continue();
    });
    await page.locator('[data-action="回应"]').click();
    await page.locator('#ui-draft').fill('我认为需要比较实际指导与项目责任，不能只比较收入。');
    await button(/^提交回应/).click();
    await page.getByText('临时故障（隔离回归测试）', {exact:true}).waitFor();
    assert.equal((await readSave(page)).game.lines.length, before);
    assert.ok((await page.locator('#ui-draft').inputValue()).includes('实际指导'));
    // A fast error can be visible while the editor is still exiting. Retry only after restoration,
    // just as a user must wait until the real submit control becomes available.
    await page.locator('[data-action-panel] [type=submit]:enabled').waitFor();
    await page.locator('form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length > n, before);
    await page.getByRole('dialog').waitFor({state:'detached'});
    await page.waitForFunction(() => !document.querySelector('[data-court-fx]'),null,{timeout:20000});
    assert.equal(debateRequests, 2);
    check('正式 API 提交、失败保留草稿、重试成功且重复提交只发一个请求');

    await page.locator('[data-action="追问"]').click();
    await page.locator('#ui-draft').fill('这份未提交草稿需要跨刷新保留。');
    await page.reload();
    await ready(page);
    assert.equal(await page.locator('#ui-draft').inputValue(), '这份未提交草稿需要跨刷新保留。');
    await button('关闭追问陈述').click();
    assert.equal(await page.locator('[data-court-effect]').count(), 0);
    check('正式存档保留草稿，恢复历史不重播演出');

    await button('← 返回大厅').click();
    await page.locator('[data-door="investigation"]').click();
    await button('调查此处 →').click();
    await button('开始调查 →').click();
    await page.waitForFunction(()=>{const result=JSON.parse(localStorage.getItem('zhiyou-court-v2')).investigationWorkspace?.archive?.result;return result&&result.status!=='unprocessed'});
    const inquiry=(await readSave(page)).investigationWorkspace.archive.result;
    investigationReceipts.push({status:inquiry.status,mode:inquiry.mode,controlledAnalysisRetry:false});
    if(inquiry.status!=='ready'){
      // Real search/analysis can correctly stop at uncollectable leads without an external model.
      assert.equal(inquiry.status,'analysis_error');assert.equal(inquiry.cards.length,0);
      assert.equal(await button('收录资料卡').count(),0);assert.ok(inquiry.sources.length>0);
      const cardsBeforeRetry=(await readSave(page)).game.cards.length;
      assert.ok((await readSave(page)).searchHistory.records.at(-1).cardKeys.length>0);
      // Explicit isolated transport fixture covers the successful retry/collection UI;
      // it is not reported as a real model analysis result.
      await page.route('**/api/investigate',async route=>{
        const request=route.request().postDataJSON();if(request.operation!=='analyze')return route.continue();
        await route.fulfill({json:{...inquiry,status:'ready',cards:[{...inquiry.sources[0],title:'隔离回归整理资料卡',summary:'仅供回归：比较实际反馈条件。',courtUse:'隔离测试收录与附证分离'}]}});
      });
      investigationReceipts.at(-1).controlledAnalysisRetry=true;
      await button('重新整理').click();await button('收录资料卡').waitFor();
      assert.equal((await readSave(page)).game.cards.length,cardsBeforeRetry);
    }
    await button('收录资料卡').waitFor();
    const collectedBefore = (await readSave(page)).game.cards.length;
    await button('收录资料卡').click();
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length > n, collectedBefore);
    await button('返回大厅 →').click();
    await page.locator('[data-door="court"]').click();
    await ready(page);
    assert.equal(await page.locator('[data-presented-evidence]').count(),0);
    check('实际调查回执与未整理线索保护、收录/回庭分离（无模型时成功整理重试用隔离夹具）');

    await page.locator('[data-archive-action]').last().click();
    await page.getByRole('heading',{name:'证物管理室'}).waitFor();
    assert.equal((await readSave(page)).view.composing,false); // browsing preserves the saved draft without opening an action
    await button('← 返回来处').click();
    await page.locator('[data-action="追问"]').click();
    await page.locator('#ui-draft').waitFor();
    await button('附加证物（0/1）').click();
    await button(/^选作本次追问附件/).click();
    await button('确认选证，返回草稿').click();
    await page.locator('#ui-draft').fill('这份材料仅是演示案例，我用它追问反馈条件是否才是关键。');
    const beforeEvidence = (await readSave(page)).game.lines.length;
    await button(/^提交追问/).click();
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length > n, beforeEvidence);
    await page.locator('[data-presented-evidence]').waitFor();
    assert.equal(await page.locator('[data-presented-evidence] h2').textContent(), '阶段整合演示证物');
    assert.ok((await page.locator('[data-presented-evidence]').textContent()).includes('演示材料'));
    await page.screenshot({path:resolve(out,'submitted-evidence.png'),fullPage:true});
    await button('收起证物，继续庭审').click();
    check('独立证物入口浏览、行动内确认选证，正式附证后才展示材料');

    await button('进入下一争议').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.round === 2);
    assert.equal(await page.locator('[data-presented-evidence]').count(), 0);
    check('推进正式争议并清除上一轮展示');
    await button('申请结案').click();
    await page.locator('#final-view').fill('我现在认为应结合目标、反馈频率与机会成本比较两条路径。');
    await button('归档并查看判决书').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.phase === 'verdict');
    await page.screenshot({path:resolve(out,'verdict.png'),fullPage:true});
    await page.reload();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.phase === 'verdict');
    check('调用正式结案接口并保存判决');
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,investigationReceipts},null,2));
} catch (error) {
  await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,investigationReceipts,failure:String(error)},null,2));
  throw error;
} finally { await browser.close(); }
