import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const out=resolve('outputs/court-overlay-v12');await mkdir(out,{recursive:true});
const urlArg=process.argv.indexOf('--url'),base=urlArg>=0?process.argv[urlArg+1]:'http://localhost:3224';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],metrics=[];let failure;
const pass=n=>{checks.push(n);console.log('PASS '+n)};
const button=(p,n)=>p.getByRole('button',{name:n,exact:true});
async function shot(p,name){
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('dialog div')].map(e=>{
  const st=getComputedStyle(e),url=(st.backgroundImage!=='none'?st.backgroundImage:st.borderImageSource).match(/url\("?(.+?)"?\)/)?.[1];
  if(!url)return;return new Promise((yes,no)=>{const im=new Image();im.onload=yes;im.onerror=no;im.src=url});
 }))});
 await p.locator('[data-court-overlay]').evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
 await p.screenshot({path:resolve(out,name+'.png'),fullPage:true,animations:'disabled'});
}
async function fixture(w,h){
 const c=await browser.newContext({viewport:{width:w,height:h}}),game=begin('正方','希望结合实际条件，保留原有判断。');
 // Deliberate rendering fixture, isolated from player saves and engine records.
 game.lines=Array.from({length:9},(_,i)=>({round:Math.floor(i/3)+1,speaker:['user','judge','opponent'][i%3],topic:game.topic,text:'[隔离排版测试] '+('比较两条路径时，需要核对实际指导、反馈频率和机会成本，并结合目标与具体条件判断；不能仅凭三年的时长推断最终结果。').repeat(3)}));
 await c.addInitScript(s=>{if(!sessionStorage.overlay12){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.overlay12='1'}},{game,draft:emptyMove,final:'',view:{screen:'court',hasSession:true,side:'pro',courtSpeaker:'opponent'},atEntrance:false});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.stack??e.message));await p.goto(base);await p.locator('[data-court-stage]').waitFor();return {c,p};
}
async function inspect(p,w,h,kind){
 await p.locator('[data-court-overlay]').evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
 const m=await p.locator('[data-court-overlay]').evaluate(d=>{
  const r=e=>{const q=e.getBoundingClientRect();return{x:q.x,y:q.y,w:q.width,h:q.height,right:q.right,bottom:q.bottom}};
  const safe=d.querySelector('[data-overlay-safe-area]'),body=d.querySelector('[data-overlay-body]');
  const para=d.querySelector('[data-record-line] article>p');
  return {dialog:r(d),safe:r(safe),header:r(d.querySelector('header')),body:r(body),footer:d.querySelector('footer')?r(d.querySelector('footer')):null,
   close:r(d.querySelector('header button')),controls:[...d.querySelectorAll('footer button')].map(r),
   menuButtons:[...d.querySelectorAll('[data-archive-action]')].map(r),
   note:d.querySelector('footer p')?r(d.querySelector('footer p')):null,
   para:para?{...r(para),max:getComputedStyle(para).maxWidth,color:getComputedStyle(para).color}:null,
   color:getComputedStyle(d).color,font:getComputedStyle(d).fontFamily,overflow:body.scrollWidth-body.clientWidth};
 });
 const inside=(r,b)=>r.x>=b.x-1&&r.y>=b.y-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1;
 assert.ok(inside(m.safe,m.dialog));assert.ok(m.safe.x-m.dialog.x>=26&&m.dialog.right-m.safe.right>=26);
 for(const r of [m.header,m.close,m.footer,...m.controls].filter(Boolean))assert.ok(inside(r,m.safe),JSON.stringify({w,h,kind,r,m}));
 assert.ok(m.body.h>30&&m.overflow<2,JSON.stringify({w,h,kind,m}));assert.match(m.font,/Archive Serif SC/);
 if(kind==='record'){assert.equal(m.para.max,'none');assert.ok(m.para.w>=m.body.w-30);assert.equal(m.color,'rgb(41, 35, 29)');}
 if(kind==='menu'){
  assert.ok(inside(m.note,m.safe));
  for(const r of m.menuButtons)assert.ok(inside(r,m.body),JSON.stringify({w,h,kind,r,m}));
  assert.ok(Math.abs(m.menuButtons[0].w-m.menuButtons[1].w)<1);
 }
 if(kind==='closing'){
  assert.equal(await p.locator('footer [data-archive-action]').count(),3);
  assert.equal(await p.getByRole('dialog').getByText('以认输状态归档本案。',{exact:true}).count(),0);
  assert.ok(Math.abs(m.controls[1].w-m.controls[2].w)<1);
  assert.ok(m.controls[0].w<=580&&m.controls[0].y<m.controls[1].y);
 }
 metrics.push({w,h,kind,...m});return m;
}
try{
 for(const [w,h] of [[1440,900],[1920,1080],[1280,800],[390,844],[320,640],[844,390]]){
  const {c,p}=await fixture(w,h);
  for(const [name,kind] of [['庭审笔录','record'],['申请结案','closing'],['菜单','menu']]){
   await button(p,name).click();await inspect(p,w,h,kind);await shot(p,`${kind}-${w}x${h}`);
   if(kind==='record'){
    await p.locator('[data-overlay-body]').evaluate(e=>e.scrollTop=e.scrollHeight);await shot(p,`record-bottom-${w}x${h}`);
   }
   if(kind==='closing'){
    await p.locator('#final-view').fill('长输入：保留已有想法，并核对具体条件。\n'.repeat(100));await inspect(p,w,h,kind);await shot(p,`closing-filled-${w}x${h}`);
   }
   await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'detached'});
   assert.equal(await button(p,name).evaluate(e=>e===document.activeElement),true);
  }
  pass(`安全区、阅读宽度、文字颜色、统一按钮、完整存档说明与键盘返回 ${w}x${h}`);await c.close();
 }
 for(const [w,h] of [[320,640],[844,390]]){
  const {c,p}=await fixture(w,h);await button(p,'菜单').click();
  await p.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('isolated test','QuotaExceededError')}});
  await button(p,'保存并返回大门').click();await p.getByRole('dialog').getByText(/本机无法保存/).waitFor();
  await shot(p,`menu-error-${w}x${h}`);
  const m=await p.locator('[data-court-overlay]').evaluate(d=>{
   const b=d.querySelector('[data-overlay-body]').getBoundingClientRect(),error=d.querySelector('[role=status]').getBoundingClientRect();
   return {bodyBottom:b.bottom,errorBottom:error.bottom,errorTop:error.top,bodyTop:b.top};
  });
  assert.ok(m.errorTop>=m.bodyTop&&m.errorBottom<=m.bodyBottom+1,JSON.stringify({w,h,...m}));
  pass(`存储失败状态在安全区内完整显示 ${w}x${h}`);await c.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=String(e);throw e}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,metrics,failure},null,2));await browser.close()}
