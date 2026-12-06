import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(s.startsWith('.')&&!/\.[a-z]+$/i.test(s))return n(s+'.ts',c);throw e}}});
const workspace=await import('../features/ui-skeleton/investigation-workspace.ts');

test('旧格式调查手写草稿恢复到当前议题/争议的地点工作区，切换争议不串用',()=>{
 const scope={topic:'继续读研是否值得？',issue:'培养条件'};
 const restored=workspace.restoreInvestigationWorkspace(undefined,{place:'forum',goal:'我编辑的比较范围',keywords:'手写 条件比较'},scope);
 assert.deepEqual(workspace.findInvestigationDraft(restored.forum,scope),{...scope,goal:'我编辑的比较范围',keywords:'手写 条件比较'});
 assert.equal(workspace.findInvestigationDraft(restored.forum,{...scope,issue:'其他争议'}),undefined);
});
test('已有新版调查工作区优先，旧全局查询不能覆盖已编辑的地点草稿',()=>{
 const scope={topic:'问题',issue:'范围'};
 const saved={archive:workspace.saveInvestigationDraft(workspace.emptyPlaceWorkspace,scope,{keywords:'新的手写检索词'})};
 const restored=workspace.restoreInvestigationWorkspace(saved,{place:'archive',goal:'旧目标',keywords:'旧关键词'},scope);
 assert.equal(workspace.findInvestigationDraft(restored.archive,scope).keywords,'新的手写检索词');
 assert.deepEqual(workspace.restoreInvestigationWorkspace({}, {place:'forum',goal:'过时目标',keywords:'过时查询'},scope),{});
});
test('空白或损坏的旧调查草稿不创建虚构查询',()=>{
 const scope={topic:'问题'};
 assert.deepEqual(workspace.restoreInvestigationWorkspace(undefined,{place:'forum',goal:'',keywords:''},scope),{});
 assert.deepEqual(workspace.restoreInvestigationWorkspace(undefined,{place:'unknown',keywords:'词'},scope),{});
});
