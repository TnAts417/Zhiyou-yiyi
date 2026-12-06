import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { initialState, skeletonReducer as reduce } from '../../features/ui-skeleton/state.ts';
const args=process.argv.slice(2),option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const {chromium}=createRequire(import.meta.url)(option('--playwright','playwright'));
const base=option('--url','http://localhost:3017'),production=args.includes('--production');
const out=resolve('outputs/court-v32/'+(production?'production':'development'));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:option('--browser','C:/Program Files/Google/Chrome/Application/chrome.exe')});
const errors=[],checks=[],metrics=[];let page;
const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
const start=[{type:'navigate',screen:'case-file'},{type:'prepare-mvp'},{type:'navigate',screen:'court'},{type:'side',side:'pro'},{type:'start'},{type:'collect',id:'evidence-1'}].reduce(reduce,initialState);
const check=label=>{checks.push(label);console.log('PASS '+label);};
const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
async function ready(){await page.locator('[data-court-stage]').waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('[data-court-stage] img')].every(i=>i.complete&&i.naturalWidth>0));}
async function geometry(){return page.evaluate(()=>{
  const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
  const world=document.querySelector('[data-court-world]'),stage=document.querySelector('[data-court-stage]'),controls=document.querySelector('[data-court-controls]');
  return {world:box(world),stage:box(stage),controls:box(controls),camera:getComputedStyle(document.querySelector('[data-camera-world]')).transform,layers:[...document.querySelectorAll('[data-court-layer]')].map(box),round:box(document.querySelector('[data-court-round]')),hud:box(document.querySelector('header')),gradient:getComputedStyle(controls,'::before').backgroundImage,maskPointer:getComputedStyle(controls,'::before').pointerEvents,dialogueBackground:getComputedStyle(document.querySelector('[data-immersive]')).backgroundColor,archive:box(document.querySelector('[data-archive-dialogue]')),actions:box(document.querySelector('[aria-label="庭审主要行动"]')),paper:box(document.querySelector('[data-archive-dialogue] header')),lastAction:box(document.querySelector('[aria-label="庭审主要行动"]>button:last-child'))};
});}
function sameCamera(before,after){assert.deepEqual(after.world,before.world);assert.equal(after.camera,'none');}
function inside(r,w,h,label){assert.ok(r.x>=-.6&&r.y>=-.6&&r.right<=w+.6&&r.bottom<=h+.6,`${label} outside ${w}x${h}: ${JSON.stringify(r)}`);}
async function actionsInside(w,h){for(const selector of ['[data-action="回应"]','[data-action="追问"]','[data-action="异议"]','[aria-label="庭审主要行动"]>button:last-child'])inside(await page.locator(selector).evaluate(rect),w,h,selector);}
try {
  for(const [width,height] of [[1920,1080],[1864,922],[1440,1000],[1280,800],[390,844],[844,390]]){
    const context=await browser.newContext({viewport:{width,height}});page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await context.addInitScript(s=>{if(!localStorage.getItem('court-v32-seed')){localStorage.setItem('zhiyou-ui-session-v1',JSON.stringify({version:2,state:s}));localStorage.setItem('court-v32-seed','1');}},start);
    await page.goto(base+'/ui');await button(/继续本案/).click();await ready();await page.waitForTimeout(450);await button('显示完整对白').click();await page.evaluate(()=>document.fonts.ready);
    const before=await geometry();metrics.push({width,height,...before});
    assert.ok(Math.abs(before.round.x+before.round.width/2-(before.hud.x+before.hud.width/2))<.8,'round is centered on whole header');
    assert.ok(Math.abs(before.world.width/before.world.height-1672/941)<.01);
    if(width>=height){assert.ok(before.world.x<=before.stage.x+.6&&before.world.right>=before.stage.right-.6&&before.world.y<=before.stage.y+.6&&before.world.bottom>=before.stage.bottom-.6,'whole world covers desktop stage');}
    for(const layer of before.layers){assert.ok(Math.abs(layer.width-before.world.width)<.5&&Math.abs(layer.height-before.world.height)<.5);assert.ok(Math.abs(layer.x-before.world.x)<.5&&Math.abs(layer.y-before.world.y)<.5);}
    assert.equal(before.stage.bottom,height);assert.match(before.gradient,/linear-gradient/);assert.equal(before.maskPointer,'none');assert.equal(before.dialogueBackground,'rgba(0, 0, 0, 0)');
    assert.equal(await page.locator('[data-court-stage]').getAttribute('data-dynamic-camera'),'false');assert.equal(before.camera,'none');
    assert.equal(await page.locator('[data-court-stage] span').count(),0,'no floating seat labels');
    const lowerCuts=await page.locator('[data-actor]:not([data-actor="judge"])').evaluateAll(actors=>actors.map(actor=>{
      const r=actor.getBoundingClientRect(),clip=getComputedStyle(actor).clipPath;const ys=clip.slice(8,-1).split(',').map(point=>parseFloat(point.trim().split(/\s+/)[1]));return r.y+r.height*Math.max(...ys)/100;
    }));
    for(const cut of lowerCuts)assert.ok(Math.abs(cut-(before.world.y+600/941*before.world.height))<.6,'legs remain behind the desk occlusion plane');
    assert.ok(Math.abs(before.archive.width-before.actions.width)<.6 && Math.abs(before.archive.x-before.actions.x)<.6,'dialogue and action frame share a baseline/width');
    if(width===1920)assert.ok(height-before.lastAction.bottom>=24&&height-before.lastAction.bottom<=48,'24–48px desktop bottom safety');
    assert.ok(height-before.lastAction.bottom>=11,'bottom safety at every viewport');
    const cdp=await context.newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const documentNode=await cdp.send('DOM.getDocument');const titleNode=await cdp.send('DOM.querySelector',{nodeId:documentNode.root.nodeId,selector:'[data-archive-action] strong'});
    const usedFonts=await cdp.send('CSS.getPlatformFontsForNode',{nodeId:titleNode.nodeId});assert.ok(usedFonts.fonts.some(f=>f.isCustomFont&&/Noto Serif SC/.test(f.familyName)&&f.glyphCount>=2),'real Chinese display glyphs use local font');
    metrics.at(-1).renderedFonts=usedFonts.fonts;
    const bodyNode=await cdp.send('DOM.querySelector',{nodeId:documentNode.root.nodeId,selector:'[data-immersive]>button'});const bodyFonts=await cdp.send('CSS.getPlatformFontsForNode',{nodeId:bodyNode.nodeId});assert.ok(bodyFonts.fonts.some(f=>f.isCustomFont&&/Noto Serif SC/.test(f.familyName)&&f.glyphCount>10),'real body text uses licensed font');metrics.at(-1).bodyFonts=bodyFonts.fonts;await cdp.detach();
    const action=page.locator('[data-action="回应"]');const actionRect=await action.evaluate(rect);await action.hover();assert.deepEqual(await action.evaluate(rect),actionRect,'hover cannot reflow');
    await page.mouse.down();assert.equal(await action.evaluate(e=>e.matches(':active')),true);assert.deepEqual(await action.evaluate(rect),actionRect,'press cannot reflow');await page.screenshot({path:resolve(out,`pressed-${width}x${height}.png`)});await page.mouse.move(2,before.stage.y+2);await page.mouse.up();assert.equal(await page.getByRole('dialog').count(),0,'release outside action cancels click');
    await page.keyboard.press('Tab');await action.focus();assert.notEqual(await action.evaluate(e=>getComputedStyle(e).outlineStyle),'none');await page.screenshot({path:resolve(out,`focus-${width}x${height}.png`)});await button('显示完整对白').focus();
    await actionsInside(width,height);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    for(const control of ['← 返回大厅','庭审笔录','申请结案','菜单'])inside(await button(control).evaluate(rect),width,height,control);
    const headPoints=await page.locator('[data-actor]').evaluateAll(actors=>actors.map(a=>{const r=a.getBoundingClientRect();return {id:a.dataset.actor,x:r.x+r.width/2,y:r.y+r.height*100/1200,bottom:r.y+r.height*420/1200};}));
    for(const head of headPoints){assert.ok(head.x>=0&&head.x<=width&&head.y>=before.stage.y-.5&&head.bottom<before.paper.y,`${head.id} face must remain above dialogue`);}
    const hit=await page.evaluate(y=>document.elementFromPoint(5,y)?.closest('[data-court-controls]')===null,Math.max(before.stage.y+1,before.controls.y-25));assert.equal(hit,true,'gradient does not capture scene pointer');
    await page.screenshot({path:resolve(out,`court-${width}x${height}.png`)});
    await page.locator('[data-action="回应"]').click();await page.locator('#ui-draft').fill('这份陈述用于检查编辑器、草稿以及长文本。'.repeat(30));
    inside(await page.getByRole('dialog').evaluate(rect),width,height,'speech editor');assert.equal(await action.isDisabled(),true,'actual compose state disables main action');assert.equal(await action.getAttribute('aria-pressed'),'true','selected state follows real compose action');await page.screenshot({path:resolve(out,`editor-${width}x${height}.png`)});await page.keyboard.press('Escape');sameCamera(before,await geometry());
    await page.locator('[data-action="异议"]').click();await page.locator('#ui-draft').fill('从单一收入尺度推到整体价值，遗漏了其他前提。');await page.getByRole('button',{name:/^提交异议/}).click();
    await page.locator('[data-court-effect="objectionEffect"]').waitFor();sameCamera(before,await geometry());await page.waitForTimeout(250);await page.screenshot({path:resolve(out,`objection-${width}x${height}.png`)});await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));sameCamera(before,await geometry());
    await page.getByRole('button',{name:/^证物 1/}).click();await button('选作本次附件').click();await page.locator('#ui-draft').fill('材料只用于展示成本比较的适用范围。');assert.equal(await page.locator('[data-court-effect]').count(),0);
    await page.getByRole('button',{name:/^提交异议/}).click();await page.locator('[data-court-effect="presentEffect"]').waitFor();sameCamera(before,await geometry());
    const card=page.getByLabel('正式出示的证物',{exact:true});inside(await card.evaluate(rect),width,height,'evidence card');assert.ok((await card.evaluate(rect)).bottom<=(await geometry()).archive.y+1,'evidence never covers dialogue');await actionsInside(width,height);await page.screenshot({path:resolve(out,`evidence-${width}x${height}.png`)});await button('关闭证物展示').click();
    await page.locator('[data-action="回应"]').click();const longText='长文本必须可以完整显示，并在独立正文区滚动。'.repeat(100);await page.locator('#ui-draft').fill(longText);await page.getByRole('button',{name:/^提交回应/}).click();if(await button('跳过演出').count())await button('跳过演出').evaluateAll(nodes=>nodes.forEach(node=>node.click()));await button('显示完整对白').click();
    const dialogue=button('显示完整对白');assert.equal(await dialogue.locator(':scope > span[aria-hidden=true]').innerText(),longText);assert.equal(await dialogue.evaluate(el=>el.scrollHeight>el.clientHeight),true);await dialogue.focus();await page.keyboard.press('End');await actionsInside(width,height);sameCamera(before,await geometry());await page.screenshot({path:resolve(out,`long-text-${width}x${height}.png`)});
    await button('申请结案').click();inside(await page.getByRole('dialog').evaluate(rect),width,height,'closing confirmation');await page.screenshot({path:resolve(out,`closing-${width}x${height}.png`)});await button('继续庭审').click();await actionsInside(width,height);
    await button('查看案件详情').click();assert.match(await page.getByRole('dialog').innerText(),/我方立场[\s\S]*正方[\s\S]*对席立场[\s\S]*反方[\s\S]*3 次陈述/);await page.keyboard.press('Escape');
    await page.setViewportSize({width:width+9,height:height+5});await ready();assert.equal(await page.locator('[data-camera-world]').evaluate(e=>getComputedStyle(e).transform),'none');await page.setViewportSize({width,height});sameCamera(before,await geometry());
    check(`${width}x${height}: archive frame/width, licensed font rendering, safe bottom, focus/hover/disabled, fixed world/camera, full text and core dialogs`);await context.close();
  }
  if(!production){
    const context=await browser.newContext({viewport:{width:1864,height:922}});page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/dev/court-v3');await ready();const stable=await page.locator('[data-court-world]').evaluate(rect);
    const seen=new Set();for(const identity of ['defense','prosecution','judge'])for(const semantic of ['neutral','question','answer','counter_question','objection','think','pressured','surprised','evidence','relieved','judge_neutral','judge_warning','judge_decision']){
      await page.getByLabel('发言角色').selectOption(identity);await page.getByLabel('语义状态').selectOption(semantic);await ready();const src=await page.locator(`[data-actor="${identity}"] img`).getAttribute('src');
      assert.deepEqual(await page.locator('[data-court-world]').evaluate(rect),stable);assert.equal(await page.locator('[data-camera-world]').evaluate(e=>getComputedStyle(e).transform),'none');
      if(!seen.has(src)){
        seen.add(src);await page.locator('[data-court-stage]').screenshot({path:resolve(out,src.split('/').at(-1).replace('.webp','.png'))});
        await page.setViewportSize({width:1440,height:1000});
        const head=await page.locator(`[data-actor="${identity}"] img`).evaluate(img=>{
          const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);const data=ctx.getImageData(0,100,canvas.width,320).data;
          let left=canvas.width,right=0;for(let y=0;y<320;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>100){left=Math.min(left,x);right=Math.max(right,x);}
          const r=img.getBoundingClientRect();return {left:r.x+left/canvas.width*r.width,right:r.x+(right+1)/canvas.width*r.width};
        });
        assert.ok(head.left>=0&&head.right<=1440,`${src} head/raised gesture clipped: ${JSON.stringify(head)}`);
        await page.setViewportSize({width:1864,height:922});
      }
    }
    assert.equal(seen.size,16);check('All 16 portraits: fixed world/camera across semantic changes, furniture ordering and calibrated local occlusion');await context.close();
  }
  assert.deepEqual(errors,[]);await writeFile(resolve(out,'browser-report.json'),JSON.stringify({checks,metrics,pageErrors:errors},null,2));
}finally{await browser.close();}
