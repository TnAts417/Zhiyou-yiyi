import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
registerHooks({resolve(specifier,context,next){
  if((context.parentURL?.includes('/lib/visuals/')||context.parentURL?.endsWith('/lib/assets.ts'))&&specifier.startsWith('.')&&!/\.(json|ts)$/.test(specifier))return next(specifier+'.ts',context)
  return next(specifier,context)
}})
const {assets,assetIndex,characterAsset}=await import('../lib/assets.ts')
const {sceneDefaults,sceneSchema,scenePresetSchema,parseScenePresets,exportScenePresets,copySceneDefaults,sceneStorageKey}=await import('../lib/visuals/scene-config.ts')
const manifest=JSON.parse(readFileSync(new URL('../docs/asset-manifest.json',import.meta.url),'utf8'))

test('盘点覆盖重点目录且路径去重；原图及透明派生版分别记录目标哈希',()=>{
  assert.equal(manifest.length,44)
  assert.equal(manifest.filter(item=>item.source.startsWith('素材v2.0/人物素材/')).length,16)
  assert.equal(new Set(manifest.map(item=>item.source.toLowerCase())).size,manifest.length)
  const counts=Object.fromEntries(['imported','existing','duplicate','ambiguous','reference'].map(status=>[status,manifest.filter(item=>item.status===status).length]))
  assert.deepEqual(counts,{imported:25,existing:4,duplicate:2,ambiguous:0,reference:13})
  for(const item of manifest.filter(item=>item.target)){
    const content=readFileSync(new URL('../'+item.target,import.meta.url))
    assert.equal(createHash('sha256').update(content).digest('hex'),item.targetSha256??item.sha256)
  }
  for(const item of manifest.filter(item=>item.status==='ambiguous'))assert.equal(item.alpha,false)
})
test('集中索引只有仓库内有效英文路径，人物透明、无旧版或外部路径',()=>{
  assert.equal(assets.length,29)
  assert.equal(new Set(assets.map(item=>item.id)).size,assets.length)
  for(const asset of assets){
    assert.match(asset.src,/^\/assets\/[a-z0-9/.-]+$/)
    assert.ok(readFileSync(new URL('../public'+asset.src,import.meta.url)).length>0)
    assert.ok(asset.width>0&&asset.height>0)
    if(asset.type==='character'){assert.equal(asset.alpha,true);assert.equal(asset.bounds.length,4)}
  }
  assert.equal(assetIndex['judge-neutral'].src,'/assets/characters/judge/neutral.png')
})
test('角色身份与立场解耦；缺表情回退默认，法官保留实际差分',()=>{
  assert.equal(characterAsset('defense','thoughtful').id,'defense-thoughtful')
  assert.equal(characterAsset('prosecution','confident').id,'prosecution-confident')
  assert.equal(characterAsset('judge','surprised').id,'judge-surprised')
  assert.equal(characterAsset('judge','gavel').id,'judge-gavel')
  assert.equal(characterAsset('judge','missing').id,'judge-neutral')
  assert.equal(characterAsset('defense','missing').id,'defense-neutral')
  assert.equal(characterAsset('prosecution','missing').id,'prosecution-neutral')
})
test('新增十张表情均可按身份解析；索引尺寸和可见边界来自当前透明 PNG',()=>{
  const variants={defense:['confident','thoughtful','downcast','objection','surprised'],prosecution:['counterattack','thoughtful','acknowledging','confident','surprised']}
  for(const [identity,names] of Object.entries(variants))for(const variant of names){
    const asset=characterAsset(identity,variant),record=manifest.find(item=>item.assetId===identity+'-'+variant)
    assert.equal(asset.id,identity+'-'+variant)
    assert.equal(asset.identity,identity)
    assert.equal(record.alpha,false,'original remains RGB in provenance')
    assert.equal(record.runtimeMetadata.mode,'RGBA')
    assert.equal(record.runtimeMetadata.alphaRange[0],0)
    assert.deepEqual(asset.bounds,record.runtimeMetadata.visibleBounds)
    const png=readFileSync(new URL('../public'+asset.src,import.meta.url))
    assert.equal(png[25],6,'actual PNG color type is RGBA')
    assert.equal(asset.width,png.readUInt32BE(16));assert.equal(asset.height,png.readUInt32BE(20))
    assert.ok(asset.bounds[0]>=0&&asset.bounds[1]>=0&&asset.bounds[2]<=asset.width&&asset.bounds[3]<=asset.height)
  }
})
test('八种默认场景通过配置校验，地点 ID 沿用，房间独立布局',()=>{
  assert.equal(Object.keys(sceneDefaults).length,8)
  for(const id of ['archive','witness','counterexample','forum'])assert.ok(sceneDefaults[id])
  for(const scene of Object.values(sceneDefaults))assert.equal(sceneSchema.safeParse(scene).success,true)
  assert.equal(sceneDefaults.courtroom.sprites.length,2)
  assert.equal(sceneDefaults['case-hall'].sprites.length,0)
  assert.equal(sceneDefaults.witness.sprites.length,1)
  const copy=copySceneDefaults();copy.courtroom.sprites[0].xPercent=1
  assert.equal(sceneDefaults.courtroom.sprites[0].xPercent,25)
})
test('版本化 JSON 单场景和全量往返；只使用独立调试存储键',()=>{
  const value=exportScenePresets(Object.values(sceneDefaults))
  assert.deepEqual(parseScenePresets(value).scenes,Object.values(sceneDefaults))
  assert.equal(parseScenePresets(exportScenePresets([sceneDefaults.archive])).scenes.length,1)
  assert.match(sceneStorageKey,/dev\.scene-presets\.v1$/)
  assert.notEqual(sceneStorageKey,'zhiyou-court-v2')
})
test('导入原子拒绝非法版本、资源、URL、范围、重复槽、数量与未知字段',()=>{
  const payload=()=>({schemaVersion:1,scenes:[structuredClone(sceneDefaults.courtroom)]})
  const invalid=[]
  let value=payload();value.schemaVersion=2;invalid.push(value)
  value=payload();value.scenes[0].id='__proto__';invalid.push(value)
  value=payload();value.scenes[0].backgroundAssetId='https://example.com/a.png';invalid.push(value)
  value=payload();value.scenes[0].backgroundAssetId='defense-neutral';invalid.push(value)
  value=payload();value.scenes[0].focalXPercent=101;invalid.push(value)
  value=payload();value.scenes[0].sprites[0].heightPercent=-1;invalid.push(value)
  value=payload();value.scenes[0].sprites[0].assetId='missing';invalid.push(value)
  value=payload();value.scenes[0].sprites.push({...value.scenes[0].sprites[0]});invalid.push(value)
  value=payload();value.scenes.push(value.scenes[0]);invalid.push(value)
  value=payload();value.scenes[0].url='file:///private';invalid.push(value)
  for(const item of invalid)assert.throws(()=>parseScenePresets(JSON.stringify(item)))
  assert.throws(()=>parseScenePresets('broken'))
  assert.throws(()=>parseScenePresets(' '.repeat(100001)))
  assert.equal(scenePresetSchema.safeParse({schemaVersion:1,scenes:[]}).success,false)
  value=payload();value.scenes[0].focalXPercent=NaN;assert.equal(scenePresetSchema.safeParse(value).success,false)
})
