import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { portraitPath, newCourtMessage, actionSemantic, submittedEvidence } from '../features/ui-skeleton/court-presentation.ts';
test('live evidence presentation preserves the submitted source snapshot after inventory changes', () => {
  const card = { id:'same-source', title:'原始材料', summary:'提交时摘要', source:'zhihu', url:'https://www.zhihu.com/question/123', receipt:'original' };
  const game = { lines:[{ speaker:'user', evidence:{ cards:[card] } }], cards:[{...card, summary:'之后重新检索的摘要', receipt:'new'}] };
  assert.equal(submittedEvidence(game, {id:'0',evidenceId:card.id}), card);
  assert.equal(submittedEvidence(game, {id:'0',evidenceId:'missing'}), undefined);
  assert.equal(submittedEvidence(game, {id:'0',evidenceId:null}), undefined);
  assert.equal(submittedEvidence(null, {id:'0',evidenceId:card.id}), undefined);
});
test('restored history, re-renders, attachment edits and reading never become new performance events', () => {
  const old = [{id:'message-1', action:'回应', text:'a', evidenceId:null}];
  assert.equal(newCourtMessage(old,old),null);
  assert.equal(newCourtMessage(old,structuredClone(old)),null);
  assert.equal(newCourtMessage(old,[]),null);
  assert.equal(newCourtMessage(old,[...old, {...old[0]}]),null);
  assert.equal(newCourtMessage(old,[...old,{id:'message-2',action:'异议',text:'b'}]).id,'message-2');
});
test('semantic mappings always stay within identity and fall back to an actual default portrait', () => {
  for (const identity of ['defense','prosecution','judge']) for (const semantic of ['neutral','question','answer','counter_question','objection','think','pressured','surprised','evidence','relieved','judge_neutral','judge_warning','judge_decision','unsupported']) {
    const path=portraitPath(identity,semantic);
    assert.ok(path.includes('/'+identity+'-'));
    assert.ok(existsSync(resolve('public'+path)),path);
  }
  assert.equal(actionSemantic('异议'),'objection');
  assert.equal(actionSemantic('追问',true),'evidence');
});
test('formal layers all belong to V3, share the master canvas, and never use the reference as a runtime background', () => {
  const manifest=JSON.parse(readFileSync('features/ui-skeleton/court-assets.json','utf8'));
  assert.deepEqual(manifest.coordinateSystem,[1672,941]);
  assert.equal(manifest.layers.length,5);
  assert.equal(manifest.portraits.length,16);
  for(const layer of manifest.layers) {
    assert.deepEqual(layer.outputSize,[1672,941]);
    assert.ok(existsSync(resolve('public'+layer.src)));
    assert.equal(layer.version,'court-v3');
    if(layer.id.includes('desk'))assert.equal(layer.alpha,true);
  }
  assert.match(readFileSync('features/ui-skeleton/CourtStage.tsx','utf8'),/layer.id !== 'reference'/);
});
