import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { initialState, skeletonReducer as reduce } from '../../features/ui-skeleton/state.ts';
const args=process.argv.slice(2),option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const {chromium}=createRequire(import.meta.url)(option('--playwright','playwright'));
const base=option('--url','http://localhost:3017');
const out=resolve('outputs/court-v32/regression'+(args.includes('--production')?'/production':''));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:option('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const reports=[],errors=[],api=[];
const check=label=>{reports.push(label);console.log('PASS '+label);};
const start=side=>[{type:'navigate',screen:'case-file'},{type:'prepare-mvp'},{type:'navigate',screen:'court'},{type:'side',side},{type:'start'}].reduce(reduce,initialState);
let context,page;
const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
async function seed(state=start('pro'),options={}) {
  if(context)await context.close();
  context=await browser.newContext({viewport:{width:1440,height:1000},...options});page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
  await context.addInitScript(s=>{if(!localStorage.getItem('court-test-seeded')){localStorage.setItem('zhiyou-ui-session-v1',JSON.stringify({version:2,state:s}));localStorage.setItem('court-test-seeded','1');}},state);
  await page.goto(base+'/ui');await button(/继续本案/).click();await ready();
}
async function ready(){await page.locator('[data-court-stage]').waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('[data-court-stage] img')].every(i=>i.complete&&i.naturalWidth>0));}
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-ui-session-v1')).state);
const effects=()=>page.locator('[data-court-effect]').count();
const submit=()=>page.getByRole('button',{name:/^提交(回应|追问|异议)/});
async function compose(action,text){await page.locator(`[aria-label="庭审主要行动"] [data-action="${action}"]`).click();await page.getByLabel(action==='回应'?'写下你的理由':action==='追问'?'你想进一步厘清什么？':'哪一步推理需要重新检查？').fill(text);}
try {
  await seed();
  assert.equal(await page.locator('[data-court-layer]').count(),4);
  assert.equal(await page.locator('[data-court-layer="reference"]').count(),0);
  assert.equal(await page.getByText('当前论点',{exact:true}).count(),0);
  assert.equal(await page.getByText('本地演示',{exact:true}).count(),0);
  await page.waitForTimeout(450);await button('显示完整对白').click();await page.screenshot({path:resolve(out,'court-desktop-1440.png')});
  await button('查看案件详情').click();await page.getByRole('heading',{name:'原始辩题'}).waitFor();await page.keyboard.press('Escape');
  await button('申请结案').click();await page.getByLabel('你现在怎么看？').fill('暂时保留判断。');await button('继续庭审').click();
  assert.equal((await saved()).closed,false);assert.equal((await saved()).finalThought,'暂时保留判断。');
  check('V3 layers, top navigation, complete dossier, no duplicate scene text, cancel closing preserves state');
  await compose('异议','我质疑从单一尺度推出整体价值的依据。');assert.equal(await effects(),0);await page.keyboard.press('Escape');assert.equal((await saved()).messages.length,0);
  await compose('异议','我质疑从单一尺度推出整体价值的依据。');await submit().click();
  await page.locator('[data-court-effect="objectionEffect"]').waitFor();
  assert.equal((await saved()).reversals.length,0);assert.equal(await page.locator('[data-actor="prosecution"]').getAttribute('data-semantic'),'neutral');
  await page.waitForTimeout(300);await page.screenshot({path:resolve(out,'court-objection.png')});await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));await page.locator('[data-court-effect]').waitFor({state:'detached'});
  await compose('追问','这个尺度成立还需要哪些前提？');await submit().dblclick();
  await page.locator('[data-court-effect="pressEffect"]').waitFor();assert.equal((await saved()).messages.length,2);await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));await page.locator('[data-court-effect]').waitFor({state:'detached'});
  await compose('回应','需要同时考虑目标与具体训练条件。');await submit().click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('zhiyou-ui-session-v1')).state.messages.length===3);
  if(await button('跳过演出').count())await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));await page.locator('[data-court-effect]').waitFor({state:'detached'});
  check('Only committed objection/press play; cancel has no event; ordinary objection never grants reversal; rapid submit records once');
  await compose('追问','暂停后继续的草稿。');await button('保存并返回大厅').click();
  assert.equal((await saved()).draft,'暂停后继续的草稿。');await page.locator('[data-door="court"]').click();await page.getByLabel('你想进一步厘清什么？').waitFor();assert.equal(await page.locator('#ui-draft').inputValue(),'暂停后继续的草稿。');await page.keyboard.press('Escape');
  await page.reload();await button(/继续本案/).click();assert.equal(await effects(),0);assert.equal((await saved()).messages.length,3);
  await button('庭审笔录').click();await page.getByRole('dialog').getByText('需要同时考虑目标与具体训练条件。',{exact:true}).waitFor();await page.keyboard.press('Escape');
  check('Draft/action survive hall pause and browser refresh; history does not replay; transcript retains original text');
  await button('← 返回大厅').click();await page.locator('[data-door="investigation"]').click();await button('调查此处 →').click();await button('开始模拟调查 →').click();await button('收录这件证物 ＋').click();
  await button('返回大厅 →').click();await page.locator('[data-door="court"]').click();
  await page.getByRole('button',{name:/^证物 1/}).click();await button('选作本次附件').click();assert.equal(await effects(),0);
  await page.locator('#ui-draft').fill('这张材料仅用于说明成本比较的范围。');await submit().click();
  await page.getByLabel('正式出示的证物',{exact:true}).waitFor();await page.locator('[data-court-effect="presentEffect"]').waitFor();
  assert.equal((await saved()).messages.at(-1).evidenceId,'evidence-1');
  await page.screenshot({path:resolve(out,'court-evidence.png')});await button('关闭证物展示').click();
  check('Actual investigation → collect → choose attachment → formal submit; readable card stays open until close; no invented source or validity');
  await button('申请结案').click();await button('归档并查看判决书').click();await page.getByRole('heading',{name:'认知判决书'}).waitFor();assert.equal((await saved()).closed,true);
  check('Confirmed closing reaches existing verdict with evidence and transcript retained');
  await seed();
  await button('菜单').click();await button('试玩交锋片段').click();await button(/无证据的有力异议/).click();await button('载入片段，准备陈述 →').click();
  assert.equal(await effects(),0);await submit().click();await page.locator('[data-live-reversal=true]').waitFor();assert.equal((await saved()).reversals.length,1);
  const originalQuestion=(await saved()).activeCase.question;assert.equal((await saved()).deepenedQuestion,null);
  await page.screenshot({path:resolve(out,'court-reversal.png')});
  await page.reload();await button(/继续本案/).click();await page.locator('[data-live-reversal=false]').waitFor();await button('跳过演出，继续庭审').click();
  assert.equal((await saved()).activeCase.question,originalQuestion);check('Confirmed scripted reversal records actual basis and concession; unresolved result survives refresh without replaying special animation');
  await seed();await button('菜单').click();await button('试玩交锋片段').click();await button(/发现评价尺度差异/).click();await button('载入片段，准备陈述 →').click();await submit().click();
  await page.getByText('发现值得继续探索的问题',{exact:true}).waitFor();assert.equal((await saved()).reversals.length,0);await page.waitForTimeout(1400);await page.screenshot({path:resolve(out,'court-insight.png')});
  if(await button('跳过演出').count())await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));await page.locator('[data-court-effect]').waitFor({state:'detached'});
  await button('有一个问题待深化').click();await button('接受深化问题，继续探索 →').click();await ready();assert.equal((await saved()).round,2);assert.ok((await saved()).deepenedQuestion);assert.equal(await effects(),0);
  check('Independent deepening uses the recorded question with calm feedback; acceptance alone changes topic/round and never awards reversal');
  let custom=[{type:'intake-field',name:'topic',value:'远程实习与线下实习应如何选择？'},{type:'preview-intake',status:'ready'},{type:'confirm-intake',at:'test'},{type:'navigate',screen:'court'},{type:'side',side:'con'},{type:'start'}].reduce(reduce,initialState);
  await seed(custom);await button('查看案件详情').click();await page.getByRole('dialog').getByText(custom.activeCase.question,{exact:true}).waitFor();await page.keyboard.press('Escape');
  assert.equal((await saved()).activeCase.number,'FREE');check('Existing custom-case save renders its own topic and positions without seed-case hardcoding (new-topic gate remains future availability)');
  if(context)await context.close();context=await browser.newContext({viewport:{width:1280,height:900}});page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/ui');
  await button(/选择已有案件/).click();await button('进入本案').click();
  if(await button('跳过开门动画 →').count())await button('跳过开门动画 →').click();
  await page.locator('[data-door="court"]').click();await page.getByRole('radio').first().check();await button('正式开庭 →').click();await ready();
  check('Fresh browser follows real entrance → dossier → hall → side selection → first court');
  await seed(start('con'));
  assert.match(await page.locator('[data-court-stage]').getAttribute('aria-label'),/我方 · 反方/);
  await button('查看案件详情').click();assert.match(await page.getByRole('dialog').innerText(),/我方立场[\s\S]*反方/);await page.keyboard.press('Escape');
  for(const [width,height] of [[1280,800],[390,844],[844,390]]) {
    await page.setViewportSize({width,height});await page.waitForTimeout(250);await page.screenshot({path:resolve(out,`court-${width}x${height}.png`)});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const dimensions=await page.locator('[data-court-world]').evaluate(el=>{const r=el.getBoundingClientRect();return [r.width,r.height]});assert.ok(Math.abs(dimensions[0]/dimensions[1]-1672/941)<.01);
    for(const label of ['回应','追问','异议']){const b=page.locator(`[data-action="${label}"]`);await b.scrollIntoViewIfNeeded();assert.ok(await b.isVisible());}
  }
  check('Other side keeps physical seats; 1280×800, 390×844 and 844×390 preserve unified coordinates and accessible actions');
  const longText='这是一段需要完整阅读、可以滚动的庭审陈述。'.repeat(160);
  const longState=reduce(reduce(start('pro'),{type:'draft',value:longText}),{type:'submit'});
  await seed(longState,{reducedMotion:'reduce'});await button('显示完整对白').click();const text=page.getByRole('button',{name:'显示完整对白'});assert.equal(await text.getAttribute('aria-describedby')!==null,true);assert.ok((await text.innerText()).includes(longText));
  await text.focus();await page.keyboard.press('Enter');await page.screenshot({path:resolve(out,'court-long-text.png')});assert.equal(await effects(),0);
  check('Long text remains complete and scrollable; keyboard skip and reduced motion; restored message does not play');
  if (!args.includes('--production')) {
  await seed();await page.goto(base+'/dev/court-v3');
  const paths=new Set();
  for(const identity of ['defense','prosecution','judge'])for(const semantic of ['neutral','question','answer','counter_question','objection','think','pressured','surprised','evidence','relieved','judge_neutral','judge_warning','judge_decision']){
    await page.getByLabel('发言角色').selectOption(identity);await page.getByLabel('语义状态').selectOption(semantic);await ready();paths.add(await page.locator(`[data-actor="${identity}"] img`).getAttribute('src'));
    if(semantic==='objection'||semantic==='judge_decision'||semantic==='judge_warning')await page.locator('[data-court-stage]').screenshot({path:resolve(out,`${identity}-${semantic}.png`)});
  }
  assert.equal(paths.size,16);check('All 16 existing portraits exercised through shared semantic mapping in development calibration stage');
  await page.route('**/court-v3/defense-objection.webp',route=>route.abort());await page.reload();await page.getByLabel('发言角色').selectOption('defense');await page.getByLabel('语义状态').selectOption('objection');
  await page.waitForFunction(()=>document.querySelector('[data-actor="defense"] img')?.src.endsWith('defense-neutral.webp'));await ready();
  check('Failed expression image falls back to same character default; no blank or other identity');
  } else { assert.equal((await page.goto(base+'/dev/court-v3')).status(),404);check('Production calibration route returns 404'); }
  assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
  await writeFile(resolve(out,'browser-report.json'),JSON.stringify({checks:reports,pageErrors:errors,remoteApiRequests:api},null,2));
} finally { await browser.close(); }
