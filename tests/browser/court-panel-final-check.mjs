import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const before=process.argv.includes('--before'),out=resolve('outputs/court-panel-final',before?'before':'after');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],measurements=[];let failure;
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
const shot=(p,name)=>p.screenshot({path:resolve(out,name+'.png'),fullPage:true,animations:'disabled'});
const pass=n=>{checks.push(n);console.log('PASS '+n)};
async function fixture(width,height){
 const c=await browser.newContext({viewport:{width,height}}),game=begin('正方','');
 game.cards=[{id:'panel-final-test',title:'隔离回归证物',summary:'用于界面选证回归，比较实际条件。',source:'demo',type:'案例',relevance:'条件比较',limitation:'自动化测试材料，不替代真实来源。'}];
 await c.addInitScript(s=>{if(!sessionStorage.panelFinal){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.panelFinal='1'}},{game,draft:emptyMove,view:{screen:'court',hasSession:true,side:'pro',courtSpeaker:'opponent'},atEntrance:false});
 const p=await c.newPage();p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(45000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://localhost:3224',{waitUntil:'domcontentloaded'});await p.locator('[data-court-stage]').waitFor();await p.evaluate(()=>document.fonts.ready);return{p,c};
}
async function geometry(p){return p.locator('[data-action-panel]').evaluate(d=>{
 const r=e=>{const t=e.getBoundingClientRect();return{x:t.x,y:t.y,width:t.width,height:t.height,right:t.right,bottom:t.bottom}};
 const body=d.querySelector('[data-action-panel-body]'),guide=[...d.querySelectorAll('button,summary')].find(e=>e.textContent.trim()==='调查提示');
 return{dialog:r(d),title:r(d.querySelector('h2')),guide:r(guide),attach:r(d.querySelector('button:has([data-archive-icon=folder])')),input:r(d.querySelector('#ui-draft')),target:r(d.querySelector('blockquote')),footer:r(d.querySelector('footer')),submit:r(d.querySelector('[type=submit]')),body:r(body),client:body.clientHeight,scroll:body.scrollHeight,scrollTop:body.scrollTop,horizontal:{client:body.clientWidth,scroll:body.scrollWidth},toolbar:d.querySelector('[data-action-toolbar]')?r(d.querySelector('[data-action-toolbar]')):null};
})}
try{
 for(const [w,h] of [[1440,900],[1920,1080],[1600,900],[1280,800],[390,844],[844,390],[320,640]].filter(s=>!process.argv.includes('--size')||s.join('x')===process.argv[process.argv.indexOf('--size')+1])){
  const {c,p}=await fixture(w,h);
  for(const action of w===1440?['回应','追问','异议']:['追问']){
   await p.locator('[data-action="'+action+'"]').click();await p.locator('[data-action-panel]').waitFor();await p.waitForTimeout(230);
   await p.locator('[data-action-panel-frame]').evaluate(async e=>{const s=getComputedStyle(e);if(!s.borderImageSource.includes('court-action-panel.png'))throw new Error('Frame image CSS missing: '+s.borderImageSource);const i=new Image();i.src='/assets/ui/court-action-panel.png';await i.decode()});
   await shot(p,action+'-default-'+w+'x'+h);
   const toggle=before?p.getByText('调查提示',{exact:true}):p.getByRole('button',{name:'调查提示',exact:true});
   // In low landscape the user first scrolls the paper to reach the toolbar.
   // Compare disclosure geometry after that normal scroll, not before Playwright auto-scrolls an offscreen control.
   await toggle.scrollIntoViewIfNeeded();const collapsed=await geometry(p);await shot(p,action+'-guide-before-'+w+'x'+h);
   assert.equal(await p.getByRole('button',{name:'提交'+action,exact:true}).isDisabled(),true);
   if(!before){
    assert.ok(Math.abs(collapsed.title.x+collapsed.title.width/2-collapsed.dialog.x-collapsed.dialog.width/2)<1,'title must center on entire panel '+JSON.stringify(collapsed));
    assert.equal(await p.getByRole('button',{name:'更多返回选项'}).count(),0);assert.equal(collapsed.guide.height,collapsed.attach.height);assert.ok(Math.abs(collapsed.guide.y-collapsed.attach.y)<1);assert.ok(collapsed.horizontal.scroll<=collapsed.horizontal.client+1,JSON.stringify(collapsed));
    assert.ok(await p.getByRole('button',{name:'保存并返回大厅',exact:true}).isVisible());
    const fonts=await p.locator('[data-action-panel]').evaluate(d=>{const a=d.querySelector('textarea'),t=d.querySelector('blockquote');return{input:getComputedStyle(a).fontFamily,placeholder:getComputedStyle(a,'::placeholder').fontFamily,body:getComputedStyle(t).fontFamily,loaded:document.fonts.check('18px "Archive Serif SC"')}});assert.equal(fonts.input,fonts.body);assert.equal(fonts.placeholder,fonts.body);assert.equal(fonts.loaded,true);
    if(w>=1280)assert.ok(collapsed.scroll<=collapsed.client+1,JSON.stringify(collapsed));
   }
   await toggle.click();const expanded=await geometry(p);measurements.push({w,h,action,collapsed,expanded});
   await shot(p,action+'-expanded-'+w+'x'+h);
   if(!before){
    for(const key of ['guide','input','target'])for(const axis of ['x','y'])assert.ok(Math.abs(collapsed[key][axis]-expanded[key][axis])<1,key+' moved '+axis);
    assert.equal(await p.getByRole('button',{name:'调查提示',exact:true}).getAttribute('aria-expanded'),'true');
    for(const heading of ['待证问题','调查方向','推荐检索词','推荐调查地点','前往查证'])assert.ok(await p.getByRole('heading',{name:heading,exact:true}).isVisible());
    const footer=expanded.footer;assert.ok(footer.y>=expanded.body.bottom-1&&footer.bottom<=expanded.dialog.bottom+1);
    await toggle.click();assert.equal(await p.getByRole('button',{name:'调查提示',exact:true}).getAttribute('aria-expanded'),'false');
    await p.keyboard.press('Tab');await toggle.focus();assert.equal(await toggle.evaluate(e=>e===document.activeElement),true);assert.notEqual(await toggle.evaluate(e=>getComputedStyle(e).outlineStyle),'none');await p.keyboard.press('Enter');assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    await toggle.click();await p.locator('#ui-draft').fill('应当比较具体的培养条件与岗位要求，不能仅凭年数推断结果。');
    assert.equal(await p.getByRole('button',{name:'提交'+action,exact:true}).isEnabled(),true);await shot(p,action+'-valid-'+w+'x'+h);
   }
   await p.getByRole('button',{name:'返回庭审',exact:true}).click();
   // Clear retained draft for the next default-state capture without mutating the application outside its UI.
   if(action!=='异议'&&w===1440){await p.locator('[data-action="'+action+'"]').click();await p.locator('#ui-draft').fill('');await p.getByRole('button',{name:'返回庭审',exact:true}).click()}
  }
  if(!before){
   await p.locator('[data-action="追问"]').click();await p.locator('#ui-draft').fill('保留目标、文字与附证。');
   await p.getByRole('button',{name:'附加证物（0/1）',exact:true}).click();await p.getByRole('button',{name:/选作本次追问附件/}).click();await p.getByRole('button',{name:'确认选证，返回草稿',exact:true}).click();
   await p.getByRole('button',{name:'调查提示',exact:true}).click();await shot(p,'attached-expanded-'+w+'x'+h);
   const saved=await save(p);assert.deepEqual(saved.draft.cardIds,['panel-final-test']);
   await p.locator('#ui-draft').fill('长篇中文输入，保留原有条件和范围。\n'.repeat(160));await shot(p,'long-input-'+w+'x'+h);await p.locator('[data-action-panel-body]').evaluate(e=>e.scrollTop=e.scrollHeight);
   const long=await geometry(p);assert.ok(long.footer.y>=long.body.bottom-1&&long.footer.bottom<=long.dialog.bottom+1);assert.ok(await p.locator('#ui-draft').evaluate(e=>e.scrollHeight>e.clientHeight));
   await shot(p,'long-small-'+w+'x'+h);
   const research=(await save(p)).view.research;await p.getByRole('button',{name:'保存并返回大厅',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();assert.deepEqual((await save(p)).view.research,research);
   await p.locator('[data-door="court"]').click();await p.locator('#ui-draft').waitFor();assert.ok((await p.locator('#ui-draft').inputValue()).startsWith('长篇中文输入'));assert.deepEqual((await save(p)).draft.cardIds,['panel-final-test']);
   await p.getByRole('button',{name:'调查提示',exact:true}).click();await p.getByRole('button',{name:'保存草稿，返回大厅查证',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();
   const guided=await save(p);assert.equal(guided.view.research.place,'forum');assert.equal(guided.draft.target,saved.draft.target);assert.deepEqual(guided.draft.cardIds,saved.draft.cardIds);
   if(w===1440){
    await p.locator('[data-door="investigation"]').click();await p.getByRole('button',{name:'调查此处 →',exact:true}).click();assert.ok((await p.locator('#ui-research-goal').inputValue()).length);assert.equal(await p.locator('#ui-research-keywords').isEditable(),true);await p.locator('#ui-research-keywords').fill('手动编辑 条件比较');await p.getByRole('dialog').getByRole('button',{name:'← 返回大厅',exact:true}).click();
    const query=s=>(s.investigationWorkspace.forum.queryDrafts??[]).find(d=>d.topic===s.game.topic&&d.issue===s.game.issue);assert.equal(query(await save(p)).keywords,'手动编辑 条件比较');
    await p.locator('[data-door="court"]').click();await p.locator('#ui-draft').waitFor();await p.getByRole('button',{name:'调查提示',exact:true}).click();await p.getByRole('button',{name:'保存草稿，返回大厅查证',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();assert.equal(query(await save(p)).keywords,'手动编辑 条件比较');
    pass('existing investigation keyword editing survives pause and repeated guided navigation');
   }
   await p.locator('[data-door="court"]').click();await p.locator('#ui-draft').waitFor();assert.equal(await p.locator('#ui-draft').inputValue(),guided.draft.text);
  }
  pass((before?'before capture ':'center/disclosure/footer/evidence/save/resume ')+w+'x'+h);await c.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=String(e);throw e}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,measurements,failure},null,2));await browser.close()}
