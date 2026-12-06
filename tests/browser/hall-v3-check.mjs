import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire, registerHooks } from 'node:module';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return next(s+'.ts',c);throw e}}});
const { begin, emptyMove } = await import('../../lib/game.ts');
const { dossierCase } = await import('../../features/ui-skeleton/live-case.ts');
const args=process.argv.slice(2), opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const base=opt('--url','http://127.0.0.1:3220'), out=resolve(opt('--out','outputs/hall-v3'));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:opt('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const checks=[], errors=[], views=[];
const pass=n=>{checks.push(n);console.log('PASS '+n)};
const save=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function contextFor(viewport,fixture={game:null,draft:emptyMove},options={}) {
  const context=await browser.newContext({viewport,...options});
  context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
  await context.addInitScript(s=>{if(!['http:','https:'].includes(location.protocol))return;if(!sessionStorage.getItem('hall-seeded')){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.setItem('hall-seeded','1')}},
    {view:{screen:'hub',hasSession:true},atEntrance:false,...fixture});
  return context;
}
async function ready(page){await page.locator('[data-hall-scene]').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>[...document.querySelectorAll('[data-hall-world] img')].every(i=>i.complete&&i.naturalWidth));await page.waitForTimeout(250)}
async function shot(page,name){await page.waitForTimeout(250);await page.screenshot({path:resolve(out,name+'.png'),fullPage:true})}
try {
  for(const [width,height] of [[1920,1080],[1864,922],[1889,940],[1440,1000],[1280,800],[390,844],[844,390]]){
    const context=await contextFor({width,height});const page=await context.newPage();let fontRequests=0;page.on('request',r=>{if(r.url().endsWith('archive-serif-sc-variable.woff2'))fontRequests++});
    await page.goto(base);await ready(page);
    assert.equal(await page.locator('#ui-main>div').evaluate(e=>getComputedStyle(e).animationDuration),'0.22s');
    const title=await page.locator('[data-hall-title]').boundingBox();assert.ok(Math.abs(title.x+title.width/2-width/2)<1,JSON.stringify({width,title}));
    assert.equal(await page.locator('[data-door]').count(),3);
    const plaques=await page.locator('[data-archive-plaque]').all();
    const guidance=await page.locator('[data-hall-guidance]').boundingBox();
    for(const plaque of plaques){const b=await plaque.boundingBox();assert.ok(b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height-24,JSON.stringify({width,height,b}));assert.ok(b.y+b.height<=guidance.y-8,'plaque must not overlap guidance');}
    const world=await page.locator('[data-hall-world]').boundingBox(), scene=await page.locator('[data-hall-scene]').boundingBox();
    assert.ok(world.x<=scene.x+.1&&world.y<=scene.y+.1&&world.x+world.width>=scene.x+scene.width-.1&&world.y+world.height>=scene.y+scene.height-.1);
    const sources=await page.locator('[data-hall-world] img').evaluateAll(images=>images.map(i=>i.getAttribute('src')));assert.ok(sources.length>0&&sources.every(source=>source.endsWith('01案件大厅最最新.webp')));
    assert.equal(await page.getByRole('button',{name:'申请结案',exact:true}).count(),0);
    const compact=await page.locator('[data-hall-scene]').getAttribute('data-compact');
    assert.equal(fontRequests,1,'reuse a single local Archive font request');
    await shot(page,`hall-${width}x${height}`);views.push({width,height,compact,title,world,fontRequests});
    if(width===1920){
      const client=await context.newCDPSession(page);await client.send('DOM.enable');await client.send('CSS.enable');const {root}=await client.send('DOM.getDocument');const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-archive-plaque] strong'});const fonts=await client.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.fonts.some(f=>f.isCustomFont&&f.glyphCount>0));views.at(-1).fonts=fonts;
      for(const name of ['investigation','court','evidence-room']){await page.locator(`[data-hall-hotspot="${name}"]`).hover();await page.waitForTimeout(210);await shot(page,'hover-'+name)}
      await page.mouse.click(width*.32,height*.45);assert.equal(await page.locator('[data-hall-scene]').count(),1);
      await page.mouse.click(width*.5,height*.31);assert.equal(await page.locator('[data-hall-scene]').count(),1);
      await page.getByRole('button',{name:/本案手记/}).click();await shot(page,'notebook');await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.textContent.includes('本案手记'));
      await page.getByRole('button',{name:'庭审笔录',exact:true}).click();await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape');
      pass('真实建筑 hover、非入口空白不跳转、手记 Escape 焦点返回、独立笔录与自托管字体');
    }
    // Each entrance is a single native keyboard stop, and activates by Enter.
    await page.locator('[data-door="evidence-room"]').focus();await page.keyboard.press('Enter');await page.getByRole('heading',{name:'证物管理室',exact:true}).waitFor();
    pass(`覆盖完整、场景签居中、三入口可读与键盘进入 ${width}x${height}`);
    await context.close();
  }
  for(const name of ['investigation','court','evidence-room']) {
    const c=await contextFor({width:1920,height:1080}),p=await c.newPage();await p.goto(base);await ready(p);
    await p.locator(`[data-hall-hotspot="${name}"]`).click();
    if(name==='court')await p.getByText('选择你要探索的一方',{exact:true}).waitFor();
    else if(name==='evidence-room')await p.getByRole('heading',{name:'证物管理室',exact:true}).waitFor();
    else await p.getByRole('button',{name:'调查此处 →',exact:true}).waitFor();
    assert.equal((await save(p)).view.screen,name==='court'?'stance':name);await c.close();pass(`真实建筑热区单击进入 ${name}`);
  }
  // New session follows the original gate and door animation, then opens the new interior.
  {
    const c=await browser.newContext({viewport:{width:1920,height:1080}}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base);
    await p.getByRole('button',{name:/选择已有案件/}).click();await p.getByRole('button',{name:/进入本案/}).click();
    await p.getByRole('button',{name:/跳过开门动画/}).waitFor();
    const gateArt = await p.locator('[data-gate-stage]').evaluate(el => new URL(getComputedStyle(el).backgroundImage.slice(5,-2)).href);
    assert.ok(decodeURI(gateArt).endsWith('/assets/hall-v3/01案件大厅最最新.webp'));
    await shot(p,'opening-preserved');await ready(p);assert.equal(await p.locator('[data-overlay="opening"]').count(),0);await shot(p,'first-hall');
    assert.equal(await p.locator('[data-hall-world] img').first().evaluate(el => el.src), gateArt);
    await p.getByRole('button',{name:'菜单',exact:true}).click();
    await p.getByRole('button',{name:'保存并返回大门'}).click();
    await p.getByRole('button',{name:'入场音效静音'}).click();
    await p.getByRole('button',{name:/继续本案/}).click();
    await p.getByRole('button',{name:/跳过开门动画/}).click();
    await ready(p);
    await p.locator('[data-door="court"] [data-archive-plaque]').click();await p.getByText('选择你要探索的一方',{exact:true}).waitFor();
    await c.close();pass('双扇门与大厅共用底图，自然入场、重进跳过和首次立场选择');
  }
  // Restore official sessions rather than the obsolete demo UI save format.
  for(const [index,side] of [[0,'正方'],[1,'反方']]) {
    const c=await contextFor({width:1280,height:800}),p=await c.newPage();await p.goto(base);await ready(p);
    await p.locator('[data-door="court"] [data-archive-plaque]').click();await p.locator('input[name="ui-side"]').nth(index).check();await p.getByRole('button',{name:'正式开庭 →',exact:true}).click();await p.locator('[data-court-stage]').waitFor();
    assert.equal((await save(p)).game.side,side);await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await ready(p);assert.ok((await p.locator('[data-door="court"]').innerText()).includes('继续庭审'));await c.close();pass(`首次开庭选择${side}并恢复正式庭审`);
  }
  {
    const definition={...dossierCase,id:'hall-custom-test',title:'自选议题：怎样比较长期训练、岗位反馈与个人目标之间的实际关系',question:'怎样核对训练和反馈？',background:'这是隔离测试的公开案件概要。'.repeat(140)};
    const game=begin('反方','核对现场条件',definition);game.question='现场需要核对反馈频率';
    const c=await contextFor({width:390,height:844},{game,draft:emptyMove}),p=await c.newPage();await p.goto(base);await ready(p);
    assert.ok((await p.locator('[data-door="investigation"]').innerText()).includes('有待调查'));assert.equal(await p.getByText('消失的三年',{exact:true}).count(),0);
    await p.getByRole('button',{name:/本案手记/}).click();await p.getByText('现场需要核对反馈频率',{exact:true}).waitFor();
    assert.ok(await p.getByRole('dialog').evaluate(el=>[el,...el.querySelectorAll('*')].some(e=>e.scrollHeight>e.clientHeight+10&&/auto|scroll/.test(getComputedStyle(e).overflowY))));await shot(p,'custom-pending-notebook-mobile');
    await p.keyboard.press('Escape');await c.close();pass('自选案件与长标题、真实待证问题、手机手记长文滚动');
    game.phase='verdict';game.verdict={summary:'隔离测试归档',mode:'demo',commonGround:[],disagreements:[],conditionalConclusions:[],openQuestions:[]};
    const closed=await contextFor({width:1440,height:1000},{game,draft:emptyMove}),q=await closed.newPage();await q.goto(base);await ready(q);assert.ok((await q.locator('[data-door="court"]').innerText()).includes('重读判决书'));await shot(q,'closed-hall');await q.locator('[data-door="court"] [data-archive-plaque]').click();await q.getByRole('heading',{name:'认知判决书',exact:true}).waitFor();await closed.close();pass('已结案状态沿用判决书入口');
  }
  {
    const game=begin('正方','比较实际条件',dossierCase);
    const c=await contextFor({width:1440,height:1000},{game,draft:{...emptyMove,text:'保留的追问草稿',action:'追问'}}),p=await c.newPage();await p.goto(base);await ready(p);
    assert.ok((await p.locator('[data-door="court"]').innerText()).includes('草稿已保留'));
    await p.reload();await ready(p);assert.equal((await save(p)).draft.text,'保留的追问草稿');
    await p.locator('[data-door="court"] [data-archive-plaque]').click();await p.locator('[data-court-stage]').waitFor();
    await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await ready(p);assert.equal(await p.locator('[data-overlay="opening"]').count(),0);
    await p.locator('[data-door="investigation"] [data-archive-plaque]').click();await p.getByRole('button',{name:'调查此处 →',exact:true}).click();await p.getByRole('button',{name:'开始调查 →',exact:true}).click();await p.getByRole('button',{name:'收录证物 ＋',exact:true}).waitFor();
    assert.equal((await save(p)).game.cards.length,0);await p.getByRole('button',{name:'返回大厅 →',exact:true}).click();await ready(p);assert.ok((await p.locator('[data-door="evidence-room"]').innerText()).includes('已收录 0 件'));
    await p.locator('[data-door="investigation"] [data-archive-plaque]').click();await p.getByRole('button',{name:'收录证物 ＋',exact:true}).click();
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length===1);await p.getByRole('button',{name:'返回大厅 →',exact:true}).click();await ready(p);
    assert.ok((await p.locator('[data-door="evidence-room"]').innerText()).includes('已收录 1 件'));await shot(p,'collected-draft-status');
    await c.close();pass('正式草稿跨刷新恢复、回庭不重播、搜索未收录计数不变、主动收录同步计数');
  }
  {
    const c=await contextFor({width:390,height:844},{game:null,draft:emptyMove},{isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage();await p.route('**/assets/hall-v3/*.webp',r=>r.abort());await p.goto(base);await ready(p);assert.equal(await p.locator('#ui-main>div').evaluate(e=>getComputedStyle(e).animationDuration),'0s');await p.getByRole('status').filter({hasText:'主厅画面暂不可用'}).waitFor();await shot(p,'image-failure-mobile');await p.locator('[data-door="court"] [data-archive-plaque]').tap();assert.equal(await p.locator('[data-hall-scene]').count(),0);await c.close();pass('图片失效文字回退、触屏单击与减少动态效果');
  }
  assert.deepEqual(errors,[]);
} finally {await writeFile(resolve(out,'report.json'),JSON.stringify({base,checks,errors,views},null,2));await browser.close()}
console.log(`${checks.length} checks passed`);
