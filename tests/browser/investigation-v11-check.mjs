import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire, registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
      throw error;
    }
  },
});

const { begin, emptyMove } = await import('../../lib/game.ts');
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const { chromium } = createRequire(import.meta.url)(option('--playwright', 'D:/College/Hackathon/tmp/court-tools/node_modules/playwright'));
const base = option('--url', 'http://127.0.0.1:3235');
const out = resolve(option('--out', 'outputs/investigation-v11'));
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: option('--browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
});

const checks = [];
const errors = [];
let failure;
const pass = name => {
  checks.push(name);
  console.log('PASS ' + name);
};

async function openSeededInvestigation(width, height, place = 'archive') {
  const context = await browser.newContext({ viewport: { width, height } });
  const game = begin('正方', '希望结合具体培养条件来比较。');
  game.cards = [
    {
      id: 'inv-demo-1',
      title: '培养条件对照示例',
      source: 'demo',
      type: '资料卡',
      summary: '用于验证右上角证物入口数量显示。',
      relevance: '比较能力培养路径',
      excerpt: '系统训练与岗位实践各有条件。',
    },
  ];
  await context.addInitScript(
    save => {
      if (!sessionStorage.invV11Seed) {
        localStorage.setItem('zhiyou-court-v2', JSON.stringify(save));
        sessionStorage.invV11Seed = '1';
      }
    },
    {
      game,
      draft: emptyMove,
      view: {
        screen: 'investigation',
        hasSession: true,
        side: 'pro',
        courtSpeaker: 'opponent',
        research: {
          place,
          goal: '',
          keywords: '',
          mode: '自主调查',
          dialog: null,
          selectedId: null,
          currentRecordId: null,
        },
      },
      atEntrance: false,
    },
  );

  await context.route('**/api/investigate', async route => {
    const body = route.request().postDataJSON();
    if (body.operation === 'suggest') {
      return route.fulfill({ json: { query: '研究生能力成长 机会成本 职业发展' } });
    }
    return route.continue();
  });

  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-investigation-stage]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(img => img.complete && img.naturalWidth > 0));
  await page.waitForTimeout(260);
  return { context, page };
}

try {
  // 1. Capture all 4 places at 1440x900 and verify shared HUD, 4-corner layout & parchment brief
  {
    const { context, page } = await openSeededInvestigation(1440, 900, 'archive');
    // Verify unified HUD: no legacy PreviewTag mode badge, has 证物 / 庭审笔录 / 菜单 in top-right
    const hudNav = page.getByRole('navigation', { name: '调查全局功能' });
    await hudNav.waitFor();
    assert.equal(await hudNav.getByRole('button', { name: '证物管理室', exact: true }).count(), 1);
    assert.equal(await hudNav.getByRole('button', { name: '庭审笔录', exact: true }).count(), 1);
    assert.equal(await hudNav.getByRole('button', { name: '菜单', exact: true }).count(), 1);
    assert.equal(await hudNav.getByRole('button', { name: /返回大厅/ }).count(), 0);
    assert.equal(await page.getByText('模型演示').count(), 0);

    // Verify 返回大厅 is in bottom-left 场景移动
    const movement = page.getByLabel('场景移动');
    await movement.getByRole('button', { name: '← 返回大厅', exact: true }).waitFor();

    // Verify 调查手记 uses case-notebook-v2.webp & sits in bottom-right without clipping
    const briefMetrics = await page.locator('[data-investigation-brief]').evaluate(el => {
      const r = el.getBoundingClientRect();
      const art = el.querySelector('div[aria-hidden="true"]');
      const artStyle = art ? getComputedStyle(art) : null;
      return {
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        right: r.right,
        bottom: r.bottom,
        borderImage: artStyle?.borderImageSource || '',
        titleFont: getComputedStyle(el.querySelector('h2')).fontFamily,
      };
    });
    assert.ok(briefMetrics.x > 400 && briefMetrics.right <= 1441 && briefMetrics.bottom <= 901, JSON.stringify(briefMetrics));
    assert.ok(briefMetrics.w >= 440 && briefMetrics.w <= 770, JSON.stringify(briefMetrics));
    assert.match(briefMetrics.borderImage, /case-notebook-v2\.webp/);
    assert.match(briefMetrics.titleFont, /Archive Serif SC/);

    for (const [place, title] of [
      ['archive', '研究档案馆'],
      ['witness', '证人访谈室'],
      ['counterexample', '反例实验室'],
      ['forum', '观点交流所'],
    ]) {
      await page.getByRole('navigation', { name: '调查地点' }).getByRole('button', { name: new RegExp(title) }).click();
      await page.waitForTimeout(260);
      assert.equal(await page.locator('[data-investigation-stage]').getAttribute('data-place'), place);
      await page.screenshot({ path: resolve(out, `scene-${place}-1440x900.png`), fullPage: true, animations: 'disabled' });
    }
    pass('四个调查场景布局、统一顶部 HUD、左下移动区与右下羊皮纸调查手记 1440x900');

    // Switch back to archive & test Prepare Investigation modal
    await page.getByRole('navigation', { name: '调查地点' }).getByRole('button', { name: /研究档案馆/ }).click();
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    const queryDialog = page.locator('[data-investigation-query-dialog]');
    await queryDialog.waitFor();
    await page.waitForTimeout(240);

    // Verify modal uses parchment surface, clean labels, non-duplicate default keywords
    const goalVal = await page.locator('#ui-research-goal').inputValue();
    const keywordsVal = await page.locator('#ui-research-keywords').inputValue();
    assert.ok(goalVal.length > 0);
    assert.ok(keywordsVal.length > 0 && keywordsVal !== goalVal, JSON.stringify({ goalVal, keywordsVal }));
    await page.screenshot({ path: resolve(out, 'query-modal-1440x900.png'), fullPage: true, animations: 'disabled' });

    // Test AI assist non-overwrite protection when player has edited keywords
    await page.locator('#ui-research-keywords').fill('我手写的检索词');
    await page.getByRole('button', { name: 'AI 辅助拟定', exact: true }).click();
    await page.getByText('AI 辅助拟定建议：').waitFor();
    assert.equal(await page.locator('#ui-research-keywords').inputValue(), '我手写的检索词');
    await page.screenshot({ path: resolve(out, 'query-modal-ai-proposal-1440x900.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: '替换当前词', exact: true }).click();
    assert.equal(await page.locator('#ui-research-keywords').inputValue(), '研究生能力成长 机会成本 职业发展');

    // Verify 返回调查场景 returns to investigation (NOT hub!)
    await page.getByRole('button', { name: '返回调查场景', exact: true }).click();
    await queryDialog.waitFor({ state: 'detached' });
    assert.equal(await page.locator('[data-investigation-stage]').count(), 1);
    pass('准备调查弹窗材质、关键词去重、AI 辅助防覆盖与取消返回调查场景');

    // Test HUD buttons: 庭审笔录, 菜单, 证物管理室, and bottom-left 返回大厅
    await hudNav.getByRole('button', { name: '庭审笔录', exact: true }).click();
    await page.locator('[data-court-overlay=record]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('[data-court-overlay=record]').waitFor({ state: 'detached' });

    await hudNav.getByRole('button', { name: '菜单', exact: true }).click();
    await page.locator('[data-court-overlay=menu]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('[data-court-overlay=menu]').waitFor({ state: 'detached' });

    await hudNav.getByRole('button', { name: '证物管理室', exact: true }).click();
    await page.getByRole('heading', { name: '证物管理室', exact: true }).waitFor();
    await page.getByRole('button', { name: '← 返回来处', exact: true }).click();
    await page.locator('[data-investigation-stage]').waitFor();

    await movement.getByRole('button', { name: '← 返回大厅', exact: true }).click();
    await page.locator('[data-hall-scene]').waitFor();
    pass('右上角证物/笔录/菜单入口与左下角返回大厅跳转正常');
    await context.close();
  }

  // 2. Responsive checks across 1920x1080, 1280x800, 390x844, 844x390
  for (const [width, height] of [
    [1920, 1080],
    [1280, 800],
    [390, 844],
    [844, 390],
  ]) {
    const { context, page } = await openSeededInvestigation(width, height, 'archive');
    await page.screenshot({ path: resolve(out, `scene-archive-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    await page.locator('[data-investigation-query-dialog]').waitFor();
    await page.waitForTimeout(220);
    const modalBox = await page.locator('[data-investigation-query-dialog]').evaluate(d => {
      const r = d.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
    });
    assert.ok(modalBox.x >= -1 && modalBox.y >= -1 && modalBox.right <= width + 1 && modalBox.bottom <= height + 1, JSON.stringify({ width, height, modalBox }));
    await page.screenshot({ path: resolve(out, `query-modal-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    await context.close();
    pass(`响应式布局与弹窗视口边界检查 ${width}x${height}`);
  }

  assert.deepEqual(errors, []);
} catch (err) {
  failure = String(err);
  throw err;
} finally {
  await writeFile(resolve(out, 'report.json'), JSON.stringify({ checks, errors, failure }, null, 2));
  await browser.close();
}
