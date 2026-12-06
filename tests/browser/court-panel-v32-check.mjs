import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const out=resolve('outputs/court-panel-v32'),base=opt('--url','http://localhost:3224');await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],measurements=[],timelines=[];
const pass=n=>{checks.push(n);console.log('PASS '+n)},save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function fixture(width=1440,height=900,side='正方',options={}){
 const c=await b.newContext({viewport:{width,height},...options});
 const g=begin(side,'');g.cards=[{id:'v32-demo',title:'隔离回归证物',summary:'仅供自动化回归：应比较实际条件。',source:'demo',type:'案例',relevance:'条件比较',limitation:'测试材料，不替代真实来源。'}];
 await c.addInitScript(s=>{if(!sessionStorage.panelV32){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.panelV32='1'}},{game:g,draft:emptyMove,view:{screen:'court',hasSession:true,side:side==='正方'?'pro':'con',courtSpeaker:'opponent'},atEntrance:false});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(45000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('[data-court-stage]').waitFor();await p.evaluate(()=>document.fonts.ready);return{c,p};
}
async function shot(p,name){await p.screenshot({path:resolve(out,name+'.png'),fullPage:true,animations:'disabled'})}
function reply(body){return{actionId:body.actionId,baseVersion:body.baseVersion,mode:'隔离测试回执',reason:'测试裁定',dialogue:'测试回应：应比较实际条件。',emotion:'neutral',support:'无需裁定',sustained:false,basisCardIds:[],events:[],proposal:null,question:null,playerClaim:null,opponentClaim:null,change:null}}
try{
 for(const [w,h] of [[1440,900],[1920,1080],[1600,900],[2048,1264],[1280,800],[390,844],[844,390]]){
  const {c,p}=await fixture(w,h,w===1280?'反方':'正方');
  for(const action of w===1440?['回应','追问','异议']:['追问']){
   await p.locator('[data-action="'+action+'"]').click();
   assert.equal(await p.locator('[data-action-panel]').count(),1,'V3.2 editor must use framed header / body / footer');
   const m=await p.locator('[data-action-panel]').evaluate(d=>{
    const r=e=>{const x=e.getBoundingClientRect();return{x:x.x,y:x.y,width:x.width,height:x.height,bottom:x.bottom,right:x.right}};
    const body=d.querySelector('[data-action-panel-body]'),paper=d.querySelector('[data-action-panel-paper]');
    return{dialog:r(d),title:r(d.querySelector('h2')),paper:r(paper),body:r(body),submit:r(d.querySelector('[type=submit]')),client:body.clientHeight,scroll:body.scrollHeight,scrollColor:getComputedStyle(body).scrollbarColor};
   });
   measurements.push({w,h,action,...m});assert.ok(m.title.bottom<=m.paper.y+1);assert.ok(m.submit.y>=m.paper.bottom-1);
   assert.ok(m.dialog.x>=-1&&m.dialog.y>=-1&&m.dialog.right<=w+1&&m.dialog.bottom<=h+1,JSON.stringify(m));
   if(w>=1280)assert.ok(m.scroll<=m.client+1,JSON.stringify(m));
   assert.notEqual(m.scrollColor,'auto');await p.locator('#ui-draft').fill('中文多行陈述。\n我会比较具体条件。');
   const contrast=await p.locator('[data-action-panel] [type=submit]').evaluate(e=>{const s=getComputedStyle(e),rgb=c=>(c.match(/[\d.]+/g)??[]).map(Number),lum=c=>rgb(c).slice(0,3).map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0),a=lum(s.color),b=lum(s.backgroundColor);return{ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),background:s.backgroundColor,opacity:s.opacity}});
   assert.ok(!contrast.background.includes(', 0)')&&contrast.ratio>=4.5,JSON.stringify(contrast));
   await shot(p,'panel-'+action+'-'+w+'x'+h);
   await p.getByText('调查提示',{exact:true}).click();await p.getByRole('button',{name:'提交'+action,exact:true}).scrollIntoViewIfNeeded();
   await shot(p,'panel-expanded-'+action+'-'+w+'x'+h);
   await p.getByRole('button',{name:'返回庭审',exact:true}).click();assert.equal((await save(p)).draft.text,'中文多行陈述。\n我会比较具体条件。');
  }pass('装帧分区、默认无溢出、展开滚动和返回保留草稿 '+w+'x'+h);await c.close();
 }
 for(const [side,delay,reduce] of [['正方',10,false],['反方',1700,false],['正方',10,true]]){
  const {c,p}=await fixture(1440,900,side,{reducedMotion:reduce?'reduce':'no-preference'});let calls=0;
  await p.route('**/api/debate',async r=>{calls++;const body=r.request().postDataJSON();await new Promise(s=>setTimeout(s,delay));await r.fulfill({json:reply(body)})});
  await p.locator('[data-action="异议"]').click();await p.locator('#ui-draft').fill('应当核对条件，不能推出必然结论。');
  const before=(await save(p)).game.lines.length;
  await p.evaluate(()=>{window.panelTimeline=[];let last='';new MutationObserver(()=>{const f=document.querySelector('[data-court-fx]'),s={dialog:!!document.querySelector('dialog[open]'),fx:f?.getAttribute('data-court-fx'),inside:!!f?.closest('dialog')},v=JSON.stringify(s);if(v!==last){window.panelTimeline.push({ms:performance.now(),...s});last=v}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','data-exiting']})});
  await p.locator('form').evaluate(f=>{f.requestSubmit();f.requestSubmit()});
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length===n+3,before);
  await p.waitForFunction(()=>!document.querySelector('[data-court-fx]'));
  const timeline=await p.evaluate(()=>window.panelTimeline);timelines.push({side,delay,reduce,timeline});
  assert.equal(calls,1);assert.equal(timeline.some(x=>x.inside),false);assert.equal(timeline.some(x=>x.fx&&x.dialog),false);
  assert.ok(timeline.some(x=>x.fx==='objection'));pass('退出后才播放，快慢回执/减少动态与重复提交 '+side+' '+delay+'ms '+reduce);await c.close();
 }
 // Failure retains the snapshot and stable ID; retry is the same business action.
 {
  const {c,p}=await fixture();const ids=[];let fail=true;
  await p.route('**/api/debate',async r=>{const body=r.request().postDataJSON();ids.push(body.actionId);if(fail){fail=false;return r.fulfill({status:503,json:{error:'隔离测试失败，请重试'}})}await r.fulfill({json:reply(body)})});
  await p.locator('[data-action="追问"]').click();await p.locator('#ui-draft').fill('测试失败保留全文与附件。');
  await p.getByRole('button',{name:'附加证物（0/1）',exact:true}).click();await p.getByRole('button',{name:/选作本次追问附件/}).click();await p.getByRole('button',{name:'确认选证，返回草稿',exact:true}).click();
  const before=(await save(p)).game.lines.length;await p.getByRole('button',{name:'提交追问（附证）',exact:true}).click();await p.getByRole('alert').filter({hasText:'隔离测试失败'}).waitFor();
  assert.equal(await p.locator('#ui-draft').inputValue(),'测试失败保留全文与附件。');assert.deepEqual((await save(p)).draft.cardIds,['v32-demo']);assert.equal((await save(p)).game.lines.length,before);
  await shot(p,'failure-restored');await p.getByRole('button',{name:'提交追问（附证）',exact:true}).click();await p.waitForFunction(n=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.lines.length===n+3,before);
  await p.waitForFunction(()=>!document.querySelector('[data-court-fx]'));assert.equal(ids[0],ids[1]);
  assert.equal(await p.locator('[data-presented-evidence]').count(),1);await shot(p,'evidence-still-readable');await p.getByRole('button',{name:'关闭证物展示',exact:true}).click();assert.equal(await p.locator('[data-presented-evidence]').count(),0);
  pass('失败恢复同一草稿/目标/附件、稳定ID重试与证物持续阅读');await c.close();
 }
 {
  const {c,p}=await fixture();let release;const gate=new Promise(r=>release=r);
  await p.route('**/api/debate',async r=>{const body=r.request().postDataJSON();await gate;try{await r.fulfill({json:reply(body)})}catch{}});
  await p.locator('[data-action="回应"]').click();await p.locator('#ui-draft').fill('暂停时保留此草稿。');const before=(await save(p)).game.lines.length;
  await p.getByRole('button',{name:'提交回应',exact:true}).click();await p.getByRole('dialog').waitFor({state:'detached'});
  await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();release();await p.waitForTimeout(350);assert.equal((await save(p)).game.lines.length,before);
  await p.locator('[data-door="court"]').click();await p.locator('[data-action="回应"]').click();assert.equal(await p.locator('#ui-draft').inputValue(),'暂停时保留此草稿。');
  assert.equal(await p.getByRole('button',{name:'更多返回选项',exact:true}).count(),0);await p.getByRole('button',{name:'保存并返回大厅',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();
  pass('生成中暂停拒绝旧回执、恢复草稿与次级保存入口');await c.close();
 }
 {
  const {c,p}=await fixture();await p.route('**/api/debate',r=>r.fulfill({json:reply(r.request().postDataJSON())}));
  await p.locator('[data-action="回应"]').click();await p.locator('#ui-draft').fill('快回执仍然可以在退出完成前取消。');
  const before=(await save(p)).game.lines.length;await p.clock.install();await p.clock.pauseAt(await p.evaluate(()=>Date.now()+10));
  const receipt=p.waitForResponse(r=>r.url().endsWith('/api/debate'));
  await p.locator('form').evaluate(f=>{f.requestSubmit();document.querySelector('dialog').getAnimations().forEach(a=>a.pause())});
  await receipt;await p.locator('[data-exiting=true]').waitFor({state:'attached'});await p.keyboard.press('Escape');await p.clock.runFor(400);
  assert.equal((await save(p)).game.lines.length,before);assert.equal(await p.locator('[data-court-fx]').count(),0);assert.equal((await save(p)).draft.text,'快回执仍然可以在退出完成前取消。');
  pass('快回执已缓冲、退出完成前取消，不提交或触发旧回调');await c.close();
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,measurements,timelines},null,2));
}catch(e){await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,measurements,timelines,failure:String(e)},null,2));throw e}
finally{await b.close()}
