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
    let outcome = 'success';
    const requests = [];
    await page.route('**/api/investigate', route => {
      const { place, depth } = route.request().postDataJSON();
      requests.push({ place, depth });
      if (outcome === 'error') return route.fulfill({ status: 503, json: { error: '检索暂时不可用' } });
      return route.fulfill({ json: { mode: 'zhihu', place, query, cards: outcome === 'empty' ? [] : cards } });
    });
    await page.goto(url);
    await button(/^证人访谈室/).click();
    await button('调查此处 →').click();
    await button('自主调查').click();
    await button('开始调查 →').click();
    const interview = page.getByRole('dialog', { name: '证人访谈室', exact: true });
    await interview.waitFor();
    await button(/职场早行者/, interview).click();
    const draft = interview.getByRole('textbox');
    await draft.fill('想了解这份工作的实际压力');
    await button('发送', interview).click();
    await interview.getByText('想了解这份工作的实际压力', { exact: true }).waitFor();
    await button('查看本次检索材料', interview).click();
    await interview.getByLabel('检索材料', { exact: true }).getByText(query, { exact: true }).waitFor();
    await interview.getByRole('heading', { name: cards[0].title }).waitFor();
    assert.equal(await interview.getByRole('link', { name: '查看原始材料（知乎）' }).count(), 0);
    await button(/项目反馈经历/, interview).click();
    await interview.getByRole('heading', { name: cards[1].title }).waitFor();
    assert.equal(await interview.getByRole('link', { name: '查看原始材料（知乎）' }).getAttribute('href'), cards[1].url);
    assert.ok(await interview.getByText('仅搜索摘要', { exact: true }).isVisible());
    assert.equal(await interview.getByRole('textbox').count(), 0);
    assert.ok(await interview.getByLabel('检索材料', { exact: true }).getByText(query, { exact: true }).isVisible());
    const box = await interview.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1);
    assert.ok(await interview.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
    await button('收录证物', interview).click();
    await button('取消收录', interview).waitFor();
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.some(card => card.id === id), cards[1].id);
    if (screenshotDir) await page.screenshot({ path: join(screenshotDir, 'witness-results-' + width + '.png') });
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')));
    assert.equal(save.draft.text, '调查之前留下的庭审草稿');
    assert.equal(save.game.lines.length, game.lines.length);
    assert.equal(save.searchHistory.records[0].query, query);
    await page.reload();
    await button('查看本次检索材料', interview).click();
    await button('取消收录', interview).waitFor();
    await button('取消收录', interview).click();
    await button('收录证物', interview).waitFor();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length === 0);
    assert.deepEqual(requests, [{ place: 'witness', depth: 'guided' }]);

    if (width === 1440) {
      await page.keyboard.press('Escape');
      await interview.waitFor({ state: 'detached' });
      await button(/^研究档案馆/).click();
      await button('查看上次结果').click();
      await interview.waitFor();
      await button('查看本次检索材料', interview).click();
      assert.equal(requests.length, 1);
      await button('继续调查', interview).click();
      await button('开始调查 →').click();
      const wall = page.getByRole('dialog', { name: '调查所得', exact: true });
      await wall.waitFor();
      await button('关闭调查所得', wall).click();

      await button(/^证人访谈室/).click();
      for (const [next, message] of [['empty', '本次没有相关结果'], ['error', '检索暂时不可用']]) {
        outcome = next;
        await button('调查此处 →').click();
        await button('开始调查 →').click();
        await wall.getByText(message, { exact: true }).waitFor();
        assert.equal(await interview.count(), 0);
        await button('关闭调查所得', wall).click();
      }

      outcome = 'success';
      await button('调查此处 →').click();
      await button('开始调查 →').click();
      await button('查看本次检索材料', interview).click();
      await button('收录证物', interview).click();
      await button('返回大厅', interview).click();
      await page.locator('[data-door="evidence-room"]').click();
      await button(/^已收集证物，1 份证物/).click();
      await button('已收集 ' + cards[0].title).click();
      await page.getByRole('heading', { name: cards[0].title, exact: true }).waitFor();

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
