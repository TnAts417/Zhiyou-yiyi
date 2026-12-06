import assert from 'node:assert/strict';
import {createRequire, registerHooks} from 'node:module';
registerHooks({resolve(name, context, next) {
  try {return next(name, context)} catch(error) {
    if(name.startsWith('.') && !/\.[a-z]+$/i.test(name)) return next(name+'.ts',context);
    throw error;
  }
}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {dossierCase}=await import('../../features/ui-skeleton/live-case.ts');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const url=process.env.PREVIEW_URL || 'http://127.0.0.1:3258';
const oldView='我倾向读研，因为能获得系统训练。';
const newView='我支持有固定反馈的训练路径。';
const topic='怎样比较两个岗位的反馈质量？';
const evidenceText='这份反馈记录说明训练条件需要分别比较。';
const game=begin('正方',oldView,dossierCase);
const card={id:'feedback-record',title:'固定答疑记录',summary:'每周讨论项目反馈。',type:'案例',source:'demo',relevance:'比较训练条件',limitation:'固定案例'};
game.cards=[card];
try {
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  await page.addInitScript(save=>{
    if(!localStorage.getItem('zhiyou-court-v2')) localStorage.setItem('zhiyou-court-v2',JSON.stringify(save));
  },{game,draft:emptyMove,view:{screen:'court',hasSession:true},atEntrance:false});
  const click=name=>page.getByRole('button',{name}).first().click();
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game);
  await page.route('**/api/debate',async route=>{
    const move=route.request().postDataJSON();
    if(move.opening)return route.fulfill({json:{text:'怎样衡量反馈质量？'}});
    const objection=move.action==='异议';
    const claim=move.game.claims.find(c=>c.id===move.target);
    const dialogue=objection?'我收窄到能获得固定反馈的岗位。':'我们继续比较训练条件。';
    await route.fulfill({json:{reason:'需要比较具体训练条件。',dialogue,support:'部分支持',sustained:objection,basisCardIds:[],emotion:'thoughtful',events:[],mode:'固定响应',playerClaim:null,opponentClaim:null,question:null,
      change:objection?{kind:'限定',target:claim.id,quote:dialogue}:null,
      reversal:objection?{target:claim,reason:'单凭年限无法推断训练质量。',quote:move.text,concession:dialogue,basisCardIds:[]}:null,
      proposal:objection?{question:topic,discovery:'训练条件决定比较范围。',quote:move.text}:null}});
  });
  await page.route('**/api/verdict',route=>route.fulfill({json:{summary:'已经比较两种反馈方式。',commonGround:[],disagreements:[],conditionalConclusions:[],openQuestions:[],mode:'固定响应'}}));
  await page.goto(url);
  for(const scene of ['investigation','evidence-room','court']){
    await page.locator('[data-hall-return-badge]').click();
    await page.locator('[data-door="'+scene+'"]').click();
  }
  const act=async(action,text)=>{
    await page.locator('[data-action="'+action+'"]').click();
    await page.locator('#ui-draft').fill(text);
    if(text===evidenceText){
      await click(/^附加证物/);
      await page.getByLabel('选择已收录的证物').selectOption(card.id);
      assert.equal(await page.locator('#ui-draft').inputValue(),text);
      await click('保存并返回大厅');
      await page.locator('[data-door="evidence-room"]').click();
      await page.getByRole('button',{name:/本次选证，1 份已选/}).waitFor();
      assert.match(await page.locator('[data-area="selected"] label').innerText(),/固定答疑记录/);
      await page.locator('[data-hall-return-badge]').click();
      await page.locator('[data-door="court"]').click();
      assert.equal(await page.locator('#ui-draft').inputValue(),text);
    }
    await click(new RegExp('^提交'+action));
    await page.waitForFunction(t=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.some(l=>l.text===t),text);
  };
  await act('回应',evidenceText);
  const snapshot=(await save()).lines.find(l=>l.text===evidenceText).evidence;
  await click('庭审笔录');await click('管理此观点');
  await page.locator('#claim-text').fill(newView);await click('保存观点记录');await click(/关闭庭审笔录/);
  await Promise.all([
    page.locator('[data-court-fx="objection"]').waitFor(),
    act('异议','岗位有收入，并不能推出岗位一定提供项目训练。')
  ]);
  await page.getByRole('dialog',{name:/逆转/}).waitFor();
  await click(/跳过演出，继续庭审/);
  assert.equal((await save()).topic,game.topic);
  await click(/有一个问题待深化/);
  await click(/接受深化问题，继续探索/);
  await page.locator('[data-action="回应"]').waitFor();
  await page.reload();
  assert.equal((await save()).topic,topic);
  await act('回应','我会比较实际项目的反馈频率。');
  await click('申请结案');await click('归档并查看判决书');await click(/03.*探索/);
  const record=await page.locator('[data-verdict-body]').innerText();
  for(const original of [game.topic,snapshot.target.text,card.title,evidenceText])assert.ok(record.includes(original),original);
  const final=await save();
  assert.ok(final.claims.some(c=>c.text===newView&&c.previousId));
  assert.equal(final.history.at(-1).proposal.question,topic);
  console.log('PASS',width,'旧档、三场景、原题附证与修正、逆转后自主深化、刷新与结案回溯');
  await page.close();
 }
} finally {await browser.close()}
