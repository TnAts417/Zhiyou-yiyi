import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {dossierCase}=await import('../../features/ui-skeleton/live-case.ts');
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const out=resolve('outputs/court-ui-v31'),base=opt('--url','http://localhost:3224');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],measurements=[];
const pass=n=>{checks.push(n);console.log('PASS '+n)};
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function shot(p,n){await p.screenshot({path:resolve(out,n+'.png'),fullPage:true,animations:'disabled'})}
async function fixture(width=1440,height=900,side='正方',long=false){
  const c=await browser.newContext({viewport:{width,height}});
  const game=begin(side,'',dossierCase);
  if(long){const t='隔离测试长目标：必须比较具体条件、适用范围与证据的边界。'.repeat(30);game.claims[0].text=t;game.lines[0].text=t;}
  game.cards=['a','b'].map(id=>({id:'test-'+id,title:'隔离测试证物 '+id,summary:'仅供回归测试的演示材料。',type:'案例',source:'demo',relevance:'测试附件',limitation:'不能替代真实来源。'}));
  await c.addInitScript(s=>{if(!sessionStorage.getItem('v31-seeded')){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.setItem('v31-seeded','1')}},{game,draft:emptyMove,view:{screen:'court',hasSession:true,side:side==='正方'?'pro':'con',courtSpeaker:'opponent'},atEntrance:false});
  const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);await p.locator('[data-court-stage]').waitFor();await p.evaluate(()=>document.fonts.ready);
  return {c,p};
}
try{
  for(const [w,h] of [[1920,1080],[1600,900],[1440,900],[1280,800],[2048,1018],[390,844],[844,390]]){
    const {c,p}=await fixture(w,h,w===1280?'反方':'正方',w===390);
    const expected=w===1280?'defense':'prosecution';
    assert.equal(await p.locator('[data-actor][data-active=true]').getAttribute('data-actor'),expected);
    assert.equal(await p.locator('[data-camera-world]').evaluate(e=>getComputedStyle(e).transform),'none');
    await shot(p,'court-'+w+'x'+h);
    for(const action of ['回应','追问','异议']){
      await p.locator('[data-action="'+action+'"]').click();
      await p.locator('#ui-draft').fill('中文多行陈述。\n条件与适用范围。');
      await p.getByText('调查提示',{exact:true}).click();
      if(w===390){await p.locator('#ui-draft').fill('长篇中文陈述，保留条件和适用范围。\n'.repeat(180));assert.ok(await p.locator('#ui-draft').evaluate(e=>e.scrollHeight>e.clientHeight));}
      const dialog=p.getByRole('dialog');
      const m=await dialog.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e.querySelector('[data-action-panel-frame]')??e);return {x:r.x,y:r.y,w:r.width,h:r.height,bg:s.borderImageSource,scroll:e.scrollWidth,client:e.clientWidth}});
      measurements.push({viewportWidth:w,viewportHeight:h,action,...m});
      assert.ok(m.bg.includes('court-action-panel.png'));
      assert.ok(m.x>=-1&&m.y>=-1&&m.x+m.w<=w+1&&m.y+m.h<=h+1,JSON.stringify(m));
      assert.ok(m.scroll<=m.client+1,JSON.stringify(m));
      await p.getByRole('button',{name:'提交'+action,exact:true}).scrollIntoViewIfNeeded();
      if(action==='追问'||w===1440)await shot(p,'panel-'+action+'-'+w+'x'+h);
      await p.getByRole('button',{name:'关闭'+action+'陈述',exact:true}).click();
    }
    pass('角色固定机位、三行动共用原图、展开/中文多行与操作可达 '+w+'x'+h);
    await c.close();
  }
  const {c,p}=await fixture();
  const before=await save(p);let calls=0;
  p.on('request',r=>{if(r.url().endsWith('/api/debate'))calls++});
  await p.locator('[data-archive-action]').last().click();
  await p.getByRole('heading',{name:'证物管理室'}).waitFor();
  assert.equal((await save(p)).view.composing,false);
  assert.equal(await p.getByRole('button',{name:/选作本次/}).count(),0);
  await shot(p,'evidence-browse');await p.getByRole('button',{name:'← 返回来处',exact:true}).click();
  assert.equal(calls,0);assert.equal((await save(p)).game.lines.length,before.game.lines.length);
  pass('主证物入口只浏览，不创建行动、不提交');
  await p.locator('[data-action="异议"]').click();await p.locator('#ui-draft').fill('条件并不足以推出必然结论。');
  await p.getByRole('button',{name:'附加证物（0/1）',exact:true}).click();
  await p.getByRole('button',{name:/选作本次异议附件/}).click();
  assert.deepEqual((await save(p)).draft.cardIds,[]);
  await p.getByRole('button',{name:'取消选证，返回草稿',exact:true}).click();
  assert.deepEqual((await save(p)).draft.cardIds,[]);
  assert.equal(await p.locator('#ui-draft').inputValue(),'条件并不足以推出必然结论。');
  await p.getByRole('button',{name:'附加证物（0/1）',exact:true}).click();
  await p.getByRole('button',{name:/选作本次异议附件/}).click();
  await shot(p,'evidence-select-candidate');
  await p.getByRole('button',{name:'确认选证，返回草稿',exact:true}).click();
  assert.deepEqual((await save(p)).draft.cardIds,['test-a']);
  await shot(p,'panel-attached');
  pass('候选不修改附件、取消回滚、确认附证、草稿与原行动恢复');
  let release;const gate=new Promise(r=>release=r);let payload;
  await p.route('**/api/debate',async route=>{payload=route.request().postDataJSON();await gate;try{await route.fulfill({json:{reason:'隔离测试旧响应',dialogue:'不应写入笔录',mode:'测试',support:'无需裁定',sustained:false,basisCardIds:[],events:[],proposal:null,change:null,playerClaim:null,opponentClaim:null,question:null}})}catch{}});
  await p.getByRole('button',{name:/^提交异议/}).click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).draft.id);
  const actionId=(await save(p)).draft.id;
  await p.getByRole('dialog').waitFor({state:'detached'});await p.getByRole('button',{name:'返回陈述',exact:true}).click();
  await p.getByRole('button',{name:'关闭异议陈述',exact:true}).click();release();await p.waitForTimeout(400);
  assert.equal((await save(p)).game.lines.length,before.game.lines.length);
  assert.equal(payload.actionId,actionId);
  await p.unroute('**/api/debate');
  await p.locator('[data-action="异议"]').click();
  assert.equal((await save(p)).draft.id,actionId);
  await p.getByRole('button',{name:/^提交异议/}).click();
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length===n+3,before.game.lines.length);
  await p.locator('[data-presented-evidence]').waitFor();
  await shot(p,'submitted-evidence');
  await p.waitForFunction(()=>!document.querySelector('[data-court-fx]'),null,{timeout:20000});
  assert.equal((await save(p)).game.lines.at(-3).actionId,actionId);
  assert.ok((await save(p)).game.lines.at(-3).mode);
  await p.reload();await p.locator('[data-court-stage]').waitFor();
  assert.equal(await p.locator('[data-court-fx]').count(),0);
  pass('关闭取消旧响应、稳定行动 ID 重试、正式 API 附证、模式持久化、恢复不重播');
  await c.close();
  const lab=await browser.newContext({viewport:{width:1440,height:900}}),lp=await lab.newPage();
  let api=0;lp.on('request',r=>{if(r.url().includes('/api/'))api++});
  await lp.goto(base+'/dev/court-fx');await lp.getByText('仅供演出测试 · 不调用 AI、不写入庭审').waitFor();
  await lp.evaluate(()=>document.fonts.ready);
  const raw=await lp.evaluate(()=>localStorage.getItem('zhiyou-court-v2'));
  await lp.getByLabel('逐帧核对（手动跳过）',{exact:true}).check();
  for(const label of ['测试异议','测试异议','测试追问','测试举证','测试逆转'])await lp.getByRole('button',{name:label,exact:true}).click();
  for(const [label,kind] of [['测试异议','objection'],['测试追问','question'],['测试举证','evidence'],['测试逆转','reversal']]){
    await lp.locator('[data-court-fx="'+kind+'"]').waitFor();await shot(lp,'fx-'+kind);
    if(await lp.getByRole('button',{name:'跳过演出',exact:true}).count())await lp.getByRole('button',{name:'跳过演出',exact:true}).click({force:true});
  }
  assert.equal(await lp.locator('[data-court-fx]').count(),0);
  await lp.getByLabel('逐帧核对（手动跳过）',{exact:true}).uncheck();
  await lp.getByText('演出设置',{exact:true}).click();
  await lp.getByLabel('减少动态效果',{exact:true}).check();
  await lp.getByRole('button',{name:/测试发起方/}).click();
  await lp.getByRole('button',{name:'测试异议',exact:true}).click();
  await lp.waitForTimeout(400);assert.equal(await lp.locator('[data-court-fx]').count(),0);
  assert.equal(api,0);assert.equal(await lp.evaluate(()=>localStorage.getItem('zhiyou-court-v2')),raw);
  pass('开发路由四类演出排队、重复点击去重、双方、跳过、减弱动态且无业务请求/存档污染');await lab.close();
  assert.deepEqual(errors,[]);
}catch(e){await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,measurements,failure:String(e)},null,2));throw e}
finally{await browser.close()}
await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,measurements},null,2));
