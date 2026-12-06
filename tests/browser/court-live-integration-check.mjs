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
const checks = [], errors = [];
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
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await ready(page);
    const hallBadge = page.locator('main [data-hall-return-badge]');
    assert.equal(await hallBadge.getAttribute('aria-label'), '返回大厅');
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
    await page.locator('form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length > n, before);
    await page.getByRole('dialog').waitFor({state:'detached'});
    await page.waitForTimeout(1300);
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

    await page.getByRole('banner').getByRole('button', {name:'返回大厅', exact:true}).click();
    await page.locator('[data-door="investigation"]').click();
    await hallBadge.getByText('前往法庭继续辩论，或回看已收集证物').waitFor();
    assert.equal(await button('证物管理室').count(), 0);
    await button('调查此处 →').click();
    await button('开始调查 →').click();
    await button('收录证物 ＋').waitFor();
    const collectedBefore = (await readSave(page)).game.cards.length;
    await button('收录证物 ＋').click();
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length > n, collectedBefore);
    await button('取消收录').click();
    await button('收录证物 ＋').waitFor();
    assert.equal((await readSave(page)).game.cards.length, collectedBefore);
    await button('收录证物 ＋').click();
    await button('取消收录').waitFor();
    const collectedIds = (await readSave(page)).game.cards.map(card => card.id);
    const latestCollected = (await readSave(page)).game.cards.at(-1);
    await page.getByRole('dialog').getByRole('button', {name:'返回大厅', exact:true}).click();
    await page.locator('[data-door="evidence-room"]').click();
    const cabinet = page.getByRole('button', {name:new RegExp('已收集证物，' + collectedIds.length + ' 份证物')});
    await cabinet.click();
    assert.equal(await cabinet.getAttribute('aria-expanded'), 'true');
    const dossier = page.locator('#room-dossiers');
    await dossier.getByRole('button', {name:'已收集 ' + latestCollected.title, exact:true}).click();
    await dossier.getByRole('heading', {name:latestCollected.title, exact:true}).waitFor();
    assert.ok(await dossier.getByText(latestCollected.summary, {exact:true}).isVisible());
    await dossier.getByRole('button', {name:'关闭详情并收回抽屉'}).click();
    await dossier.waitFor({state:'detached'});
    assert.equal(await cabinet.getAttribute('aria-expanded'), 'false');
    assert.deepEqual((await readSave(page)).game.cards.map(card => card.id), collectedIds);
    await hallBadge.getByText('前往法庭继续举证，或前往调查取证').waitFor();
    await hallBadge.click();
    await page.locator('[data-hall-title]').waitFor();
    check('调查重新收录后，档案显示真实标题与摘要，关闭详情收回抽屉并保留证物');
    await page.locator('[data-door="court"]').click();
    await ready(page);
    assert.equal(await page.locator('[data-presented-evidence]').count(),0);
    check('正式调查接口、主动收录与回庭，收录不等于正式举证');

    await page.locator('[data-archive-action]').last().click();
    assert.ok(await button('选作本次附件').isVisible());
    await button('选作本次附件').click();
    await page.locator('#ui-draft').fill('这份材料仅是演示案例，我用它追问反馈条件是否才是关键。');
    const beforeEvidence = (await readSave(page)).game.lines.length;
    await button(/^提交追问/).click();
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length > n, beforeEvidence);
    await page.locator('[data-presented-evidence]').waitFor();
    assert.equal(await page.locator('[data-presented-evidence] h2').textContent(), '阶段整合演示证物');
    assert.ok((await page.locator('[data-presented-evidence]').textContent()).includes('演示材料'));
    await page.screenshot({path:resolve(out,'submitted-evidence.png'),fullPage:true});
    await button('收起证物，继续庭审').click();
    check('独立证物入口仅选证，正式附证后才展示材料');

    await button('进入下一争议').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.round === 2);
    assert.equal(await page.locator('[data-presented-evidence]').count(), 0);
    check('推进正式争议并清除上一轮展示');
    await button('申请结案').click();
    await page.locator('#final-view').fill('我现在认为应结合目标、反馈频率与机会成本比较两条路径。');
    await button('归档并查看判决书 →').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.phase === 'verdict');
    await page.screenshot({path:resolve(out,'verdict.png'),fullPage:true});
    await page.reload();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.phase === 'verdict');
    check('调用正式结案接口并保存判决');
    await page.getByRole('img', {name: '探索归档'}).waitFor();
    await button('探索记录').click();
    await page.waitForFunction(() => {
      const images = document.querySelectorAll('img[src*="/assets/achievements/"]');
      return images.length === 5 && [...images].every(image => image.complete && image.naturalWidth > 0);
    });
    const earned = await page.locator('[data-earned=true] strong').allTextContents();
    const session = await readSave(page);
    for (const title of ['发现者','求证者','自省者','开放思考者']) {
      assert.equal(earned.includes(title), session.game.events.some(event => event.name === title));
    }
    check('判决书归档章与四枚成就图加载，达成状态对应本场记录');
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors},null,2));
} catch (error) {
  await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,failure:String(error)},null,2));
  throw error;
} finally { await browser.close(); }
