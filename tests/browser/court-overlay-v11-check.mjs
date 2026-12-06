import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const before=process.argv.includes('--before');
const urlArg=process.argv.indexOf('--url'),base=urlArg>=0?process.argv[urlArg+1]:'http://localhost:3224';
const outArg=process.argv.indexOf('--out');
const out=resolve(outArg>=0?process.argv[outArg+1]:'outputs/court-overlay-v11',before?'before':'after');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[];let failure;
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function shot(p,n){
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('dialog div')].map(e=>{
  const style=getComputedStyle(e),url=(style.backgroundImage!=='none'?style.backgroundImage:style.borderImageSource).match(/url\("?(.+?)"?\)/)?.[1];
  if(!url)return;return new Promise((resolve,reject)=>{const im=new Image();im.onload=resolve;im.onerror=()=>reject(Error('Art failed '+url));im.src=url});
 }))});
 await p.waitForTimeout(240);
 return p.screenshot({path:resolve(out,n+'.png'),fullPage:true,animations:'disabled'});
}
const pass=n=>{checks.push(n);console.log('PASS '+n)};
async function fixture(w=1440,h=900,kind='single',side='正方'){
 const c=await browser.newContext({viewport:{width:w,height:h}}),game=begin(side,'保留最初的判断，比较目标与实际条件。');
 if(kind==='empty')game.lines=[];
 if(kind==='long'){
  // Isolated rendering fixtures, never shipped as player records. Preserve insertion order.
  game.lines=Array.from({length:18},(_,i)=>({round:Math.floor(i/3)+1,speaker:['user','judge','opponent'][i%3],topic:game.topic,text:`[隔离测试记录 ${i+1}] `+'长篇中文记录：需要核对论据的来源、具体条件与适用范围。\n'.repeat(12)}));
  game.lines[0].cardIds=['overlay-test'];game.lines[0].target=game.claims[0].id;
  game.cards=[{id:'overlay-test',title:'隔离测试证物',summary:'仅用于界面关联验收',source:'demo',type:'案例',relevance:'条件比较'}];
 }
 await c.addInitScript(s=>{if(!sessionStorage.overlaySeed){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.overlaySeed='1'}},{game,draft:emptyMove,view:{screen:'court',hasSession:true,side:'pro',courtSpeaker:'opponent'},atEntrance:false});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);await p.locator('[data-court-stage]').waitFor();await p.evaluate(()=>document.fonts.ready);return{c,p};
}
const button=(p,n)=>p.getByRole('button',{name:n,exact:true});
const closed=p=>p.getByRole('dialog').waitFor({state:'detached'});
async function bounds(p,w,h){
 await p.locator('[data-court-overlay]').evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
 const result=await p.locator('[data-court-overlay]').evaluate(d=>{
  const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const body=d.querySelector('[data-overlay-body]');
  return {dialog:rect(d),header:rect(d.querySelector('header')),body:rect(body),scroll:body.scrollHeight,client:body.clientHeight,horizontal:body.scrollWidth-body.clientWidth,
    controls:[...d.querySelectorAll('header button,footer button')].map(rect),font:getComputedStyle(d).fontFamily};
 });
 for(const box of [result.dialog,result.header,...result.controls])assert.ok(box.x>=-1&&box.y>=-1&&box.right<=w+1&&box.bottom<=h+1,JSON.stringify({w,h,box}));
 assert.ok(result.body.h>25&&result.horizontal<2,JSON.stringify(result));assert.match(result.font,/Archive Serif SC/);
 return result;
}
try{
 const {c,p}=await fixture();
 await button(p,'庭审笔录').click();await shot(p,'record-1440x900');await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'detached'});
 await button(p,'申请结案').click();await shot(p,'closing-1440x900');await button(p,'继续庭审').click();await p.getByRole('dialog').waitFor({state:'detached'});
 await button(p,'菜单').click();await shot(p,'menu-1440x900');await c.close();
 pass('三个界面实际运行截图 '+(before?'修改前':'修改后'));
 if(!before){
  if(!process.argv.includes('--flows-only'))for(const [w,h] of [[1920,1080],[1600,900],[1280,800],[390,844],[844,390],[320,640]]){
   const {c,p}=await fixture(w,h,'long');
   for(const [name,kind] of [['庭审笔录','record'],['申请结案','closing'],['菜单','menu']]){
    const trigger=button(p,name);await trigger.click();await p.locator(`[data-court-overlay=${kind}]`).waitFor();
    const geometry=await bounds(p,w,h);
    if(kind==='record'){
     assert.ok(geometry.scroll>geometry.client);assert.equal(await p.locator('[data-record-line]').count(),18);
     assert.deepEqual(await p.locator('[data-record-line]').evaluateAll(es=>es.map(e=>Number(e.dataset.recordLine))),Array.from({length:18},(_,i)=>i));
     assert.ok((await p.locator('[data-record-line="0"]').innerText()).includes('隔离测试证物'));
     const headerY=geometry.header.y;await p.locator('[data-overlay-body]').evaluate(e=>e.scrollTop=e.scrollHeight);
     assert.equal((await bounds(p,w,h)).header.y,headerY);await shot(p,`record-long-bottom-${w}x${h}`);
     await p.locator('[data-overlay-body]').evaluate(e=>e.scrollTop=0);
    }
    if(kind==='closing'){
     assert.equal(await p.locator('#final-view').getAttribute('required'),null);
     await p.locator('#final-view').fill('长篇最后想法：仍然保留自己的判断。\n'.repeat(160));
     assert.ok(await p.locator('#final-view').evaluate(e=>e.scrollHeight>e.clientHeight));
    }
    for(const key of ['Tab','Shift+Tab'])for(let i=0;i<12;i++){await p.keyboard.press(key);assert.ok(await p.locator('[data-court-overlay]').evaluate(d=>d.contains(document.activeElement)));}
    await p.mouse.click(2,2);assert.equal(await p.locator('[data-court-overlay]').getAttribute('data-court-overlay'),kind);
    if(kind==='record')await p.locator('[data-overlay-body]').evaluate(e=>e.scrollTop=e.clientHeight*.85);
    await shot(p,`${kind}-long-${w}x${h}`);
    if(w===1280)await button(p,'关闭'+(kind==='menu'?'游戏菜单':name)).click();else await p.keyboard.press('Escape');await closed(p);
    assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
   }
   pass(`长文本、标题固定、字体、焦点循环、Esc/还原焦点和布局 ${w}x${h}`);await c.close();
  }
  {
   const {c,p}=await fixture(1440,900,'long','反方');await button(p,'庭审笔录').click();
   assert.equal(await p.locator('[data-record-line="0"] strong').innerText(),'刘看山检察官');
   assert.equal(await p.locator('[data-record-line="0"] article').getAttribute('data-side'),'反方');
   assert.equal(await p.locator('[data-record-line="1"] strong').innerText(),'刘看山法官');
   assert.equal(await p.locator('[data-record-line="2"] strong').innerText(),'刘看山律师');
   await shot(p,'record-player-con');pass('反方玩家、正方对席与中立法官沿用庭审名称及身份配色');await c.close();
  }
  for(const kind of ['empty','single']){
   const {c,p}=await fixture(1440,900,kind);await button(p,'庭审笔录').click();
   const saved=await save(p);assert.equal(await p.locator('[data-record-line]').count(),saved.game.lines.length);
   if(kind==='empty')assert.ok((await p.getByRole('dialog').innerText()).includes('尚无庭审发言'));
   else{await button(p,'管理此观点').click();await p.locator('#claim-text').fill('修正观点的真实表单验收。');assert.equal(await p.locator('#claim-text').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(246, 237, 218, 0.333)');await shot(p,'record-claim-edit');await button(p,'取消').click();assert.deepEqual((await save(p)).game.claims,saved.game.claims);await button(p,'管理此观点').click();await p.locator('#claim-text').fill('修正观点的真实表单验收。');await button(p,'保存观点记录').click();assert.ok((await save(p)).game.claims.some(c=>c.text==='修正观点的真实表单验收。'));}
   await shot(p,`record-${kind}`);await p.keyboard.press('Escape');await closed(p);
   await button(p,'申请结案').click();await p.locator('#final-view').fill('取消后保留的最后想法。');if(kind==='single')await shot(p,'closing-filled');await button(p,'继续庭审').click();await closed(p);
   assert.equal((await save(p)).game.phase,'court');assert.equal((await save(p)).final,'取消后保留的最后想法。');
   await button(p,'申请结案').click();assert.equal(await p.locator('#final-view').inputValue(),'取消后保留的最后想法。');await p.keyboard.press('Escape');await closed(p);
   pass(kind+' 笔录、观点管理、结案取消及选填草稿保留');await c.close();
  }
  {
   const {c,p}=await fixture();
   await p.locator('[data-action="追问"]').click();await p.locator('#ui-draft').fill('菜单返回大门后保留的庭审草稿。');await button(p,'返回庭审').click();await closed(p);
   const original=await save(p);await button(p,'菜单').click();await button(p,'继续探索').click();await closed(p);assert.equal((await save(p)).draft.text,original.draft.text);
   await button(p,'菜单').click();await p.evaluate(()=>{window.overlayOriginalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='zhiyou-court-v2')throw new DOMException('test quota','QuotaExceededError');return window.overlayOriginalSet.call(this,k,v)}});
   await button(p,'保存并返回大门').click();await p.getByRole('dialog').getByText(/本机无法保存/).waitFor();assert.equal(await p.locator('[data-court-overlay=menu]').count(),1);assert.equal((await save(p)).atEntrance,false);await shot(p,'menu-save-failed');
   await p.evaluate(()=>Storage.prototype.setItem=window.overlayOriginalSet);await button(p,'保存并返回大门').click();await closed(p);assert.equal((await save(p)).atEntrance,true);await shot(p,'saved-at-gate');
   await p.reload();await p.getByRole('button',{name:/^继续本案/}).waitFor();
   const restored=await save(p);assert.deepEqual({...restored.game,version:0},{...original.game,version:0});
   await p.getByRole('button',{name:/^提出我的议题/}).click();await p.getByRole('heading',{name:'开始新案？'}).waitFor();await shot(p,'new-case-overwrite-warning');await button(p,'保留本案').click();assert.deepEqual((await save(p)).game,restored.game);
   await p.getByRole('button',{name:/^继续本案/}).click();await p.locator('[data-court-stage]').waitFor();assert.equal((await save(p)).draft.text,original.draft.text);await shot(p,'restored-court');
   pass('继续探索、真实保存失败与重试、保存返回、刷新恢复、取消新案替换均保留原进度');await c.close();
  }
  for(const conceding of [false,true]){
   const {c,p}=await fixture();let requests=0;
   // Exercise an actual server verdict after a deliberate first network failure.
   await p.route('**/api/verdict',async route=>{requests++;if(requests===1)await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'隔离测试：归档暂不可用，请重试。'})});else await route.continue()});
   await button(p,'申请结案').click();if(conceding)await p.locator('#final-view').fill('认输不意味着删除已有记录。');
   await button(p,conceding?'认输并结案':'归档并查看判决书').click();await p.getByRole('dialog').getByText('隔离测试：归档暂不可用，请重试。',{exact:true}).waitFor();
   const frozen=await save(p);assert.equal(frozen.game.phase,'closing');assert.equal(!!frozen.game.conceded,conceding);assert.equal(frozen.game.finalView,conceding?'认输不意味着删除已有记录。':'');
   assert.ok(await p.locator('#final-view').isDisabled());await p.keyboard.press('Escape');assert.equal(await p.locator('[data-court-overlay=closing]').count(),1);await shot(p,conceding?'concede-error':'archive-error');
   // Reload also preserves the frozen outcome and offers the same retry, without modifying case rules.
   await p.reload();await button(p,conceding?'重新生成认输判决书':'重新生成判决书').waitFor();await button(p,conceding?'重新生成认输判决书':'重新生成判决书').click();
   await p.getByRole('heading',{name:'认知判决书',exact:true}).waitFor();const archived=await save(p);assert.equal(archived.game.phase,'verdict');assert.equal(!!archived.game.conceded,conceding);assert.deepEqual(archived.game.lines,frozen.game.lines);assert.equal(requests,2);await shot(p,conceding?'conceded-verdict':'archived-verdict');
   pass((conceding?'认输':'空想法正常归档')+'：真实确认、错误、冻结、刷新及正式 API 重试成功');await c.close();
  }
  {
   const {c,p}=await fixture();await p.emulateMedia({reducedMotion:'reduce'});await button(p,'菜单').click();assert.equal(await p.locator('[data-court-overlay]').evaluate(e=>getComputedStyle(e).animationName),'none');await p.keyboard.press('Escape');await closed(p);pass('减少动态效果偏好与即时关闭');await c.close();
  }
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=String(e);throw e}
finally{await writeFile(resolve(out,process.argv.includes('--flows-only')?'flows-report.json':'report.json'),JSON.stringify({checks,errors,failure},null,2));await browser.close()}
