import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire, registerHooks } from 'node:module';
import { join } from 'node:path';

registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (error) {
    if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(`${specifier}.ts`, context);
    throw error;
  }
} });

const { begin, emptyMove } = await import('../../lib/game.ts');
const { dossierCase } = await import('../../features/ui-skeleton/live-case.ts');
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const { chromium } = createRequire(import.meta.url)(option('--playwright', 'playwright'));
const url = option('--url', 'http://127.0.0.1:3217');
const screenshotDir = option('--screenshots', undefined);
if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: option('--browser', undefined) });
const query = '实际检索词：岗位带教 项目反馈';
const cards = [
  { id: 'witness-demo', title: '岗位带教演示', summary: '演示材料中的岗位观察。', type: '案例', source: 'demo', relevance: '用于比较岗位训练条件' },
  { id: 'witness-source', title: '项目反馈经历', summary: '材料记录了一次项目复盘。', type: '回答', source: 'zhihu', relevance: '反馈机制',
    author: '来源作者', url: 'https://www.zhihu.com/question/123/answer/456', readScope: '仅搜索摘要', materialType: '个人经验',
    updatedAt: '2026-12-05T08:00:00.000Z', excerpt: '复盘中，负责人给出了具体反馈。' },
];

try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const game = begin('正方', '', dossierCase);
    await context.addInitScript(save => {
      if (!localStorage.getItem('zhiyou-court-v2')) localStorage.setItem('zhiyou-court-v2', JSON.stringify(save));
    }, { game, draft: { ...emptyMove, text: '调查之前留下的庭审草稿' }, view: { screen: 'investigation' }, atEntrance: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(7000);
    const button = (name, root = page) => root.getByRole('button', { name, exact: typeof name === 'string' });
    const source = cards[1];
    const real = args.includes('--real');
    const operations = [];
    await page.route('**/api/investigate', route => {
      const req = route.request().postDataJSON();
      operations.push(req.operation);
      if (real) return route.continue();
      if (req.operation === 'search') return route.fulfill({json:{mode:'zhihu',place:'witness',query,sources:[source],cards:[],candidates:[source],status:'ready'}});
      if (req.operation === 'openWitness') return route.fulfill({json:{source}});
      if (req.operation === 'reply') return route.fulfill({json:{answer:source.excerpt,basis:'source',quotes:[{sourceId:source.id,quote:source.excerpt}]}});
      if (req.operation === 'testimony') return route.fulfill({json:{card:{...source,id:'testimony-1',type:'证言卡',investigation:{kind:'testimony',goal:req.goal,details:[],sources:[{card:source,quote:req.quote}]}}}});
      throw Error(req.operation);
    });
    page.setDefaultTimeout(real?65000:8000);
    await page.goto(url);
    await button(/^证人访谈室/).click();
    await button('调查此处 →').click();
    await button('开始调查 →').click();
    await button('开始访谈').click();
    const interview=page.getByRole('dialog',{name:'AI 模拟访谈',exact:true});
    await interview.getByRole('textbox').fill('你当时具体经历了什么？请讲一件原文提过的事。');
    await button('发送',interview).click();
    await button('收录为证言',interview).click();
    await button('确认收录',interview).click();
    await interview.getByText('已收录',{exact:true}).waitFor();
    await interview.getByRole('textbox').fill('下次还想追问这个条件');
    await page.reload();
    assert.equal(await interview.getByRole('textbox').inputValue(),'下次还想追问这个条件');
    await interview.getByText('已收录',{exact:true}).waitFor();
    assert.ok(await interview.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal(await interview.getByRole('link',{name:/查看原始材料/}).count(),1);
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2-draft'))?.text),'调查之前留下的庭审草稿');
    assert.equal(save.game.lines.length,game.lines.length);
    const testimony=save.game.cards.find(card=>card.investigation?.kind==='testimony');
    assert.ok(testimony.investigation.sources[0].card.excerpt.includes(testimony.investigation.sources[0].quote));
    assert.equal(operations.filter(op=>op==='search').length,1);
    if(screenshotDir) await page.screenshot({path:join(screenshotDir,'witness-chat-'+width+'.png')});
    if(real && width===1440){
      await button(/返回调查结果/).click();
      await button('返回大厅 →').click();
      await page.locator('[data-door="court"]').click();
      await page.locator('[data-action="追问"]').click();
      await page.locator('#ui-draft').fill('这段亲历能说明哪种训练条件？');
      await button('附加证物（0/1）').click();
      await page.locator('[data-door="evidence-room"]').click();
      await page.locator('#evidence-room-collected').click();
      await button(new RegExp(testimony.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))).first().click();
      await button('选作本次附件').click();
      await button('关闭详情并收回抽屉').click();
      await button('确认选证，返回大厅').click();
      await page.locator('[data-door="court"]').click();
      async function submitEvidence(){
        const response=page.waitForResponse(r=>r.url().endsWith('/api/debate'));
        await button(/^提交追问/).click();
        return response;
      }
      let reply=await submitEvidence();
      if(!reply.ok())reply=await submitEvidence();
      assert.equal(reply.status(),200);
      assert.deepEqual(reply.request().postDataJSON().cardIds,[testimony.id]);
      await page.locator('[data-presented-evidence]').waitFor();
      await button('申请结案').click();
      const verdict=page.waitForResponse(r=>r.url().endsWith('/api/verdict'));
      await button('归档并查看判决书').click();
      assert.equal((await (await verdict).json()).mode,'真实模型');
      await button(/03.*探索/).click();
      assert.ok(await page.locator('a').evaluateAll((links,url)=>links.some(a=>a.href===url),testimony.investigation.sources[0].card.url));
      console.log('PASS 真实证言回庭附证、判决书原文');
    }
    if(width===1440){
      await page.goto(new URL('/interview-preview', url).href);
      await page.getByRole('heading', { name: '证人访谈', exact: true }).waitFor();
      await button(/职场早行者/).click();
      await page.getByRole('heading', { name: '与职场早行者的访谈' }).waitFor();
      const basisButtons = button(/查看依据/);
      const count = await basisButtons.count();
      await button('工作三年里你学到了什么？').click();
      await basisButtons.nth(count).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(`PASS 证人访谈检索结果、来源、收录与共用存档（${width}px）`);
    await context.close();
  }
} finally {
  await browser.close();
}
