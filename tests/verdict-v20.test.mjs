import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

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

const { begin } = await import('../lib/game.ts');
const { initialState } = await import('../features/ui-skeleton/state.ts');
const { buildVerdictModel } = await import('../features/ui-skeleton/verdict-model.ts');

test('Verdict V2.0 投影去重开场陈述与重复问题，不把未出示证物计入出示数量', () => {
  const game = begin('正方', '开庭前希望比较培养机制。');
  // Collected card that was NEVER presented in court
  game.cards = [
    {
      id: 'collected-only',
      title: '仅收录未出示',
      summary: '未在庭审中附证。',
      type: '资料卡',
      source: 'demo',
      relevance: '训练条件',
    },
  ];
  const opening = game.lines[0].text;
  game.phase = 'verdict';
  game.finalView = '结案时认为需按职业目标细分。';
  game.verdict = {
    summary: '双方明确了需区分培养条件。',
    commonGround: ['需要具体训练反馈', '需要具体训练反馈'],
    disagreements: ['机会成本权重不同'],
    conditionalConclusions: ['若岗位缺少带教，读研更有优势'],
    openQuestions: ['如何衡量长期隐性成长？', '如何衡量长期隐性成长？'],
    mode: '模型演示',
  };

  const state = {
    ...initialState,
    initialThought: '开庭前希望比较培养机制。',
    collectedIds: ['collected-only'],
    reply: opening,
    pendingQuestion: '如何衡量长期隐性成长？',
  };

  const model = buildVerdictModel(state, game);
  assert.equal(model.questionChanged, false);
  assert.equal(model.earlyClose, true);
  assert.equal(model.isSparseFindings, true);
  assert.equal(model.sourceColophon, '庭审探索卷宗 · 已归档');
  assert.equal(model.presentedEvidence.length, 0);
  assert.deepEqual(model.followUpReplies, []);
  assert.deepEqual(model.commonGround, ['需要具体训练反馈']);
  assert.equal(model.openQuestionItems.length, 1);
  assert.equal(model.earnedCount, 0);
  assert.equal(model.conceded, false);
});

test('Verdict V2.1 提前结案时为开庭陈述中的遗留追问标注来源标签', () => {
  const game = begin('正方', '');
  const opening = game.lines[0].text;
  const trailingQuestion = opening.split('。').pop()?.trim() ?? opening;
  game.phase = 'verdict';
  game.verdict = {
    summary: '你在开庭陈述后结束了探索，卷宗中尚无交叉质询。',
    commonGround: [],
    disagreements: [],
    conditionalConclusions: [],
    openQuestions: [trailingQuestion],
    mode: '模型演示',
  };
  const model = buildVerdictModel({ ...initialState }, game);
  assert.equal(model.isSparseFindings, true);
  assert.equal(model.openQuestionItems.length, 1);
  assert.equal(model.openQuestionItems[0].tag, '开庭遗留追问');
  assert.equal(model.sourceColophon, '庭审探索卷宗 · 已归档');
});

test('Verdict V2.0 正确区分深化改题、认输结案、真实出示证物与真实成就', () => {
  const game = begin('反方', '');
  const card = {
    id: 'presented-1',
    title: '岗位带教实录',
    summary: '一线团队也可提供系统代码评审与研究训练。',
    type: '案例',
    source: 'demo',
    relevance: '训练边界',
  };
  game.cards = [card];
  game.conceded = true;
  game.phase = 'verdict';
  game.side = '正方';
  game.lines.push({
    round: 1,
    speaker: 'user',
    topic: game.topic,
    action: '异议',
    text: '并非只有读研才能获得系统训练。',
    cardIds: [card.id],
    evidence: { target: game.claims[0], cards: [card], explanation: '附证说明岗位也能训练。' },
  });
  game.events.push({ name: '发现者', reason: '指出了训练环境的前提条件。', round: 1 });
  game.verdict = {
    summary: '认输归档后的认知摘要。',
    commonGround: [],
    disagreements: [],
    conditionalConclusions: [],
    openQuestions: [],
    mode: '正式模型',
  };

  const state = {
    ...initialState,
    side: 'con',
    deepenedQuestion: '不同岗位条件下，系统训练的替代路径有哪些？',
    messages: [
      {
        id: '1',
        text: '并非只有读研才能获得系统训练。',
        action: '异议',
        target: { id: game.claims[0].id, text: game.claims[0].text },
        evidenceId: card.id,
        deepened: false,
        source: 'free-input',
      },
    ],
  };

  const model = buildVerdictModel(state, game);
  assert.equal(model.conceded, true);
  assert.equal(model.questionChanged, true);
  assert.equal(model.firstSide, '反方');
  assert.equal(model.currentSide, '正方');
  assert.equal(model.presentedEvidence.length, 1);
  assert.equal(model.earnedCount, 1);
  assert.equal(model.achievements.find(a => a.title === '发现者')?.earned, true);
  assert.equal(model.achievements.find(a => a.title === '求证者')?.earned, false);
});
