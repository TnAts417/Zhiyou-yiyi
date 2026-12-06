import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire, registerHooks } from 'node:module';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return next(s+'.ts',c);throw e}}});
const { dossierCase } = await import('../../features/ui-skeleton/live-case.ts');
const args=process.argv.slice(2), opt=(n,d)=>args.includes(n)?args[args.indexOf(n)+1]:d;
const {chromium}=createRequire(import.meta.url)(opt('--playwright','playwright'));
const base=opt('--url','http://localhost:3224'), out=resolve(opt('--out','outputs/pre-court-v22/after'));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:opt('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const checks=[], errors=[], views=[];
const pass=n=>{checks.push(n);console.log('PASS '+n)};
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
async function contextFor(viewport,fixture={},options={}) {
  const context=await browser.newContext({viewport,...options});
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await context.addInitScript(s=>{if(!['http:','https:'].includes(location.protocol))return;if(!sessionStorage.getItem('pre-court-seeded')){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.setItem('pre-court-seeded','1')}},
    {game:null,view:{screen:'stance',hasSession:true},atEntrance:false,...fixture});
  return context;
}
async function ready(p){await p.locator('[data-pre-court]').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250)}
async function shot(p,name){await p.screenshot({path:resolve(out,name+'.png'),fullPage:true})}
const start=p=>p.getByRole('button',{name:'正式开庭',exact:true});
const viewports=[[1920,1080],[1600,900],[2048,1063],[2048,1018],[1440,900],[1280,800],[390,844],[844,390]];
async function measure(p) {
  return p.evaluate(()=>{
    const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
    const reading=document.querySelector('[data-pre-court-reading]'), brief=document.querySelector('[aria-label="案情摘要"]');
    const paragraphs=[...brief.querySelectorAll('p')];
    const style=e=>{const s=getComputedStyle(e);return Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color'].map(k=>[k,s[k]]))};
    const title=document.querySelector('label[for="ui-initial"]'), input=document.querySelector('#ui-initial'),button=document.querySelector('button[type="submit"]');
    return {paper:box(document.querySelector('[aria-label="开庭准备"]')),reading:{...box(reading),clientHeight:reading.clientHeight,scrollHeight:reading.scrollHeight,scrollWidth:reading.scrollWidth},
      brief:{...box(brief),maxWidth:getComputedStyle(brief).maxWidth},footer:box(document.querySelector('[data-pre-court] footer')),input:box(input),
      note:{title:style(title),section:style(document.querySelector('legend')),optional:style(title.querySelector('small')),titleBox:box(title),button:box(button),lineHeight:getComputedStyle(input).lineHeight,paddingTop:getComputedStyle(input).paddingTop,paddingBottom:getComputedStyle(input).paddingBottom,backgroundImage:getComputedStyle(input).backgroundImage,backgroundRepeat:getComputedStyle(input).backgroundRepeat,borderBottom:getComputedStyle(input).borderBottomWidth},
      paragraphs:paragraphs.map(e=>{const range=document.createRange();range.selectNodeContents(e);return {text:e.textContent,box:box(e),lines:range.getClientRects().length,font:getComputedStyle(e).font}}),
      cardParagraphs:[...document.querySelectorAll('input[name="ui-side"]')].map(e=>{const p=e.closest('label').querySelector('p'),range=document.createRange();range.selectNodeContents(p);return {lines:range.getClientRects().length,lineWidths:[...range.getClientRects()].map(r=>r.width),textWrap:getComputedStyle(p).textWrap,maxWidth:getComputedStyle(p).maxWidth,font:getComputedStyle(p).font,box:box(p)}})};
  });
}
async function cardStyles(p) {
  return p.locator('input[name="ui-side"]').evaluateAll(inputs=>inputs.map(input=>{
    const card=input.closest('label'),title=card.querySelector('strong'),description=card.querySelector('p');
    const r=card.getBoundingClientRect();
    return {checked:input.checked,title:getComputedStyle(title).color,description:getComputedStyle(description).color,
      fill:getComputedStyle(card,'::after').backgroundColor,edge:getComputedStyle(card.querySelector('svg')).stroke,
      box:[r.x,r.y,r.width,r.height]};
  }));
}
if(args.includes('--capture-baseline')) {
  try {
    for(const [width,height] of viewports) {
      const c=await contextFor({width,height}),p=await c.newPage();await p.goto(base);await ready(p);
      views.push({width,height,...await measure(p)});await shot(p,`default-${width}x${height}`);
      if(width===1920 || width===1600){for(const [index,name] of [[0,'pro'],[1,'con']]){await p.getByRole('radio').nth(index).check();await p.locator('[data-pre-court-title]').click();await shot(p,`selected-${name}-${width}x${height}`)}}
      await c.close();console.log(`CAPTURE baseline ${width}x${height}`);
    }
    await writeFile(resolve(out,'layout.json'),JSON.stringify({base,views,errors},null,2));
  } finally {await browser.close()}
  process.exit(0);
}
try {
  for(const [width,height] of viewports) {
    const c=await contextFor({width,height}),p=await c.newPage();
    let earlyCalls=0;p.on('request',r=>{if(/\/api\/(debate|verdict|investigate)/.test(r.url()))earlyCalls++});
    await p.goto(base);await ready(p);
    assert.equal(await start(p).isDisabled(),true);
    assert.equal(await p.getByRole('radio').count(),2);
    assert.equal(await p.getByRole('radio',{checked:true}).count(),0);
    assert.equal(await p.locator('#ui-initial').inputValue(),'');
    const layout=await p.evaluate(()=>{
      const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
      const radios=[...document.querySelectorAll('input[name="ui-side"]')];
      return {pageWidth:document.documentElement.scrollWidth,paper:box(document.querySelector('[aria-label="开庭准备"]')),button:box(document.querySelector('button[type="submit"]')),cards:radios.map(r=>box(r.closest('label'))),reading:box(document.querySelector('[data-pre-court-reading]'))};
    });
    assert.ok(layout.pageWidth<=width,'no horizontal page overflow');
    assert.ok(layout.paper.x>=0 && layout.paper.right<=width+1 && layout.paper.bottom<=height+1);
    assert.ok(layout.button.y>=0 && layout.button.bottom<=height-8,'start always reachable');
    assert.ok(layout.reading.bottom<=layout.button.y,'scrollable text never covers start');
    assert.ok(Math.abs(layout.cards[0].width-layout.cards[1].width)<1);
    if(width>700)assert.ok(Math.abs(layout.cards[0].height-layout.cards[1].height)<1);
    if(width<=700)assert.ok(layout.cards[1].y>layout.cards[0].bottom);
    assert.ok(await p.evaluate(()=>document.fonts.check('700 24px "Archive Serif SC"')));
    const metrics=await measure(p);
    assert.deepEqual(metrics.note.title,metrics.note.section,'same-level headings share all computed type properties');
    assert.equal(metrics.note.optional.fontFamily,metrics.note.title.fontFamily,'optional label uses the same family');
    assert.ok(Math.abs(parseFloat(metrics.note.optional.fontSize)/parseFloat(metrics.note.title.fontSize)-.7)<.01);
    assert.equal(metrics.note.optional.fontWeight,'400');
    assert.ok(Math.abs(metrics.note.titleBox.x-layout.cards[0].x)<1,'section headings share left edge');
    assert.equal((metrics.note.backgroundImage.match(/linear-gradient/g)||[]).length,2,'exactly two non-repeating writing lines');
    assert.ok(!metrics.note.backgroundImage.includes('repeating'));
    assert.deepEqual(metrics.note.backgroundRepeat.split(',').map(value=>value.trim()),['no-repeat','no-repeat']);
    assert.ok(metrics.input.height-parseFloat(metrics.note.paddingTop)-parseFloat(metrics.note.paddingBottom)-2>=2*parseFloat(metrics.note.lineHeight),'two complete line boxes');
    if(width>700)assert.ok(Math.abs(metrics.input.y+metrics.input.height/2-metrics.note.button.y-metrics.note.button.height/2)<1,'start button itself centered on input');
    else {
      assert.ok(metrics.note.button.y>=metrics.input.bottom+20,'stacked mobile action does not overlap input');
      assert.ok(Math.abs(metrics.note.button.right-metrics.input.right)<1,'mobile action aligned right');
    }
    assert.ok(metrics.note.titleBox.bottom<=metrics.input.y,'note title occupies its own full row');
    if(width>=1280)assert.ok(metrics.paper.bottom-metrics.input.bottom>=40,'note has bottom safe space');
    assert.ok(metrics.input.y>=0 && metrics.input.bottom<=height-8,'two-line note input fully visible');
    assert.ok(metrics.reading.scrollWidth<=metrics.reading.width+1,'no horizontal reading overflow');
    if(width>=1280)assert.ok(metrics.reading.scrollHeight<=metrics.reading.clientHeight+1,'standard first case must fit without hiding scrollbars');
    assert.ok(metrics.brief.width>=metrics.reading.width-14,'case background uses full available width');
    if(width>=1280)assert.equal(metrics.paragraphs[1].lines,1,'short background no longer breaks at 72ch');
    assert.equal(await p.getByText('选择你的立场',{exact:true}).count(),1);
    assert.equal(await p.getByText(/不代表你的个人信念|由对方先提出论点/).count(),0);
    const stamp=await p.locator('[data-pre-court-stamp]').boundingBox(),titleBox=await p.getByRole('heading',{level:1}).boundingBox();
    assert.ok(stamp.x>=titleBox.x+titleBox.width,'stamp does not overlap case title');
    assert.ok(stamp.y>=layout.paper.y && stamp.x+stamp.width<=layout.paper.right,'stamp stays inside paper');
    const sceneTitle=await p.locator('[data-pre-court-title]').boundingBox();assert.ok(Math.abs(sceneTitle.x+sceneTitle.width/2-width/2)<1,'shared scene label geometrically centered');
    const neutral=await cardStyles(p);
    assert.deepEqual({...neutral[0],box:null},{...neutral[1],box:null},'both unselected cards share neutral styles');
    await shot(p,`default-${width}x${height}`);views.push({width,height,...layout,metrics,neutral});
    if(width===1920) {
      const cd=await c.newCDPSession(p);await cd.send('DOM.enable');await cd.send('CSS.enable');
      const {root}=await cd.send('DOM.getDocument');const {nodeId}=await cd.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-pre-court] h1'});
      const fonts=await cd.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.fonts.some(f=>f.isCustomFont&&f.glyphCount>0));
      const input=p.getByRole('textbox',{name:/开庭前的想法/});
      assert.equal(await input.isEnabled(),true,'input does not require choosing a side');
      assert.equal(await input.getAttribute('placeholder'),'写下你对这个问题的初步想法……');
      await input.click({position:{x:5,y:5}});
      assert.equal(await input.evaluate(e=>document.activeElement===e),true);
      assert.equal(await input.evaluate(e=>getComputedStyle(e).outlineStyle),'solid','mouse focus also visible');
      assert.equal((await saved(p)).view.initialThought,'','placeholder never becomes stored data');
      await shot(p,'note-focused-empty');
      await p.keyboard.insertText('先写想法，再选择立场。');
      assert.equal((await saved(p)).view.side,null);
      assert.equal(await input.inputValue(),'先写想法，再选择立场。');
      await input.evaluate(e=>e.setSelectionRange(0,2));await p.keyboard.insertText('修改');
      assert.equal(await input.inputValue(),'修改想法，再选择立场。');
      await p.keyboard.press('End');await p.keyboard.press('Enter');await p.keyboard.insertText('第二行理由。');
      assert.ok((await input.inputValue()).includes('\n第二行理由。'));
      await shot(p,'note-entered-before-selection');
      await input.fill('');await p.locator('[data-pre-court-title]').click();
      await input.evaluate(e=>e.blur());await p.mouse.move(0,0);await p.waitForTimeout(180);
      const neutralInputColor=await input.evaluate(e=>getComputedStyle(e).backgroundColor);
      await input.hover();await p.waitForTimeout(180);
      assert.notEqual(await input.evaluate(e=>getComputedStyle(e).backgroundColor),neutralInputColor,'input hover identifies writing surface');
      await p.locator('label[for="ui-initial"]').click();assert.equal(await input.evaluate(e=>document.activeElement===e),true);
      await p.locator('[data-pre-court-title]').click();
      pass('V2.2 同级标题、同字体选填、完整双行、点击/标签聚焦、未选先输入、换行和选中编辑');
      const originalBoxes=neutral.map(c=>c.box);
      for(const [index,name] of [[0,'pro'],[1,'con']]) {
        await p.getByRole('radio').nth(index).locator('..').hover();await p.waitForTimeout(220);
        const hover=await cardStyles(p);assert.equal(hover[index].checked,false);
        assert.equal(hover[index].title,neutral[index].title,'hover never previews side color');
        assert.equal(hover[index].description,neutral[index].description);
        assert.equal(hover[index].edge,'rgb(81, 68, 50)','neutral hover edge');
        await shot(p,`hover-${name}`);
      }
      await p.getByRole('radio').first().focus();await p.keyboard.press('Space');
      assert.equal(await p.getByRole('radio').first().isChecked(),true);
      assert.equal(await p.getByRole('radio').first().evaluate(e=>getComputedStyle(e.closest('label')).outlineStyle),'solid');
      await shot(p,'keyboard-pro');
      await p.locator('[data-pre-court-title]').click();await p.waitForTimeout(220);
      const pro=await cardStyles(p);assert.equal(pro[0].title,'rgb(62, 83, 102)');assert.equal(pro[0].edge,pro[0].title);
      assert.equal(pro[0].description,neutral[0].description);assert.equal(pro[1].fill,neutral[1].fill);
      await shot(p,'selected-pro');
      assert.equal(await input.getAttribute('placeholder'),'你为什么选择这一立场？试着写下你的理由……');
      await input.fill('我想先核对两条路径的实际条件。');
      await input.focus();await p.keyboard.press('Tab');
      assert.equal(await start(p).evaluate(e=>document.activeElement===e),true,'native Tab reaches enabled start');
      await p.keyboard.press('Shift+Tab');assert.equal(await input.evaluate(e=>document.activeElement===e),true);
      await shot(p,'note-entered');
      const buttonTheme=await start(p).evaluate(e=>getComputedStyle(e).backgroundColor);
      await p.getByRole('radio').first().focus();await p.keyboard.press('ArrowRight');
      assert.equal(await p.getByRole('radio').last().isChecked(),true);assert.equal(await start(p).isEnabled(),true);
      await p.locator('[data-pre-court-title]').click();await p.waitForTimeout(220);
      const con=await cardStyles(p);assert.equal(con[1].title,'rgb(121, 70, 64)');assert.equal(con[1].edge,con[1].title);
      assert.equal(con[1].description,neutral[1].description);assert.equal(con[0].fill,neutral[0].fill);
      await shot(p,'selected-con');
      assert.equal(await input.inputValue(),'我想先核对两条路径的实际条件。','switching side never replaces the note');
      for(const index of [0,1,0,1]) {
        await p.getByRole('radio').nth(index).check();await p.locator('[data-pre-court-title]').click();await p.waitForTimeout(220);
        const current=await cardStyles(p);assert.equal(current.filter(c=>c.checked).length,1);
        assert.equal(current[1-index].fill,neutral[1-index].fill);assert.equal(current[1-index].title,neutral[1-index].title);
        assert.equal(await start(p).evaluate(e=>getComputedStyle(e).backgroundColor),buttonTheme,'button theme independent of chosen side');
        assert.deepEqual(current.map(c=>c.box),originalBoxes,'selection never changes card position or dimensions');
      }
      pass('双方中性默认与悬停、正方灰蓝/反方暗朱红、双向恢复、无跳动、固定开庭主题');
      await p.getByRole('button',{name:'菜单',exact:true}).click();await p.getByRole('dialog').waitFor();await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'detached'});
      await input.fill('');
      await p.locator('#ui-initial').focus();
      await p.locator('#ui-initial').dispatchEvent('compositionstart',{data:''});
      await p.keyboard.insertText('中文组合输入检查');
      await p.locator('#ui-initial').dispatchEvent('compositionupdate',{data:'中文组合输入检查'});
      await p.locator('#ui-initial').dispatchEvent('compositionend',{data:'中文组合输入检查'});
      assert.equal(await p.locator('#ui-initial').inputValue(),'中文组合输入检查');
      assert.equal((await saved(p)).view.initialThought,'中文组合输入检查');
      const note='我更倾向于先核对实际指导、反馈频率和机会成本。\n'.repeat(45);
      await p.locator('#ui-initial').fill(note);await shot(p,'long-note');
      assert.equal(await p.locator('#ui-initial').inputValue(),note);
      assert.ok(await input.evaluate(e=>e.scrollHeight>e.clientHeight),'long note remains readable with a single internal scroll');
      await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();
      await p.locator('[data-door="court"] [data-archive-plaque]').click();await ready(p);
      assert.equal(await p.locator('#ui-initial').inputValue(),note);
      await p.reload();await ready(p);assert.equal(await p.locator('#ui-initial').inputValue(),note);
      assert.equal(await p.getByRole('radio').last().isChecked(),true);
      pass('本地字体真实渲染、键盘焦点和方向键、组合输入事件、菜单、长中文手记、返回与刷新草稿恢复');
    }
    assert.equal(earlyCalls,0,'no court events or API calls before start');
    pass(`V2.2 标题一致、双行书写、操作对齐、等权立场与正文滚动 ${width}x${height}`);
    await c.close();
  }
  for(const [index,side,note] of [[0,'正方',''],[1,'反方','先比较实际反馈，再形成判断。']]) {
    const c=await contextFor({width:1280,height:800}),p=await c.newPage();await p.goto(base);await ready(p);
    await p.getByRole('radio').nth(index).check();await p.locator('#ui-initial').fill(note);
    const originalForm=p.locator('form[aria-label="开庭准备"]');
    await originalForm.evaluate(f=>{f.requestSubmit();f.requestSubmit()});
    assert.equal(await p.getByRole('button',{name:'正在入庭…',exact:true}).isDisabled(),true);
    await p.locator('[data-court-stage]').waitFor();
    const result=await saved(p);assert.equal(result.game.side,side);assert.equal(result.game.initial,note);
    assert.equal(result.game.lines.filter(l=>l.speaker==='opponent').length,1);
    await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await p.locator('[data-hall-scene]').waitFor();
    await p.locator('[data-door="court"] [data-archive-plaque]').click();await p.locator('[data-court-stage]').waitFor();
    assert.equal((await saved(p)).game.lines.length,result.game.lines.length);
    await c.close();pass(`${side}正式映射、手记${note?'非空':'空'}、重复提交防护与继续庭审`);
  }
  const definition={...dossierCase,id:'pre-court-long-test',title:'自选案件：比较长期训练与岗位反馈，需要怎样核对个人目标与现实条件？'.repeat(2),question:'在资源和时间有限的情况下，我们应该怎样比较系统学习、项目训练、岗位反馈及长期机会成本？'.repeat(3),background:'案件背景需要完整保留，不能因为纸页高度有限而删改实质信息。'.repeat(12),positions:dossierCase.positions.map((p,i)=>({...p,label:(i?'比较另一条路径的条件':'探索这条路径的成立条件').repeat(3),summary:'需要核对指导质量、练习机会、反馈频率和实际资源，保留动态的完整立场说明。'.repeat(6)}))};
  for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1440,height:900}]) {
    const prepared={status:'ready',definition,discussion:{topic:definition.question,personal:'我的情况需要完整保留。'.repeat(40),clarification:'',summary:'',inference:'',directions:[]},positions:[],search:{query:'',cards:[]}};
    const c=await contextFor(viewport,{prepared},{isMobile:viewport.width===390,hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage();
    await p.goto(base);await ready(p);assert.equal(await p.getByRole('heading',{level:1}).textContent(),definition.title);
    assert.equal(await p.getByText(definition.question,{exact:true}).count(),1);
    assert.equal(await p.getByText('消失的三年',{exact:true}).count(),0);
    assert.equal(await p.locator('[data-pre-court] form').evaluate(e=>getComputedStyle(e).animationName),'none');
    await p.getByRole('radio').last().locator('..').tap();assert.equal(await p.getByRole('radio').last().isChecked(),true);
    await p.locator('#ui-initial').fill('触屏长文与中文输入检查。'.repeat(40));
    assert.ok(await p.locator('[data-pre-court-reading]').evaluate(e=>e.scrollHeight>e.clientHeight));
    const b=await start(p).boundingBox();assert.ok(b.y+b.height<=viewport.height);
    await shot(p,`long-content-${viewport.width}x${viewport.height}`);
    await p.getByRole('button',{name:'← 返回大厅',exact:true}).tap();await p.locator('[data-hall-scene]').waitFor();
    await c.close();pass(`长案件/辩题/双立场/个人情况/手记完整、触屏、减少动态 ${viewport.width}x${viewport.height}`);
  }
  assert.deepEqual(errors,[]);
} finally {await writeFile(resolve(out,'report.json'),JSON.stringify({base,checks,errors,views},null,2));await browser.close()}
console.log(`${checks.length} checks passed`);
