import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const out=resolve('outputs/court-panel-v32');await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),checks=[],errors=[];
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const c=await b.newContext({viewport:{width,height}});
  const game=begin('正方','我认为是否值得，取决于实际培养条件和目标岗位。'.repeat(30));
  assert.ok(game.claims.some(x=>x.id==='initial'));
  await c.addInitScript(s=>{if(!sessionStorage.v32Edit){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.v32Edit='1'}},{game,draft:emptyMove,view:{screen:'court',hasSession:true,side:'pro',courtSpeaker:'opponent'},atEntrance:false});
  let api=0;await c.route('**/api/**',r=>{api++;return r.abort()});
  const p=await c.newPage();p.setDefaultNavigationTimeout(45000);p.on('pageerror',e=>errors.push(e.message));await p.goto('http://localhost:3224',{waitUntil:'domcontentloaded'});await p.locator('[data-action="回应"]').click();await p.evaluate(()=>document.fonts.ready);
  await p.getByRole('button',{name:'更换目标论点',exact:true}).click();const select=p.getByRole('combobox',{name:'回应的论点',exact:true});await select.focus();
  await select.press('End');assert.equal(await select.count(),1);assert.equal(await select.inputValue(),'initial');await select.press('Home');assert.notEqual(await select.inputValue(),'initial');await select.press('End');await select.press('Tab');
  assert.equal(await p.locator('#ui-draft').evaluate(e=>e===document.activeElement),true);
  await p.keyboard.insertText('中文编辑测试。');await p.keyboard.press('Enter');await p.keyboard.insertText('第二行保留。');
  assert.equal(await p.locator('#ui-draft').inputValue(),'中文编辑测试。\n第二行保留。');
  await p.getByRole('button',{name:'收起目标选择',exact:true}).click();await p.locator('#ui-draft').fill('长篇中文陈述，继续保留原始条件与范围。\n'.repeat(180));
  assert.ok(await p.locator('#ui-draft').evaluate(e=>e.scrollHeight>e.clientHeight));
  const before=await p.locator('[data-action-panel-footer]').boundingBox();await p.locator('[data-action-panel-body]').evaluate(e=>e.scrollTop=e.scrollHeight);const after=await p.locator('[data-action-panel-footer]').boundingBox();assert.ok(Math.abs(before.y-after.y)<1);
  await p.screenshot({path:resolve(out,'long-editing-'+width+'x'+height+'.png'),fullPage:true,animations:'disabled'});
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('#ui-draft').waitFor();const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));assert.equal(saved.draft.target,'initial');assert.equal(await p.locator('#ui-draft').inputValue(),saved.draft.text);
  await p.keyboard.press('Escape');assert.equal(await p.getByRole('dialog').count(),0);assert.equal(api,0);assert.equal(await p.locator('[data-court-fx]').count(),0);
  checks.push('键盘目标往返、中文换行、长论点/长输入、固定操作区、刷新与Escape '+width+'x'+height);console.log('PASS '+checks.at(-1));await c.close();
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(out,'editing-report.json'),JSON.stringify({checks,errors},null,2));
}catch(e){await writeFile(resolve(out,'editing-report.json'),JSON.stringify({checks,errors,failure:String(e)},null,2));throw e}
finally{await b.close()}
