import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const out=resolve('outputs/court-ui-v31/fx-timing');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],durations=[];
async function pageFor(options={}){
  const c=await browser.newContext({viewport:{width:1440,height:900},...options}),p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));await p.goto(opt('--url','http://localhost:3224')+'/dev/court-fx');
  await p.getByText('仅供演出测试 · 不调用 AI、不写入庭审').waitFor();
  await p.evaluate(()=>document.fonts.load('700 40px "Archive Serif SC"','异议追问举证逆转'));return {c,p};
}
try{
  const {c,p}=await pageFor();
  await p.evaluate(()=>{window.fxDurations=[];let previous='',started=0;new MutationObserver(()=>{const kind=document.querySelector('[data-court-fx]')?.getAttribute('data-court-fx')??'';if(kind!==previous){if(previous)window.fxDurations.push({kind:previous,ms:performance.now()-started});previous=kind;started=performance.now()}}).observe(document.body,{childList:true,subtree:true});});
  for(const side of ['正方','反方']){
    if(side==='反方')await p.getByRole('button',{name:/测试发起方/}).click();
    for(const [label,kind,expected] of [['测试异议','objection',950],['测试追问','question',750],['测试举证','evidence',1100],['测试逆转','reversal',2000]]){
      await p.getByRole('button',{name:label,exact:true}).click();
      const fx=p.locator('[data-court-fx="'+kind+'"]');await fx.waitFor();
      assert.equal(await fx.getAttribute('data-fx-actor'),side);
      assert.equal(await fx.getAttribute('data-flash'),'false');
      await fx.waitFor({state:'detached'});const elapsed=await p.evaluate(()=>window.fxDurations.at(-1).ms);
      assert.ok(elapsed>=expected-250&&elapsed<expected+1500,JSON.stringify({side,kind,elapsed}));
      durations.push({side,kind,expected,observedVisibleMs:elapsed});checks.push(side+' '+kind+' 自动结束且默认关闭闪白/音效');console.log('PASS '+checks.at(-1)+' '+elapsed+'ms');
    }
  }
  await c.close();
  const reduced=await pageFor({reducedMotion:'reduce'});await reduced.p.getByRole('button',{name:'测试追问',exact:true}).click();
  const event=reduced.p.locator('[data-court-fx]');await event.waitFor();assert.equal(await event.getAttribute('data-reduced'),'true');await event.waitFor({state:'detached'});checks.push('系统减少动态使用短静态反馈');await reduced.c.close();
  assert.deepEqual(errors,[]);
}catch(e){await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,durations,failure:String(e)},null,2));throw e}
finally{await browser.close()}
await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,durations},null,2));
