import assert from 'node:assert/strict';
import {createRequire,registerHooks} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const out='outputs/case-document-v10/'+(process.argv.includes('--before')?'before':'after');await mkdir(out,{recursive:true});
const checks=[],errors=[],measurements=[];let failure;
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
const stable=g=>({...g,version:0});
async function shot(p,name){await p.evaluate(async()=>{await document.fonts.ready;const im=new Image();im.src='/assets/ui/case-document.webp';await im.decode()});await p.locator('dialog').evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));await p.screenshot({path:out+'/'+name+'.png',fullPage:true});}
async function fit(p,w,h){const m=await p.getByRole('dialog').evaluate(d=>{const r=e=>{const x=e.getBoundingClientRect();return{x:x.x,y:x.y,right:x.right,bottom:x.bottom,w:x.width,h:x.height}};return {dialog:r(d),header:r(d.querySelector('header')),body:r(d.querySelector('[data-overlay-body]')),buttons:[...d.querySelectorAll('button')].filter(e=>e.getClientRects().length>0).map(r)}});for(const r of [m.dialog,m.header,...m.buttons])assert.ok(r.x>=0&&r.y>=0&&r.right<=w+1&&r.bottom<=h+1,JSON.stringify(m));assert.ok(m.body.h>40,JSON.stringify(m));}
try{
 for(const [w,h] of (process.argv.includes('--long-only')?[]:[[1440,900],[1920,1080],[1280,800],[390,844],[320,640],[844,390]])){
  const c=await browser.newContext({viewport:{width:w,height:h}}),game=begin('正方','原始存档的想法。');
  await c.addInitScript(s=>{if(!sessionStorage.document21){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.document21='1'}},{game,draft:{...emptyMove,text:'需要保留的草稿'},view:{screen:'court',hasSession:true,side:'pro'},atEntrance:true});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://localhost:3224');await p.getByRole('button',{name:/选择已有案件/}).click();await p.getByRole('dialog').waitFor();
  await fit(p,w,h);
  const reading=await p.getByRole('region').evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label'),height:e.clientHeight,scroll:e.scrollHeight,width:e.clientWidth,scrollWidth:e.scrollWidth,overflow:getComputedStyle(e).overflowY})));
  measurements.push({w,h,reading});
  if(!process.argv.includes('--before')&&w>=1280)for(const m of reading)assert.ok(m.scroll<=m.height+1&&m.scrollWidth<=m.width+1,JSON.stringify({w,h,m}));
  if(!process.argv.includes('--before'))assert.equal(await p.locator('[data-book-page=left] h2').evaluate(e=>getComputedStyle(e).overflowY),'visible');
  await shot(p,`default-${w}x${h}`);
  if(w<=700){await p.getByRole('button',{name:'双方陈词',exact:true}).click();await shot(p,`positions-${w}x${h}`);assert.ok(await p.getByRole('heading',{name:'双方陈词',exact:true}).isVisible());}
  const before=await saved(p);await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'detached'});assert.deepEqual(stable((await saved(p)).game),stable(before.game));assert.equal((await saved(p)).draft.text,before.draft.text);
  await p.getByRole('button',{name:/选择已有案件/}).click();if(w<=700)await p.getByRole('button',{name:'双方陈词',exact:true}).click();await p.getByRole('button',{name:'进入本案',exact:true}).click();await p.getByRole('alert').filter({hasText:'确认替换'}).waitFor();assert.deepEqual(stable((await saved(p)).game),stable(before.game));
  await p.getByRole('button',{name:'保留原存档',exact:true}).click();assert.deepEqual(stable((await saved(p)).game),stable(before.game));
  if(w===1440){await p.getByRole('button',{name:'进入本案',exact:true}).click();await shot(p,'overwrite-confirmation');await p.getByRole('button',{name:'确认替换并进入本案',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();assert.equal((await saved(p)).game,null);await p.getByRole('button',{name:'查看案件详情',exact:true}).click();await p.getByRole('dialog').waitFor();await fit(p,w,h);await shot(p,'hall-case-details');}
  checks.push(`material, layout, closing and overwrite safety ${w}x${h}`);console.log('PASS '+checks.at(-1));await c.close();
 }
 for(const [w,h] of [[1440,900],[390,844]]){
  const c=await browser.newContext({viewport:{width:w,height:h}}),game=begin('反方','保留自选案件的原始想法。');
  game.case={...game.case,id:'document-long-fixture',title:'[长案件测试] '+('关于实际条件与比较标准的案件'.repeat(3)),question:game.case.question.repeat(4),background:game.case.background.repeat(20),positions:game.case.positions.map(p=>({...p,summary:p.summary.repeat(20)}))};game.topic=game.case.question;
  await c.addInitScript(s=>{if(!sessionStorage.longDocument){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.longDocument='1'}},{game,draft:emptyMove,view:{screen:'hub',hasSession:true,side:'con'},atEntrance:false});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://localhost:3224');await p.getByRole('button',{name:'查看案件详情',exact:true}).click();await fit(p,w,h);await shot(p,`long-case-${w}x${h}`);await p.getByRole('region',{name:'案件信息',exact:true}).evaluate(e=>e.scrollTop=e.scrollHeight);await shot(p,`long-body-end-${w}x${h}`);
  assert.ok((await p.getByRole('dialog').innerText()).includes('[长案件测试]'));assert.ok(await p.getByRole('region',{name:'案件信息',exact:true}).evaluate(e=>e.scrollHeight>e.clientHeight));
  if(w<=700)await p.getByRole('button',{name:'双方陈词',exact:true}).click();await shot(p,`long-positions-${w}x${h}`);await p.getByRole('region',{name:'双方陈词',exact:true}).evaluate(e=>e.scrollTop=e.scrollHeight);await shot(p,`long-positions-end-${w}x${h}`);
  checks.push(`dynamic long case ${w}x${h}`);console.log('PASS '+checks.at(-1));await c.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=String(e);throw e}
finally{await writeFile(out+(process.argv.includes('--long-only')?'/long-report.json':'/report.json'),JSON.stringify({checks,errors,measurements,failure},null,2));await browser.close()}
