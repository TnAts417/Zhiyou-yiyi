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
const out = resolve(option('--out', 'outputs/verdict-v20/after'));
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

function buildRichGame({ conceded = false, early = false, earned = 2, longText = false } = {}) {
  const game = begin(conceded ? '反方' : '正方', early ? '' : '开庭前希望先区分具体专业与岗位反馈条件，而不是笼统比较三年得失。');
  const card = {
    id: 'verdict-demo-card-1',
    title: '行业培养机制对照记录',
    summary: '在具备清晰导师制与完整项目复盘的团队中，职场新人同样能获得体系化的方法论训练。',
    type: '资料卡',
    source: 'demo',
    relevance: '说明系统训练并非只存在于校园',
    excerpt: '在具备清晰导师制与完整项目复盘的团队中，职场新人同样能获得体系化的方法论训练。',
    url: 'https://www.zhihu.com/question/1',
  };
  game.cards = [card];
  game.phase = 'verdict';
  game.conceded = conceded;
  game.finalView = early ? '' : '结案时我认为，真正决定三年是否值得的不是学历标签本身，而是可获得的训练密度与长期机会成本的平衡。';

  if (!early) {
    const oppTarget = game.claims.find(c => c.owner === 'opponent') ?? game.claims[0];
    game.lines.push(
      {
        round: 1,
        speaker: 'user',
        topic: game.topic,
        action: '异议',
        text: '将三年收益简化为收入对比，忽略了需要系统研究方法训练的岗位门槛。',
        target: oppTarget.id,
        cardIds: [card.id],
        evidence: {
          target: oppTarget,
          cards: [card],
          explanation: '结合实际团队培养记录说明训练条件差异。',
        },
        reversal: {
          target: oppTarget,
          reason: '指出单一收入尺度遗漏了长期能力迁移条件。',
          quote: oppTarget.text,
          concession: '我承认不能仅以短期收入衡量全部三年成长，需要区分职业目标。',
          basisCardIds: [card.id],
        },
      },
      {
        round: 1,
        speaker: 'opponent',
        topic: game.topic,
        text: '我承认不能仅以短期收入衡量全部三年成长，但仍需追问普通读研项目能否稳定提供高质量训练。',
      },
    );
    oppTarget.status = '已限定';
    oppTarget.reason = '限定于以短期收入为唯一衡量标准的场景。';

    if (longText) {
      for (let i = 0; i < 6; i++) {
        game.lines.push({
          round: i + 2,
          speaker: 'user',
          topic: game.topic,
          action: i % 2 === 0 ? '追问' : '回应',
          text: `【第 ${i + 2} 轮长篇记录】围绕培养条件、导师投入、行业周期与个人职业阶段展开的进一步核查，需要逐项比较机会成本、项目复杂度以及隐性人脉资源的真实可得性。`,
          target: oppTarget.id,
        });
      }
    }

    game.history.push({
      from: game.case.question,
      decision: '接受深化问题',
      proposal: {
        discovery: '双方真正分歧在于训练条件的可得性',
        question: '在具体职业目标下，读研与工作的系统训练条件如何比较？',
        quote: oppTarget.text,
      },
    });
    game.topic = '在具体职业目标下，读研与工作的系统训练条件如何比较？';
  }

  const allEvents = [
    { name: '发现者', reason: '发现了「单一收入尺度」背后被忽略的长期训练前提。', round: 1 },
    { name: '求证者', reason: '随异议行动提交了可核验的培养机制对照材料说明边界。', round: 1 },
    { name: '自省者', reason: '基于新条件收窄并明确了己方主张的适用范围。', round: 2 },
    { name: '开放思考者', reason: '为尚未充分验证的隐性成长变量保留了后续追问空间。', round: 2 },
  ];
  game.events = allEvents.slice(0, earned);

  game.verdict = {
    summary: conceded
      ? '本案以主动认输方式归档，以下保留真实交锋记录与尚待厘清的问题。'
      : early
        ? '本场在开庭陈述后即结束探索，尚未展开正式交叉质询。'
        : '本场庭审从笼统比较「读研三年与工作三年」逐步推进至「不同职业目标下的系统训练条件与机会成本」。' +
          (longText ? ' 双方围绕导师指导质量、岗位带教机制、行业准入门槛及三年现金流折现等维度展开了多轮核实与条件限定，形成了较为清晰的边界意识。' : ''),
    commonGround: early ? [] : ['仅凭单一短期收入不足以衡量全部三年成长', '两种路径的价值高度依赖具体训练条件'],
    disagreements: early
      ? ['尚未就核心评价尺度展开质询']
      : ['普通硕士培养项目能否稳定提供高质量研究训练', '职场前三年试错成本与学历门槛的长期权重'],
    conditionalConclusions: early
      ? []
      : ['当目标岗位存在明确学历或研究门槛且导师资源充足时，读研的长期收益更具确定性'],
    openQuestions: [
      '不同行业在 3–5 年维度上对学历与一线项目经验的真实权重如何变化？',
      '普通职场岗位中，多大比例能够提供系统化的能力反馈？',
    ],
    mode: '模型演示',
  };
  return game;
}

async function openVerdict(width, height, opts = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const game = buildRichGame(opts);
  const playCeremony = Boolean(opts.ceremony);
  await context.addInitScript(
    ({ save, ceremony }) => {
      if (!sessionStorage.verdictV20Seed) {
        localStorage.setItem('zhiyou-court-v2', JSON.stringify(save));
        if (ceremony) sessionStorage.setItem('zhiyou-verdict-ceremony', '1');
        sessionStorage.verdictV20Seed = '1';
      }
    },
    {
      save: {
        game,
        draft: emptyMove,
        final: game.finalView ?? '',
        view: {
          screen: 'verdict',
          hasSession: true,
          side: game.firstSide === '反方' ? 'con' : 'pro',
          courtSpeaker: 'opponent',
        },
        atEntrance: false,
      },
      ceremony: playCeremony,
    },
  );
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '认知判决书', exact: true }).waitFor();
  if (!playCeremony) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll('img')].map(im =>
          im.complete && im.naturalWidth > 0
            ? im.decode?.().catch(() => {})
            : new Promise(res => {
                im.onload = () => res();
                im.onerror = () => res();
              }),
        ),
      );
    });
    await page.waitForTimeout(260);
  }
  return { context, page };
}

async function verifyBounds(page, width, height, key) {
  const info = await page.evaluate(() => {
    const rect = el => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    const sheet = document.querySelector('[data-verdict-sheet]');
    const safe = document.querySelector('[data-verdict-safe-area]');
    const body = document.querySelector('[data-verdict-body]');
    const footer = document.querySelector('[data-verdict-footer]');
    const seal = document.querySelector('[data-verdict-seal]');
    const title = document.querySelector('[data-verdict-safe-area] h1');
    return {
      sheet: rect(sheet),
      safe: rect(safe),
      footer: rect(footer),
      seal: rect(seal),
      bodyOverflowX: body.scrollWidth - body.clientWidth,
      bodyScrollH: body.scrollHeight,
      bodyClientH: body.clientHeight,
      titleFont: getComputedStyle(title).fontFamily,
      bodyFont: getComputedStyle(body).fontFamily,
      footerBtns: [...footer.querySelectorAll('button')].map(rect),
    };
  });
  metrics[key] = info;
  assert.match(info.titleFont, /Archive Serif SC/);
  assert.match(info.bodyFont, /Archive Serif SC/);
  assert.ok(info.bodyOverflowX < 2, JSON.stringify({ key, info }));
  for (const box of [info.sheet, info.safe, info.footer, info.seal, ...info.footerBtns]) {
    assert.ok(box.x >= -1 && box.y >= -1 && box.right <= width + 1 && box.bottom <= height + 1, JSON.stringify({ key, width, height, box }));
  }
  // Safe area & footer strictly inside sheet
  assert.ok(info.safe.x >= info.sheet.x + 8 && info.safe.right <= info.sheet.right - 8, JSON.stringify({ key, info }));
  assert.ok(info.footer.bottom <= info.sheet.bottom - 8, JSON.stringify({ key, info }));
  if (width >= 1024 && height >= 640) {
    const ratio = info.sheet.w / info.sheet.h;
    assert.ok(Math.abs(ratio - 1672 / 941) < 0.025, `Expected 1672:941 ratio, got ${ratio}`);
  }
  return info;
}

try {
  // 1. Rich multi-round archive at 1920x1080 — all 3 chapters + badge interaction + ceremony
  {
    const { context, page } = await openVerdict(1920, 1080, { earned: 3, ceremony: true });
    // Verify fresh closing ceremony started and can be skipped
    assert.equal(await page.locator('[data-verdict-stage]').getAttribute('data-ceremony'), 'playing');
    await page.getByRole('button', { name: '跳过演出', exact: true }).click();
    assert.equal(await page.locator('[data-verdict-stage]').getAttribute('data-ceremony'), 'done');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(240);

    // Verify no ugly legacy "模型演示消失的三年" concatenation or legacy top PreviewTag
    assert.equal(await page.getByText('模型演示消失的三年').count(), 0);
    await verifyBounds(page, 1920, 1080, 'rich_1920_p1');
    await page.screenshot({ path: resolve(out, 'verdict-p1-1920x1080.png'), fullPage: true, animations: 'disabled' });

    await page.getByRole('button', { name: /下一页/ }).click();
    await page.waitForTimeout(240);
    await verifyBounds(page, 1920, 1080, 'rich_1920_p2');
    await page.screenshot({ path: resolve(out, 'verdict-p2-1920x1080.png'), fullPage: true, animations: 'disabled' });

    await page.getByRole('button', { name: /下一页/ }).click();
    await page.waitForTimeout(300);
    await verifyBounds(page, 1920, 1080, 'rich_1920_p3');
    // Click second earned achievement to verify real reason display
    await page.getByRole('button', { name: /求证者/ }).click();
    await page.getByText(/求证者达成依据/).waitFor();
    await page.screenshot({ path: resolve(out, 'verdict-p3-earned-1920x1080.png'), fullPage: true, animations: 'disabled' });

    // Reload and verify ceremony does NOT replay on archived verdict
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: '认知判决书', exact: true }).waitFor();
    assert.equal(await page.locator('[data-verdict-stage]').getAttribute('data-ceremony'), 'done');
    await context.close();
    pass('1920x1080 三章节排版、16:9 比例安全区、首次结案演出可跳过、刷新不重播与成就依据展示');
  }

  // 2. Early close + 0 achievements + empty thoughts
  {
    const { context, page } = await openVerdict(1440, 900, { early: true, earned: 0 });
    await page.getByText('开庭前与结案时均未另记个人想法。').waitFor();
    const p1Check = await page.evaluate(() => {
      const body = document.querySelector('[data-verdict-body]');
      const heading = document.querySelector('[data-verdict-body] h2');
      const marginBottom = heading ? parseFloat(getComputedStyle(heading).marginBottom) : 0;
      const sectionHeading = [...document.querySelectorAll('[data-verdict-body] h2')].find(el =>
        el.textContent?.includes('想法对照'),
      );
      return {
        scrollH: body.scrollHeight,
        clientH: body.clientHeight,
        headingMarginBottom: sectionHeading ? parseFloat(getComputedStyle(sectionHeading).marginBottom) : marginBottom,
      };
    });
    assert.ok(p1Check.scrollH <= p1Check.clientH + 1, `Early Page 1 should not scroll at 1440x900: ${JSON.stringify(p1Check)}`);
    assert.ok(p1Check.headingMarginBottom >= 8, `Section heading marginBottom must be >= 8px: ${JSON.stringify(p1Check)}`);
    await page.screenshot({ path: resolve(out, 'verdict-early-p1-1440x900.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: /认知发现/ }).click();
    await page.waitForTimeout(220);
    await page.getByText(/未进入交叉质询/).waitFor();
    await page.screenshot({ path: resolve(out, 'verdict-early-p2-1440x900.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: /探索归档/ }).click();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('[data-earned="true"]').count(), 0);
    assert.equal(await page.locator('[data-earned="false"]').count(), 4);
    await page.screenshot({ path: resolve(out, 'verdict-zero-badges-p3-1440x900.png'), fullPage: true, animations: 'disabled' });
    await context.close();
    pass('开庭即结案、无想法合并空状态、第一页零滚动条与标题间距、0 成就去饱和静态展示验证');
  }

  // 3. Conceded closing state (认输结案)
  {
    const { context, page } = await openVerdict(1440, 900, { conceded: true, earned: 1 });
    await page.getByText('主动认输归档').waitFor();
    assert.equal(await page.locator('[data-verdict-stage]').getAttribute('data-conceded'), 'true');
    await page.screenshot({ path: resolve(out, 'verdict-conceded-1440x900.png'), fullPage: true, animations: 'disabled' });
    await context.close();
    pass('认输结案状态与归档印章清晰区分验证');
  }

  // 4. Long text scrolling inside safe area (fixed header/tabs/footer)
  {
    const { context, page } = await openVerdict(1440, 900, { longText: true, earned: 4 });
    await page.getByRole('button', { name: /探索归档/ }).click();
    await page.waitForTimeout(240);
    // Open statements details to force long vertical content
    const statementsSummary = page.locator('details summary', { hasText: '玩家陈述记录' });
    await statementsSummary.click();
    await page.waitForTimeout(160);
    const beforeScroll = await verifyBounds(page, 1440, 900, 'long_before_scroll');
    assert.ok(beforeScroll.bodyScrollH > beforeScroll.bodyClientH, 'Expected scrollable body on long records');
    await page.locator('[data-verdict-body]').evaluate(el => (el.scrollTop = el.scrollHeight));
    const afterScroll = await verifyBounds(page, 1440, 900, 'long_after_scroll');
    assert.equal(beforeScroll.footer.y, afterScroll.footer.y, 'Footer must remain pinned while body scrolls');
    await page.screenshot({ path: resolve(out, 'verdict-long-scroll-1440x900.png'), fullPage: true, animations: 'disabled' });
    await context.close();
    pass('长记录内部滚动与固定页眉/页脚验证');
  }

  // 5. Multi-resolution matrix: 1600x900, 1440x900, 1280x800, 390x844, 844x390
  for (const [width, height] of [
    [1600, 900],
    [1440, 900],
    [1280, 800],
    [390, 844],
    [844, 390],
  ]) {
    const { context, page } = await openVerdict(width, height, { earned: 2 });
    await verifyBounds(page, width, height, `res_${width}x${height}_p1`);
    await page.screenshot({ path: resolve(out, `verdict-p1-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: /探索归档/ }).click();
    await page.waitForTimeout(220);
    await verifyBounds(page, width, height, `res_${width}x${height}_p3`);
    await page.screenshot({ path: resolve(out, `verdict-p3-${width}x${height}.png`), fullPage: true, animations: 'disabled' });
    // Verify return to hub works from footer
    await page.getByRole('button', { name: '返回大厅', exact: true }).click();
    await page.locator('[data-hall-scene]').waitFor();
    await context.close();
    pass(`多分辨率布局、安全区与返回大厅验证 ${width}x${height}`);
  }

  assert.deepEqual(errors, []);
} catch (err) {
  failure = String(err);
  throw err;
} finally {
  await writeFile(resolve(out, 'report.json'), JSON.stringify({ checks, metrics, errors, failure }, null, 2));
  await browser.close();
}
