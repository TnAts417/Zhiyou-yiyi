import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire, registerHooks } from 'node:module';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return next(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {dossierCase}=await import('../../features/ui-skeleton/live-case.ts');
const args=process.argv.slice(2),opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const base=opt('--url','http://127.0.0.1:3220'),out=resolve('outputs/hall-v31');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:opt('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const checks=[],errors=[],metrics=[];const pass=n=>{checks.push(n);console.log('PASS '+n)};
async function setup(viewport,fixture={},options={}){
  const context=await browser.newContext({viewport,...options});context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await context.addInitScript(s=>{if(location.protocol==='http:'&&!sessionStorage.getItem('v31-seeded')){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.setItem('v31-seeded','1')}},{game:null,draft:emptyMove,view:{screen:'hub',hasSession:true},atEntrance:false,...fixture});
  const page=await context.newPage();await page.goto(base);await page.locator('[data-hall-scene]').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>[...document.querySelectorAll('[data-hall-world] img')].every(i=>i.complete&&i.naturalWidth));await page.waitForTimeout(300);return {context,page};
}
const shot=async(p,name)=>{await p.waitForTimeout(320);await p.screenshot({path:resolve(out,name+'.png'),fullPage:true})};
const active=p=>p.locator('[data-hall-scene]').getAttribute('data-hall-active');
async function notebook(p){await p.getByRole('button',{name:/本案手记/}).click();await p.locator('[data-paper-notebook]').waitFor();await p.waitForTimeout(300)}
try{
  for(const [width,height] of [[1920,1080],[1600,900],[1440,900],[1280,800],[1864,922],[1440,1000],[390,844],[844,390]]){
    const {context,page:p}=await setup({width,height});
    assert.equal(await active(p),'none');assert.equal(await p.locator('[data-hall-world]>img').count(),4);
    const geometry=await p.locator('[data-hall-world]').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}});
    for(const img of await p.locator('[data-hall-world]>img').all()){const r=await img.boundingBox();for(const k of ['x','y','width','height'])assert.ok(Math.abs(r[k]-geometry[k])<.1,'all exposure images share the same world');}
    const compact=await p.locator('[data-hall-scene]').getAttribute('data-compact');
    const plaques=await p.locator('[data-archive-plaque]').all();const boxes=await Promise.all(plaques.map(e=>e.boundingBox()));
    assert.ok(Math.max(...boxes.map(r=>r.height))-Math.min(...boxes.map(r=>r.height))<1,'uniform plaque heights');
    if(compact==='false')for(const [i,x]of [.17,.50,.84].entries())assert.ok(Math.abs(boxes[i].x+boxes[i].width/2-(geometry.x+x*geometry.width))<.6,'original architectural anchor');
    if(width===1920){assert.equal(boxes[0].width,380);assert.equal(boxes[0].height,116);}
    assert.equal(await p.locator('[data-hall-hotspot] svg').count(),0);
    if(compact==='false')assert.equal(await p.locator('[data-hall-hotspot]').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
    else assert.equal(await p.locator('[data-hall-hotspot]').count(),0,'compact fallback has no hidden off-screen hotspots');
    await shot(p,`hall-${width}x${height}`);
    if(width===1920){
      for(const name of ['investigation','court','evidence-room']){
        await p.locator(`[data-door="${name}"] [data-archive-plaque]`).hover();assert.equal(await active(p),name);await shot(p,'focus-'+name);
        await p.locator(`[data-hall-hotspot="${name}"]`).hover();assert.equal(await active(p),name);await shot(p,'focus-'+name+'-building');
        assert.equal(await p.locator(`[data-hall-light="${name}"]`).evaluate(e=>getComputedStyle(e).opacity),'1');
        const hit=await p.locator(`[data-hall-hotspot="${name}"]`).boundingBox(),sign=await p.locator(`[data-door="${name}"] [data-archive-plaque]`).boundingBox();
        if(sign.y>hit.y+hit.height){await p.mouse.move(sign.x+sign.width/2,(hit.y+hit.height+sign.y)/2);await p.waitForTimeout(60);assert.equal(await active(p),name,'short hotspot/plaque gap retains exposure');await p.mouse.move(sign.x+sign.width/2,sign.y+sign.height/2);assert.equal(await active(p),name);}
      }
      await p.mouse.move(0,70);await p.waitForTimeout(400);assert.equal(await active(p),'none');
      await p.locator('[data-door="investigation"]').focus();await p.keyboard.press('Tab');assert.equal(await active(p),'court');assert.ok(await p.locator('[data-door="court"]').evaluate(e=>e.matches(':focus-visible')));
      await p.getByRole('button',{name:'菜单',exact:true}).click();assert.equal(await active(p),'none');assert.equal(await p.locator('[aria-label="大厅三个地点"]').getAttribute('inert'),'');await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'detached'});
      metrics.push({geometry,boxes});pass('原图双层曝光同坐标、三地建筑与铭牌共享高亮、离开清理、键盘聚焦及菜单阻断');
    }
    await notebook(p);assert.equal(await active(p),'none');assert.equal(await p.locator('[aria-label="大厅三个地点"]').getAttribute('inert'),'');
    const frame=await p.locator('[data-paper-notebook]').boundingBox(),body=await p.locator('[data-notebook-body]').boundingBox();
    assert.ok(frame.x>=0&&frame.y>=0&&frame.x+frame.width<=width+.5&&frame.y+frame.height<=height+.5);
    if(width>700)assert.ok(Math.abs(frame.width/frame.height-1535/864)<.01,'desktop paper retains its original proportions');
    for(const b of await p.locator('[data-paper-notebook] button').all()){const r=await b.boundingBox();assert.ok(r.x>=frame.x&&r.y>=frame.y&&r.x+r.width<=frame.x+frame.width&&r.y+r.height<=frame.y+frame.height);}
    const footer=await p.locator('[data-paper-notebook] footer').boundingBox();assert.ok(body.y+body.height<footer.y);
    assert.equal(await p.locator('[data-notebook-paper]').evaluate(e=>getComputedStyle(e).backgroundImage.includes('case-notebook-v2.webp')||getComputedStyle(e).borderImageSource.includes('case-notebook-v2.webp')),true);
    await shot(p,`notebook-${width}x${height}`);await p.keyboard.press('Escape');await p.locator('[data-paper-notebook]').waitFor({state:'detached'});await p.waitForFunction(()=>document.activeElement?.textContent.includes('本案手记'));
    await context.close();pass(`铭牌保持空间锚点、纸页比例、正文与固定操作可访问 ${width}x${height}`);
  }
  for(const [width,height]of [[1920,1080],[390,844]]){
    const definition={...dossierCase,id:'paper-long-test',title:'长篇案件：反馈与训练',background:'公开案件背景需要完整保留，供玩家核对。'.repeat(80)};
    const game=begin('正方','核对条件',definition);game.question=['待证一：核对实际指导频率。','待证二：核对岗位责任范围。','待证三：比较阶段性反馈。'].join('\n');
    game.cards=[1,2,3].map(n=>({id:'paper-card-'+n,title:'隔离演示证物 '+n,summary:'仅用于回归测试',type:'案例',source:'demo',relevance:'核对条件'}));
    const {context,page:p}=await setup({width,height},{game,draft:{...emptyMove,action:'追问',text:'这份草稿必须完整保留并支持阅读。'.repeat(100)}});await notebook(p);
    assert.ok((await p.locator('[data-notebook-body]').innerText()).includes('待证三'));await p.getByText('案件概要',{exact:true}).click();
    assert.ok(await p.locator('[data-notebook-body]').evaluate(e=>e.scrollHeight>e.clientHeight+200));await shot(p,`long-notebook-${width}x${height}`);
    await p.locator('[data-notebook-body]').focus();await p.keyboard.press('End');await p.waitForTimeout(200);assert.ok(await p.locator('[data-notebook-body]').evaluate(e=>e.scrollTop>0));await shot(p,`long-notebook-bottom-${width}x${height}`);
    await p.getByRole('button',{name:'展开本案卷宗与案前参考',exact:true}).click();await p.getByRole('dialog',{name:definition.title,exact:true}).waitFor();await p.getByRole('button',{name:'← 回到本案手记',exact:true}).click();await p.locator('[data-paper-notebook]').waitFor();await p.keyboard.press('Escape');await p.locator('[data-paper-notebook]').waitFor({state:'detached'});
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).draft.text),'这份草稿必须完整保留并支持阅读。'.repeat(100));await context.close();pass(`多待证问题、3件证物、长草稿/概要阅读与案前参考往返 ${width}x${height}`);
  }
  {
    const {context,page:p}=await setup({width:390,height:844},{},{reducedMotion:'reduce',isMobile:true,hasTouch:true});await p.getByRole('button',{name:/本案手记/}).tap();await p.locator('[data-paper-notebook]').waitFor();assert.equal(await p.locator('[data-paper-notebook]').evaluate(e=>getComputedStyle(e).animationName),'none');await p.getByRole('button',{name:'关闭本案手记',exact:true}).tap();await p.locator('[data-paper-notebook]').waitFor({state:'detached'});await context.close();pass('触屏开关、减少动态设置与原生模态行为');
  }
  assert.deepEqual(errors,[]);
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify({base,checks,errors,metrics},null,2));await browser.close()}
console.log(`${checks.length} checks passed`);
