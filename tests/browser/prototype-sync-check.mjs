import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire,registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const {begin,emptyMove}=await import('../../lib/game.ts');
const {chromium}=createRequire(import.meta.url)('D:/College/Hackathon/tmp/court-tools/node_modules/playwright');
const out=resolve('outputs/sync-prototype/browser');await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[],requests=[];let failure;
const pass=s=>{checks.push(s);console.log('PASS '+s)};
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('zhiyou-court-v2')));
const raw=(place,i=0)=>({id:'sync-'+place+'-'+i,title:'隔离回归案例 '+place+' '+i,source:'demo',type:'案例',summary:'仅供传输夹具回归。',relevance:'测试条件比较',excerpt:'我在项目中得到了具体反馈。'});
function card(place,goal){
 const sources=[raw(place),...(place==='forum'?[raw(place,1)]:[])].map(card=>({card,quote:card.excerpt}));
 return {id:'sync-card-'+place,title:'隔离回归 '+place+' 材料',source:'demo',type:place==='forum'?'对照卡':place==='counterexample'?'反例卡':place==='witness'?'证言卡':'资料卡',summary:'仅供隔离回归的已整理材料。',relevance:'测试收录和保留',...(place==='archive'?{}:{investigation:{kind:place==='forum'?'comparison':place==='counterexample'?'counterexample':'testimony',goal,details:place==='forum'?['观点A','依据A','条件A','价值A','观点B','依据B','条件B','价值B','共同点','区别','下一个问题']:['测试条件','测试范围'],sources}})};
}
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const c=await b.newContext({viewport:{width,height}}),g=begin('正方','');
  g.cards=[{...raw('existing'),id:'sync-existing',title:'隔离回归原附件'}];
  const draft={...emptyMove,action:'追问',target:g.claims.find(x=>x.owner==='opponent').id,text:'原庭审草稿需要保留。',cardIds:['sync-existing']};
  await c.addInitScript(s=>{if(!sessionStorage.syncSeed){localStorage.setItem('zhiyou-court-v2',JSON.stringify(s));sessionStorage.syncSeed='1'}},{game:g,draft,view:{screen:'court',hasSession:true,courtSpeaker:'opponent',research:{place:'archive',goal:'旧版手写目标',keywords:'旧版手写关键词',dialog:null}},atEntrance:false});
  await c.route('**/api/investigate',async route=>{
   const data=route.request().postDataJSON();requests.push({width,place:data.place,operation:data.operation,topic:data.topic});
   const result={mode:'demo',place:data.place,query:data.keywords||'隔离测试查询',sources:[raw(data.place),...(data.place==='forum'?[raw(data.place,1)]:[])],cards:[],status:'unprocessed'};
   if(data.operation==='search')return route.fulfill({json:result});
   if(data.operation==='analyze')return route.fulfill({json:{...result,status:'ready',...(data.place==='witness'?{candidates:result.sources,witnessQuestions:{[result.sources[0].id]:['项目中怎样得到反馈？']}}:{cards:[card(data.place,data.goal)]})}});
   if(data.operation==='openWitness')return route.fulfill({json:{source:data.sources[0]}});
   if(data.operation==='reply')return route.fulfill({json:{answer:'隔离回归回答：我在项目中得到了具体反馈。',basis:'source',quotes:[{sourceId:data.sources[0].id,quote:data.sources[0].excerpt}]}});
   if(data.operation==='testimony')return route.fulfill({json:{card:card('witness',data.goal)}});
   return route.fulfill({status:400,json:{error:'未定义的隔离测试请求'}});
  });
  const p=await c.newPage();p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(45000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://localhost:3224',{waitUntil:'domcontentloaded'});await p.locator('[data-court-stage]').waitFor();await p.evaluate(()=>document.fonts.ready);
  const restored=await save(p);assert.equal(restored.investigationWorkspace.archive.queryDrafts[0].keywords,'旧版手写关键词');
  const rejection=await p.request.post('http://localhost:3224/api/debate',{data:{game:{...g,cards:[...g.cards,{...raw('lead'),lead:true}]},action:'回应',target:draft.target,text:'测试未完成的线索不得附证。',cardIds:[raw('lead').id]}});assert.equal(rejection.status(),400);assert.match((await rejection.json()).error,/查证/);
  await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await p.locator('[data-door="investigation"]').click();
  for(const [place,title] of [['archive','研究档案馆'],['counterexample','反例实验室'],['forum','观点交流所'],['witness','证人访谈室']]){
   await p.getByRole('navigation',{name:'调查地点'}).getByRole('button',{name:new RegExp(title)}).click();await p.getByRole('button',{name:'调查此处 →',exact:true}).click();
   if(place==='archive'){assert.equal(await p.locator('#ui-research-keywords').inputValue(),'旧版手写关键词');assert.equal(await p.locator('#ui-research-goal').inputValue(),'旧版手写目标')}
   await p.locator('#ui-research-keywords').fill('手写关键词 '+place);await p.locator('#ui-research-goal').fill('隔离回归目标 '+place);await p.getByRole('button',{name:'开始调查 →',exact:true}).click();
   await p.getByRole('heading',{name:'调查所得',exact:true}).waitFor();
   if(place==='witness'){
    await p.getByRole('button',{name:'开始访谈',exact:true}).click();const message=p.getByRole('textbox',{name:'给证人发消息'});await message.fill('未发送的中文访谈草稿。');await p.getByRole('button',{name:'← 返回调查结果',exact:true}).click();
    await p.getByRole('button',{name:'继续访谈',exact:true}).click();assert.equal(await message.inputValue(),'未发送的中文访谈草稿。');await p.getByRole('button',{name:'发送',exact:true}).click();await p.getByText('隔离回归回答：我在项目中得到了具体反馈。',{exact:true}).waitFor();
    const count=(await save(p)).game.cards.length;await p.getByRole('button',{name:'收录为证言',exact:true}).click();assert.equal((await save(p)).game.cards.length,count);await p.getByRole('button',{name:'确认收录',exact:true}).click();await p.waitForFunction(n=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length===n+1,count);
    await p.screenshot({path:resolve(out,'witness-'+width+'.png'),fullPage:true,animations:'disabled'});await p.getByRole('button',{name:'← 返回调查结果',exact:true}).click();
   }else{
    const count=(await save(p)).game.cards.length;await p.getByRole('button',{name:'收录'+card(place,'').type,exact:true}).click();await p.waitForFunction(n=>JSON.parse(localStorage.getItem('zhiyou-court-v2')).game.cards.length===n+1,count);
    if(place==='forum'){
     assert.equal(await p.getByRole('heading',{name:/观点 [AB]/}).count(),2);await p.locator('#inquiry-question').fill('两个条件有何不同？');await p.getByRole('button',{name:'发送问题',exact:true}).click();await p.getByText('隔离回归回答：我在项目中得到了具体反馈。',{exact:true}).waitFor();
    }
    await p.screenshot({path:resolve(out,place+'-'+width+'.png'),fullPage:true,animations:'disabled'});
   }
   await p.getByRole('button',{name:'返回大厅 →',exact:true}).click();await p.locator('[data-door="investigation"]').click();
  }
  await p.reload({waitUntil:'domcontentloaded'});await p.getByRole('navigation',{name:'调查地点'}).waitFor();const saved=await save(p);assert.equal(saved.game.cards.length,5);assert.equal(saved.draft.text,draft.text);assert.deepEqual(saved.draft.cardIds,draft.cardIds);
  for(const place of ['archive','counterexample','forum','witness']){const area=saved.investigationWorkspace[place];assert.equal(area.queryDrafts.find(d=>d.topic===g.topic&&d.issue===g.issue).keywords,'手写关键词 '+place);assert.ok(area.result)}
  await p.getByRole('button',{name:'← 返回大厅',exact:true}).click();await p.locator('[data-door="court"]').click();await p.locator('[data-action="追问"]').click();assert.equal(await p.locator('#ui-draft').inputValue(),draft.text);assert.ok(await p.getByRole('button',{name:'更换证物（1/1）',exact:true}).isVisible());await p.keyboard.press('Escape');
  pass('legacy migration, 4 places, lead rejection, witness/compare, collection, scoped drafts and court restore '+width+'x'+height+' (successful inquiry transport fixtures)');await c.close();
 }
 assert.deepEqual(errors,[]);
}catch(e){failure=String(e);throw e}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify({checks,errors,requests,failure,fixtureScope:'All successful investigation transports are isolated demo fixtures; lead rejection uses actual local API. No live model/remote Zhihu verification.'},null,2));await b.close()}
