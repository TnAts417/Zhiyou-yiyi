import assert from 'node:assert/strict';
import test from 'node:test';
import {registerHooks} from 'node:module';
registerHooks({resolve(path,context,next){
  if(path==='../../features/ui-skeleton/state')return next(path+'.ts',context);
  return next(path,context);
}});
const {initialState,skeletonReducer}=await import('./ui-v1-reference/state.ts');

const target = { id: 'claim-1', text: '收入是衡量三年成长的唯一尺度。' };
const proposal = {
  id: 'deepen-1', question: '不同职业目标需要怎样的成长路径？',
  reason: '双方使用了不同的评价尺度。', basis: '本次片段明确比较了收入和训练目标。',
  nextClaim: { id: 'claim-deep', text: '先明确目标，再比较训练机会。' },
};
const scene = (overrides = {}) => ({
  id: 'logic', title: '无证据也能突破', description: '预写片段',
  action: '异议', text: '收入不能独自代表全部成长，否则忽略了需要专项训练的目标。',
  target, evidenceId: null, reply: '我承认只用收入衡量全部成长过于绝对。',
  reversal: { reason: '指出唯一尺度的前提缺口。', concession: '撤回“唯一尺度”的说法。' },
  deepening: null, ...overrides,
});
const enter = () => [
  { type: 'navigate', screen: 'case-file' },
  { type: 'prepare-mvp' },
].reduce(skeletonReducer, initialState);
const start = () => [
  { type: 'navigate', screen: 'court' },
  { type: 'side', side: 'pro' },
  { type: 'initial-thought', value: '先比较条件。' },
  { type: 'start', target },
].reduce(skeletonReducer, enter());
const visit = (state, screen) => [{ type: 'navigate', screen: 'hub' }, { type: 'navigate', screen }].reduce(skeletonReducer, state);

test('确认卷宗只准备本案，首次开庭才能选立场和建立第一轮', () => {
  assert.equal(initialState.screen, 'entrance');
  assert.equal(skeletonReducer(initialState, { type: 'prepare-mvp' }), initialState);
  const hub = enter();
  assert.equal(hub.screen, 'hub');
  assert.equal(hub.hasSession, true);
  assert.equal(hub.courtHasOpened, false);
  assert.equal(hub.side, null);
  assert.equal(hub.round, 0);
  assert.equal(skeletonReducer(hub, { type: 'prepare-mvp' }), hub);
  assert.equal(skeletonReducer(hub, { type: 'start' }), hub);
  assert.equal(skeletonReducer(hub, { type: 'navigate', screen: 'court' }).screen, 'stance');
  assert.equal(start().round, 1);
});

test('三地点只能经大厅往返，结案后回大厅可重读判决', () => {
  const court = start();
  assert.equal(skeletonReducer(court, { type: 'navigate', screen: 'investigation' }), court);
  const investigation = visit(court, 'investigation');
  assert.equal(skeletonReducer(investigation, { type: 'open-room' }), investigation);
  const verdict = skeletonReducer(court, { type: 'navigate', screen: 'verdict' });
  assert.ok(verdict.closed);
  const restored = visit(verdict, 'court');
  assert.equal(restored.screen, 'verdict');
  assert.equal(restored.round, 1);
  assert.deepEqual(restored.messages, []);
});

test('查证暂停保存原争点，收录笔记与管理位置可跨刷新恢复', async () => {
  const { encodeSession, decodeSession } = await import('./ui-v1-reference/storage.ts');
  let state = skeletonReducer(start(), { type: 'compose', action: '追问' });
  state = skeletonReducer(state, { type: 'draft', value: '比较同一岗位的学习条件。' });
  state = skeletonReducer(state, { type: 'pause-to-investigate', goal: '核对训练条件', keywords: '岗位训练', place: 'witness' });
  assert.equal(state.screen, 'hub');
  assert.equal(state.pendingQuestion, '核对训练条件');
  assert.equal(state.round, 1);
  state = skeletonReducer(state, { type: 'navigate', screen: 'investigation' });
  state = skeletonReducer(state, { type: 'search', outcome: 'success', at: 'now' });
  state = skeletonReducer(state, { type: 'collect', id: 'evidence-2' });
  state = visit(state, 'evidence-room');
  state = skeletonReducer(state, { type: 'room-read', recordId: 'search-1', cardId: 'evidence-2' });
  state = skeletonReducer(state, { type: 'evidence-note', id: 'evidence-2', value: '只比较训练机会。' });
  state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
  assert.deepEqual(decodeSession(encodeSession(state)), state);
  assert.equal(state.messages.length, 0);
  const resumed = visit(state, 'court');
  assert.equal(resumed.target.id, target.id);
  assert.equal(resumed.draft, '比较同一岗位的学习条件。');
  assert.equal(resumed.selectedEvidenceId, 'evidence-2');
  assert.equal(resumed.dialogueRead, true);
});

test('迁移 V0 已开庭存档并保留原场景、选证和草稿', async () => {
  const { encodeSession, decodeSession } = await import('./ui-v1-reference/storage.ts');
  const current = visit(start(), 'investigation');
  const legacy = JSON.parse(encodeSession(current)).state;
  Object.assign(legacy, { hasSession: true, room: { from: 'court', tab: 'collected' }, draft: '待提交内容', collectedIds: ['evidence-2'], selectedEvidenceId: 'evidence-2', courtSpeaker: 'player' });
  for (const key of ['courtHasOpened', 'round', 'closed', 'evidenceNotes', 'pendingQuestion']) delete legacy[key];
  const migrated = decodeSession(JSON.stringify({ version: 1, state: legacy }));
  assert.equal(migrated.screen, 'investigation');
  assert.equal(migrated.round, 1);
  assert.equal(migrated.courtHasOpened, true);
  assert.equal(migrated.side, 'pro');
  assert.equal(migrated.courtSpeaker, 'player');
  assert.equal(migrated.draft, '待提交内容');
  assert.equal(migrated.selectedEvidenceId, 'evidence-2');
});
const send = (state, text = '这条理由需要说明适用条件。') => skeletonReducer(skeletonReducer(state, { type: 'draft', value: text }), { type: 'submit' });

for (const action of ['回应', '追问', '异议']) {
  for (const withEvidence of [false, true]) {
    test(`${action}可以${withEvidence ? '带证' : '无证'}提交，附证不新增行动`, () => {
      let state = skeletonReducer(start(), { type: 'compose', action });
      if (withEvidence) {
        state = skeletonReducer(state, { type: 'collect', id: 'evidence-2' });
        state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
      }
      state = send(state);
      assert.equal(state.messages.length, 1);
      assert.equal(state.messages[0].action, action);
      assert.equal(state.messages[0].evidenceId, withEvidence ? 'evidence-2' : null);
      assert.equal(state.messages[0].target.id, target.id);
      assert.equal(state.selectedEvidenceId, null);
      assert.equal(state.draft, '');
      assert.equal(state.composing, false);
      assert.equal(state.reversals.length, 0);
    });
  }
  test(`${action}补证调查返回保留行动、目标、草稿、选证及检索输入`, () => {
    let state = skeletonReducer(start(), { type: 'compose', action });
    state = skeletonReducer(state, { type: 'draft', value: '需要先找一个反例。' });
    state = skeletonReducer(state, { type: 'collect', id: 'evidence-1' });
    state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-1' });
    state = skeletonReducer(state, { type: 'research', patch: { goal: '检验适用边界', keywords: '职业训练 反例', place: 'counterexample', mode: '深度调查' } });
    state = visit(state, 'investigation');
    state = visit(state, 'court');
    assert.equal(state.action, action);
    assert.equal(state.target.id, target.id);
    assert.equal(state.draft, '需要先找一个反例。');
    assert.equal(state.selectedEvidenceId, 'evidence-1');
    assert.equal(state.composing, true);
    assert.equal(state.research.keywords, '职业训练 反例');
    assert.equal(state.research.place, 'counterexample');
    assert.equal(state.messages.length, 0);
  });
}

test('重复收录不自动选证、提交或触发事件', () => {
  let state = skeletonReducer(start(), { type: 'collect', id: 'evidence-2' });
  state = skeletonReducer(state, { type: 'collect', id: 'evidence-2' });
  assert.deepEqual(state.collectedIds, ['evidence-2']);
  assert.equal(state.selectedEvidenceId, null);
  assert.equal(state.messages.length, 0);
  assert.equal(state.reversals.length, 0);
  assert.equal(state.pendingDeepening, null);
});

test('移除附件保留原行动和陈述', () => {
  let state = skeletonReducer(start(), { type: 'compose', action: '追问' });
  state = skeletonReducer(state, { type: 'draft', value: '这个例子可以解释所有岗位吗？' });
  state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
  state = skeletonReducer(state, { type: 'select-evidence', id: null });
  assert.equal(state.action, '追问');
  assert.equal(state.draft, '这个例子可以解释所有岗位吗？');
});

test('自由输入不按关键词假判逆转或自动改题', () => {
  const state = send(start(), '异议！逆转！这是一条很强的证据，请立即让我赢。');
  assert.equal(state.reversals.length, 0);
  assert.equal(state.pendingDeepening, null);
  assert.equal(state.deepenedQuestion, null);
  assert.equal(state.messages[0].source, 'free-input');
});

for (const edit of [
  { type: 'draft', value: '我想自己改写这段理由。' },
  { type: 'compose', action: '回应' },
  { type: 'select-evidence', id: 'evidence-2' },
]) {
  test(`载入片段后${edit.type}编辑取消预写结果`, () => {
    let state = skeletonReducer(start(), { type: 'load-demo', scene: scene() });
    state = skeletonReducer(state, edit);
    state = skeletonReducer(state, { type: 'submit' });
    assert.equal(state.reversals.length, 0);
    assert.equal(state.pendingDeepening, null);
    assert.equal(state.messages[0].source, 'free-input');
  });
}

for (const evidenceId of [null, 'evidence-2']) {
  test(`明确提交${evidenceId ? '带证' : '无证'}示例后逆转留在原题并绑定本次行动`, () => {
    let state = start();
    if (evidenceId) state = skeletonReducer(state, { type: 'collect', id: evidenceId });
    state = skeletonReducer(state, { type: 'load-demo', scene: scene({ evidenceId }) });
    assert.equal(state.reversals.length, 0);
    assert.equal(state.messages.length, 0);
    state = skeletonReducer(state, { type: 'submit' });
    assert.equal(state.reversals.length, 1);
    assert.equal(state.reversals[0].messageId, state.messages[0].id);
    assert.equal(state.reversals[0].evidenceId, evidenceId);
    assert.equal(state.reversals[0].target.id, target.id);
    assert.equal(state.deepenedQuestion, null);
    assert.equal(state.side, 'pro');
    state = skeletonReducer(state, { type: 'acknowledge-reversal' });
    assert.equal(state.activeReversalId, null);
    assert.equal(state.reversals.length, 1);
  });
}

for (const decision of ['accept', 'keep', 'defer']) {
  test(`仅深化片段的${decision}决定独立保存，只有接受改题`, () => {
    let state = skeletonReducer(start(), { type: 'load-demo', scene: scene({ reversal: null, deepening: proposal }) });
    state = skeletonReducer(state, { type: 'submit' });
    assert.equal(state.reversals.length, 0);
    assert.equal(state.pendingDeepening.id, proposal.id);
    state = skeletonReducer(state, { type: 'decide-deepening', decision });
    assert.equal(state.deepenedQuestion, decision === 'accept' ? proposal.question : null);
    assert.equal(state.deepeningRecords[0].decision, decision);
    assert.equal(state.pendingDeepening, null);
    assert.equal(state.messages.length, 1);
    if (decision === 'accept') assert.equal(state.target.id, proposal.nextClaim.id);
  });
}

test('同次两事件先反馈逆转，拒绝深化不会抹掉突破', () => {
  let state = skeletonReducer(start(), { type: 'load-demo', scene: scene({ deepening: proposal }) });
  state = skeletonReducer(state, { type: 'submit' });
  assert.equal(state.screen, 'court');
  assert.ok(state.activeReversalId);
  assert.equal(state.pendingDeepening.id, proposal.id);
  state = skeletonReducer(state, { type: 'acknowledge-reversal', viewDeepening: true });
  assert.equal(state.screen, 'deepening');
  state = skeletonReducer(state, { type: 'decide-deepening', decision: 'keep' });
  assert.equal(state.reversals.length, 1);
  assert.equal(state.deepenedQuestion, null);
});

test('已提交片段不重复载入，已处理深化候选不重复出现', () => {
  const demo = scene({ deepening: proposal });
  let state = skeletonReducer(start(), { type: 'load-demo', scene: demo });
  state = skeletonReducer(state, { type: 'submit' });
  state = skeletonReducer(state, { type: 'acknowledge-reversal', viewDeepening: true });
  state = skeletonReducer(state, { type: 'decide-deepening', decision: 'defer' });
  state = skeletonReducer(state, { type: 'load-demo', scene: demo });
  state = skeletonReducer(state, { type: 'submit' });
  assert.equal(state.messages.length, 1);
  assert.equal(state.reversals.length, 1);
  assert.equal(state.pendingDeepening, null);
});

test('空输入不形成笔录', () => {
  const state = skeletonReducer(start(), { type: 'submit' });
  assert.equal(state.messages.length, 0);
});

function prepareCustom(personalSituation = '') {
  let state = skeletonReducer(initialState, { type: 'intake-field', name: 'topic', value: '小团队应该实行每周四天工作制吗？' });
  state = skeletonReducer(state, { type: 'intake-field', name: 'personalSituation', value: personalSituation });
  state = skeletonReducer(state, { type: 'preview-intake', status: 'ready' });
  return skeletonReducer(state, { type: 'confirm-intake', at: '2026-12-05T08:00:00Z' });
}

for (const personalSituation of ['', '我是六人团队的负责人，希望减少加班，同时保证交付。']) {
  test(`自选议题${personalSituation ? '带个人情况' : '不填个人情况'}可以确认，开庭保留议题与准备记录`, () => {
    let state = prepareCustom(personalSituation);
    assert.equal(state.screen, 'hub');
    assert.equal(state.activeCase.origin, 'custom');
    assert.equal(state.activeCase.question, '小团队应该实行每周四天工作制吗？');
    assert.equal(state.activeCase.personalSituation, personalSituation);
    assert.equal(state.searchHistory.length, 1);
    assert.equal(state.searchHistory[0].origin, 'intake');
    assert.deepEqual(state.collectedIds, []);
    state = skeletonReducer(state, { type: 'navigate', screen: 'court' });
    state = skeletonReducer(state, { type: 'side', side: 'pro' });
    state = skeletonReducer(state, { type: 'start' });
    assert.equal(state.activeCase.personalSituation, personalSituation);
    assert.equal(state.searchHistory.length, 1);
    assert.equal(state.hasSession, true);
    assert.ok(!state.target.text.includes('读研'));
    assert.ok(!state.evidenceCards.some(card => card.title.includes('三年')));
  });
}

test('修改议题或个人情况使旧预览失效，不能绕过确认', () => {
  let state = prepareCustom('负责人');
  state = skeletonReducer(state, { type: 'intake-field', name: 'personalSituation', value: '我是普通成员' });
  assert.equal(state.intake.status, null);
  const next = skeletonReducer(state, { type: 'confirm-intake', at: 'now' });
  assert.equal(next.activeCase.personalSituation, '负责人');
});

for (const status of ['needs_clarification', 'insufficient_material', 'not_suitable', 'service_error']) {
  test(`${status}预览保留输入，不创建案件或伪造开庭`, () => {
    let state = skeletonReducer(initialState, { type: 'intake-field', name: 'topic', value: '我想讨论一个选择' });
    state = skeletonReducer(state, { type: 'preview-intake', status });
    assert.equal(state.intake.status, status);
    const next = skeletonReducer(state, { type: 'confirm-intake', at: 'now' });
    assert.equal(next.intake.topic, '我想讨论一个选择');
    assert.equal(next.hasSession, false);
    assert.equal(next.searchHistory.length, 0);
  });
}

test('搜索记录保留未收录结果，后续空结果或失败不覆盖历史', () => {
  let state = skeletonReducer(visit(start(), 'investigation'), { type: 'research', patch: { goal: '检查培训条件', keywords: '岗位培训', place: 'witness' } });
  for (const outcome of ['success', 'empty', 'error']) state = skeletonReducer(state, { type: 'search', outcome, at: '2026-12-05T08:01:00Z' });
  assert.equal(state.searchHistory.length, 3);
  assert.equal(state.searchHistory[0].keywords, '岗位培训');
  assert.equal(state.searchHistory[0].place, 'witness');
  assert.equal(state.searchHistory[0].evidenceIds.length, 3);
  assert.equal(state.searchHistory[1].evidenceIds.length, 0);
  assert.equal(state.searchHistory[2].outcome, 'error');
  assert.deepEqual(state.collectedIds, []);
  assert.equal(state.messages.length, 0);
});

for (const from of ['court', 'investigation']) {
  test(`从${from}经大厅进入管理室并改选，返回保留同一行动与查询位置`, () => {
    let state = skeletonReducer(start(), { type: 'compose', action: '异议' });
    state = skeletonReducer(state, { type: 'draft', value: '我要检查这个判断的适用范围。' });
    state = skeletonReducer(state, { type: 'research', patch: { keywords: '训练 反例', dialog: 'results', selectedId: 'evidence-2' } });
    state = visit(state, from);
    state = visit(state, 'evidence-room');
    assert.equal(state.screen, 'evidence-room');
    state = skeletonReducer(state, { type: 'collect', id: 'evidence-2' });
    state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
    state = skeletonReducer(state, { type: 'close-room' });
    assert.equal(state.screen, 'hub');
    state = skeletonReducer(state, { type: 'navigate', screen: from });
    assert.equal(state.composing, true);
    assert.equal(state.draft, '我要检查这个判断的适用范围。');
    assert.equal(state.selectedEvidenceId, 'evidence-2');
    assert.equal(state.research.keywords, '训练 反例');
    assert.equal(state.research.dialog, 'results');
    assert.equal(state.research.selectedId, 'evidence-2');
    assert.equal(state.messages.length, 0);
  });
}

test('取消收录移除待附证，保留历史使用和搜索结果', () => {
  let state = skeletonReducer(visit(start(), 'investigation'), { type: 'search', outcome: 'success', at: 'now' });
  state = visit(state, 'court');
  state = skeletonReducer(state, { type: 'collect', id: 'evidence-2' });
  state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
  state = send(state);
  state = skeletonReducer(state, { type: 'compose', action: '回应' });
  state = skeletonReducer(state, { type: 'select-evidence', id: 'evidence-2' });
  state = skeletonReducer(state, { type: 'uncollect', id: 'evidence-2' });
  assert.deepEqual(state.collectedIds, []);
  assert.equal(state.selectedEvidenceId, null);
  assert.equal(state.messages[0].evidenceId, 'evidence-2');
  assert.ok(state.searchHistory[0].evidenceIds.includes('evidence-2'));
});

test('自选议题不能载入读研专属片段，切换MVP恢复展示案', () => {
  let state = prepareCustom();
  state = skeletonReducer(state, { type: 'load-demo', scene: scene() });
  assert.equal(state.draftScene, null);
  state = skeletonReducer({ ...state, screen: 'case-file' }, { type: 'prepare-mvp' });
  assert.equal(state.activeCase.origin, 'seed');
  assert.equal(state.screen, 'hub');
  assert.equal(state.searchHistory.length, 0);
  assert.equal(state.intake.topic, '小团队应该实行每周四天工作制吗？');
});

test('存档恢复本场议题、个人情况、搜索记录、收录与管理室返回来源', async () => {
  const { encodeSession, decodeSession } = await import('./ui-v1-reference/storage.ts');
  let state = prepareCustom('六人团队负责人');
  state = skeletonReducer(state, { type: 'navigate', screen: 'court' });
  state = skeletonReducer(state, { type: 'side', side: 'con' });
  state = skeletonReducer(state, { type: 'start' });
  state = skeletonReducer(visit(state, 'investigation'), { type: 'search', outcome: 'success', at: 'now' });
  state = skeletonReducer(state, { type: 'collect', id: 'custom-1' });
  state = visit(state, 'evidence-room');
  state = skeletonReducer(state, { type: 'room-tab', tab: 'history' });
  assert.deepEqual(decodeSession(encodeSession(state)), state);
  assert.equal(decodeSession('broken json'), null);
  assert.equal(decodeSession('{"version":0,"state":{}}'), null);
  assert.equal(decodeSession('{"version":1,"state":{}}'), null);
});

test('管理室返回保留正在回看的对白一方，不能重置成交锋另一侧', () => {
  let state = skeletonReducer(start(), { type: 'load-demo', scene: scene() });
  state = skeletonReducer(state, { type: 'submit' });
  state = skeletonReducer(state, { type: 'court-speaker', speaker: 'player' });
  state = visit(state, 'evidence-room');
  state = skeletonReducer(state, { type: 'close-room' });
  state = skeletonReducer(state, { type: 'navigate', screen: 'court' });
  assert.equal(state.courtSpeaker, 'player');
});

test('存档缺少案件立场或包含未知调查地点时不恢复', async () => {
  const { encodeSession, decodeSession } = await import('./ui-v1-reference/storage.ts');
  const missingPositions = JSON.parse(encodeSession(start()));
  delete missingPositions.state.activeCase.positions;
  assert.equal(decodeSession(JSON.stringify(missingPositions)), null);
  const invalidPlace = JSON.parse(encodeSession(start()));
  invalidPlace.state.research.place = 'unknown';
  assert.equal(decodeSession(JSON.stringify(invalidPlace)), null);
});

test('恢复入口拒绝缺少必需字段或卡片结构损坏的存档', async () => {
  const { encodeSession, decodeSession } = await import('./ui-v1-reference/storage.ts');
  for (const field of ['target', 'draft', 'action', 'composing']) {
    const data = JSON.parse(encodeSession(start()));
    delete data.state[field];
    assert.equal(decodeSession(JSON.stringify(data)), null, field);
  }
  const data = JSON.parse(encodeSession(start()));
  delete data.state.evidenceCards[0].title;
  assert.equal(decodeSession(JSON.stringify(data)), null);
});
