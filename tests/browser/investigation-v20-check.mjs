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
const base = option('--url', 'http://localhost:3224');
const out = resolve(option('--out', 'outputs/investigation-v20/after'));
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: option('--browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
});

const checks = [];
const errors = [];
const metrics = {};
let failure;
const pass = name => {
  checks.push(name);
  console.log('PASS ' + name);
};

async function openSeeded(width, height, { place = 'archive', withHistory = false, longText = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const game = begin('正方', '希望结合具体培养条件、反馈频率与长期机会成本来比较。');
  if (longText) {
    game.claims[0].text =
      '三年读研不仅意味着投入学费与时间成本，还涉及导师指导质量、实验与项目训练机会、行业门槛变化以及同龄人职场晋升窗口期等多重变量；如果无法说明这些成长在职场中难以替代的具体机制，就不能笼统断言读研更值得。';
  }
  game.cards = [
    {
      id: 'inv-v2-demo-1',
      title: '培养条件对照示例',
      source: 'demo',
      type: '资料卡',
      summary: '用于验证右上角证物入口数量显示。',
      relevance: '比较能力培养路径',
      excerpt: '系统训练与岗位实践各有成立条件。',
    },
  ];
  const workspace = withHistory
    ? {
        [place]: {
          goal: '检验培养条件与能力成长',
          keywords: '研究训练 成长能力',
          selectedClaim: '',
          result: {
            mode: 'demo',
            place,
            query: '研究训练 成长能力',
            sources: [game.cards[0]],
            cards: [game.cards[0]],
            status: 'ready',
          },
          selectedCard: '',
          selectedSource: '',
          turns: {},
          question: '',
          witnessDrafts: {},
          witnessSources: {},
          queryDrafts: [],
          error: '',
        },
      }
    : {};

  await context.addInitScript(
    save => {
      if (!sessionStorage.invV20Seed) {
        localStorage.setItem('zhiyou-court-v2', JSON.stringify(save));
        sessionStorage.invV20Seed = '1';
      }
    },
    {
      game,
      draft: emptyMove,
      investigationWorkspace: workspace,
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

  let searchAttempts = 0;
  await context.route('**/api/investigate', async route => {
    const body = route.request().postDataJSON();
    if (body.operation === 'suggest') {
      return route.fulfill({ json: { query: '研究生能力成长 机会成本 职场替代性' } });
    }
    if (body.operation === 'search') {
      searchAttempts++;
      if (searchAttempts === 1 && body.keywords === '触发一次失败重试') {
        return route.fulfill({ status: 503, json: { error: '隔离测试：检索服务暂时繁忙，请重试。' } });
      }
      return route.fulfill({
        json: {
          mode: 'demo',
          place: body.place,
          query: body.keywords || '隔离检索',
          sources: [game.cards[0]],
          cards: [game.cards[0]],
          status: 'ready',
        },
      });
    }
    return route.continue();
  });

  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-investigation-stage]').waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      ['/assets/ui/evidence-paper.png', '/assets/hall-v31/case-notebook-v2.webp'].map(
        src =>
          new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => (im.decode ? im.decode().then(res, res) : res());
            im.onerror = () => rej(Error('Art failed ' + src));
            im.src = src;
          }),
      ),
    );
  });
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(img => img.complete && img.naturalWidth > 0));
  await page.waitForTimeout(260);
  return { context, page };
}

async function assertEvidenceModalBounds(page, width, height) {
  const info = await page.locator('[data-investigation-query-dialog]').evaluate(dialog => {
    const rect = el => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    const art = dialog.querySelector('[data-evidence-card-art]');
    const artStyle = getComputedStyle(art);
    const body = dialog.querySelector('[aria-label="调查申请内容"]');
    const controls = [...dialog.querySelectorAll('header button, footer button')].map(rect);
    const inputStyle = getComputedStyle(dialog.querySelector('#ui-research-keywords'));
    return {
      dialog: rect(dialog),
      header: rect(dialog.querySelector('header')),
      footer: rect(dialog.querySelector('footer')),
      bodyHorizontalOverflow: body.scrollWidth - body.clientWidth,
      controls,
      artBg: artStyle.backgroundImage !== 'none' ? artStyle.backgroundImage : artStyle.borderImageSource,
      font: getComputedStyle(dialog).fontFamily,
      inputFont: inputStyle.fontFamily,
      inputBg: inputStyle.backgroundColor,
    };
  });
  assert.match(info.artBg, /evidence-paper\.png/);
  assert.match(info.font, /Archive Serif SC/);
  assert.match(info.inputFont, /Archive Serif SC/);
  assert.ok(info.bodyHorizontalOverflow < 2, JSON.stringify(info));
  for (const box of [info.dialog, info.header, info.footer, ...info.controls]) {
    assert.ok(box.x >= -1 && box.y >= -1 && box.right <= width + 1 && box.bottom <= height + 1, JSON.stringify({ width, height, box }));
  }
  // Ensure header & footer stay cleanly inset inside the card border
  assert.ok(info.header.x >= info.dialog.x + 20 && info.header.right <= info.dialog.right - 20, JSON.stringify(info));
  assert.ok(info.footer.x >= info.dialog.x + 20 && info.footer.right <= info.dialog.right - 20, JSON.stringify(info));
  assert.ok(info.footer.bottom <= info.dialog.bottom - 16, JSON.stringify(info));
  if (width >= 1024 && height >= 700) {
    const ratio = info.dialog.w / info.dialog.h;
    assert.ok(Math.abs(ratio - 1448 / 1086) < 0.03, `Expected 4:3 ratio, got ${ratio}`);
  }
  return info;
}

try {
  // 1. 1920x1080 Full Desktop Verification + 4 scenes + metrics
  {
    const { context, page } = await openSeeded(1920, 1080, { place: 'archive', withHistory: true });
    // Verify no duplicate "调查取证 ·" prefix in scene header
    const headingText = await page.locator('header h1').locator('..').innerText();
    assert.ok(!headingText.includes('调查取证 ·'), headingText);
    assert.ok(headingText.includes('庭审已暂停'), headingText);

    // Measure safe margins, alignment, enlarged brief & unified button heights
    const layoutInfo = await page.evaluate(() => {
      const rect = sel => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
      };
      const primary = document.querySelector('[data-investigation-brief] footer button:last-child');
      const secondary = document.querySelector('[data-investigation-brief] footer button:first-child');
      return {
        heading: rect('[data-investigation-stage] header h1'),
        nav: rect('nav[aria-label="调查地点"]'),
        brief: rect('[data-investigation-brief]'),
        primaryBtn: primary ? Math.round(primary.getBoundingClientRect().height) : 0,
        secondaryBtn: secondary ? Math.round(secondary.getBoundingClientRect().height) : 0,
      };
    });
    metrics.desktop1920 = layoutInfo;
    // Left safe margin ~80-120px, unified alignment between heading & nav
    assert.ok(layoutInfo.heading.x >= 70 && layoutInfo.heading.x <= 130, JSON.stringify(layoutInfo));
    assert.ok(Math.abs(layoutInfo.heading.x - layoutInfo.nav.x) <= 2, JSON.stringify(layoutInfo));
    assert.ok(layoutInfo.nav.w >= 295 && layoutInfo.nav.w <= 370, JSON.stringify(layoutInfo));
    // Enlarged brief & right/bottom safe margin
    assert.ok(layoutInfo.brief.w >= 800, JSON.stringify(layoutInfo));
    assert.ok(1920 - layoutInfo.brief.right >= 70 && 1080 - layoutInfo.brief.bottom >= 40, JSON.stringify(layoutInfo));
    // Unified bottom button heights (assert BOTH 查看上次结果 & 调查此处 exist and match height!)
    assert.equal(await page.getByRole('button', { name: '查看上次结果', exact: true }).count(), 1);
    assert.equal(await page.getByRole('button', { name: '调查此处 →', exact: true }).count(), 1);
    assert.ok(layoutInfo.primaryBtn >= 44 && Math.abs(layoutInfo.primaryBtn - layoutInfo.secondaryBtn) <= 2, JSON.stringify(layoutInfo));

    for (const [place, title] of [
      ['archive', '研究档案馆'],
      ['witness', '证人访谈室'],
      ['counterexample', '反例实验室'],
      ['forum', '观点交流所'],
    ]) {
      await page.getByRole('navigation', { name: '调查地点' }).getByRole('button', { name: new RegExp(title) }).click();
      await page.waitForTimeout(240);
      await page.screenshot({ path: resolve(out, `scene-${place}-1920x1080.png`), fullPage: true, animations: 'disabled' });
    }
    pass('1920x1080 四地点截图、安全边距、左右对齐、放大调查手记与等高底部按钮验证');

    // Test recommended location jump from forum -> archive
    await page.getByRole('button', { name: /切换至研究档案馆/ }).click();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('[data-investigation-stage]').getAttribute('data-place'), 'archive');
    pass('建议调查地点一键切换功能正常');

    // Open Prepare Investigation at counterexample to test opponent claim selector + evidence card
    await page.getByRole('navigation', { name: '调查地点' }).getByRole('button', { name: /反例实验室/ }).click();
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    await page.locator('[data-investigation-query-dialog]').waitFor();
    await page.waitForTimeout(220);
    metrics.modal1920 = await assertEvidenceModalBounds(page, 1920, 1080);
    await page.screenshot({ path: resolve(out, 'query-counterexample-1920x1080.png'), fullPage: true, animations: 'disabled' });

    // Edit goal, test AI suggest direct fill (empty keywords), then custom overwrite protection
    await page.locator('#investigation-claim').selectOption('');
    await page.locator('#ui-research-goal').fill('直接工作三年一定无法获得系统研究训练。');
    await page.getByRole('button', { name: 'AI 辅助拟定', exact: true }).click();
    await page.getByText(/已由 AI 根据当前调查主题辅助拟定检索词/).waitFor();
    assert.equal(await page.locator('#ui-research-keywords').inputValue(), '研究生能力成长 机会成本 职场替代性');
    await page.screenshot({ path: resolve(out, 'query-ai-applied-1920x1080.png'), fullPage: true, animations: 'disabled' });

    await page.locator('#ui-research-keywords').fill('自定义反例检索');
    await page.getByRole('button', { name: 'AI 辅助拟定', exact: true }).click();
    await page.getByText('AI 辅助拟定建议：').waitFor();
    assert.equal(await page.locator('#ui-research-keywords').inputValue(), '自定义反例检索');
    await page.screenshot({ path: resolve(out, 'query-ai-proposal-1920x1080.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: '保留原词', exact: true }).click();

    // Test recommended keyword click
    const firstTag = page.getByRole('group', { name: '建议检索词' }).locator('button').first();
    const tagText = (await firstTag.innerText()).trim();
    await firstTag.click();
    assert.equal(await page.locator('#ui-research-keywords').inputValue(), tagText);
    assert.equal(await firstTag.getAttribute('aria-pressed'), 'true');
    await page.screenshot({ path: resolve(out, 'query-tag-selected-1920x1080.png'), fullPage: true, animations: 'disabled' });

    // Test Tab focus loop & Esc return focus
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press(key);
        assert.ok(await page.locator('[data-investigation-query-dialog]').evaluate(d => d.contains(document.activeElement)));
      }
    }
    await page.keyboard.press('Escape');
    await page.locator('[data-investigation-query-dialog]').waitFor({ state: 'detached' });
    pass('证据卡准备调查弹窗：4:3 比例安全区、对手论点选择、AI 拟定及防覆盖、推荐检索词与键盘焦点循环');

    // Test search error + retry flow
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    await page.locator('#ui-research-keywords').fill('触发一次失败重试');
    await page.getByRole('button', { name: '开始调查 →', exact: true }).click();
    await page.getByText('隔离测试：检索服务暂时繁忙，请重试。').waitFor();
    await page.getByRole('button', { name: '开始调查 →', exact: true }).click();
    await page.getByRole('heading', { name: '调查所得', exact: true }).waitFor();
    await page.keyboard.press('Escape');
    pass('检索失败错误提示与重试进入调查结果流程正常');
    await context.close();
  }

  // 2. Multi-resolution matrix: 1600x900, 1440x900, 1280x800, 390x844, 844x390
  for (const [width, height] of [
    [1600, 900],
    [1440, 900],
    [1280, 800],
    [390, 844],
    [844, 390],
  ]) {
    const { context, page } = await openSeeded(width, height, { place: 'archive', withHistory: true });
    await page.screenshot({ path: resolve(out, `scene-archive-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    await page.locator('[data-investigation-query-dialog]').waitFor();
    await page.waitForTimeout(220);
    metrics[`modal_${width}x${height}`] = await assertEvidenceModalBounds(page, width, height);
    await page.screenshot({ path: resolve(out, `query-archive-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    await context.close();
    pass(`多分辨率布局与证据卡安全区验证 ${width}x${height}`);
  }

  // 3. Long-text brief & reduced-motion check
  {
    const { context, page } = await openSeeded(1440, 900, { place: 'witness', withHistory: true, longText: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.screenshot({ path: resolve(out, 'scene-longtext-1440x900.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: '调查此处 →', exact: true }).click();
    await page.locator('[data-investigation-query-dialog]').waitFor();
    assert.equal(
      await page.locator('[data-investigation-query-dialog]').evaluate(el => getComputedStyle(el).animationName),
      'none',
    );
    await context.close();
    pass('长文本调查手记与减少动态效果偏好验证');
  }

  assert.deepEqual(errors, []);
} catch (err) {
  failure = String(err);
  throw err;
} finally {
  await writeFile(resolve(out, 'report.json'), JSON.stringify({ checks, metrics, errors, failure }, null, 2));
  await browser.close();
}
