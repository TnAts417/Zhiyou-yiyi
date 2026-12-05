"""Import only reviewed assets. Idempotent hash check; never overwrite different content."""
import hashlib
import json
import shutil
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1])
inventory = json.loads(Path('tmp/visual-check/inventory.json').read_text(encoding='utf-8'))
reviewed = {
 '01案件大厅.png':('case-hall','案件大厅','backgrounds/case-hall.png','background'),
 '02主法庭.png':('courtroom','主法庭','backgrounds/courtroom.png','background'),
 '03调查大厅.png':('investigation-hall','调查大厅','backgrounds/investigation-hall.png','background'),
 '04研究档案馆.png':('archive','研究档案馆','backgrounds/archive.png','background'),
 '05证人访谈室.png':('witness-room','证人访谈室','backgrounds/witness-room.png','background'),
 '06反例陈列馆.png':('counterexample','反例陈列馆','backgrounds/counterexample.png','background'),
 '07观点交流所.png':('forum','观点交流所','backgrounds/forum.png','background'),
 '09认知判决书.png':('verdict-document','认知判决书纸面','backgrounds/verdict-document.png','background'),
 '12证据卡.png':('evidence-paper','证据卡纸面','ui/evidence-paper.png','ui'),
}
characters = '素材v2.0/人物素材/'
for filename, identity, title in [('刘看山_正方.png','defense','刘看山律师'),('刘看山_反方.png','prosecution','刘看山检察官'),('法官.png','judge','刘看山法官')]:
    reviewed[characters+filename]=(identity+'-neutral',title+' · 默认',f'characters/{identity}/neutral.png','character')
for filename, variant, label in [('01_平静聆听.png','listening','平静聆听'),('02_愉快敲槌.png','gavel','愉快敲槌'),('03_惊讶捂嘴.png','surprised','惊讶捂嘴')]:
    reviewed[characters+'法官表情/'+filename]=('judge-'+variant,'刘看山法官 · '+label,f'characters/judge/{variant}.png','character')
for name, label in [('objection','异议'),('press','追问'),('present','举证'),('reversal','认知逆转')]:
    reviewed[name+'.png']=(name,label,'effects/'+name+'.png','effect')

assets = []
hash_targets = {}
for record in inventory:
    source = record['source']
    if source not in reviewed:
        continue
    asset_id, title, target, category = reviewed[source]
    output = Path('public/assets') / target
    existed = output.exists()
    if existed and hashlib.sha256(output.read_bytes()).hexdigest() != record['sha256']:
        raise RuntimeError(f'Refusing conflicting overwrite: {output}')
    if not existed:
        output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / source, output)
    record.update(assetId=asset_id,target=output.as_posix(),type=category,status='existing' if category=='effect' else 'imported',note='保留原始 PNG；法官默认版本由用户明确选择 v2.0' if asset_id=='judge-neutral' else '已核验可用')
    asset = {'id':asset_id,'label':title,'src':'/assets/'+target,'type':category,'width':record['width'],'height':record['height'],'alpha':record['alpha']}
    if category=='character':
        identity, variant = asset_id.split('-',1)
        asset.update(identity=identity,variant=variant,bounds=record['visibleBounds'])
    assets.append(asset)
    hash_targets[record['sha256']] = record

for record in inventory:
    if 'status' in record:
        continue
    if record['sha256'] in hash_targets:
        canonical = hash_targets[record['sha256']]
        record.update(status='duplicate',assetId=canonical['assetId'],target=canonical['target'],type=canonical['type'],note='与重点人物目录文件逐字节相同，仅导入一份；目录正/反方命名不作为业务立场绑定')
    elif record['source'].startswith(characters) and not record.get('alpha'):
        record.update(status='ambiguous',assetId='',target='',type='character-candidate',note='RGB 无 Alpha；律师表情为黑底，检察官表情为白底，不能当作透明立绘，不自动去背；待提供透明版')
    else:
        record.update(status='reference',assetId='',target='',type='reference',note='旧版/参考图或未选定版本，不作为正式运行资源' if record['source']!='17刘看山法官.png' else '与 v2.0 默认图哈希不同；用户明确选择 v2.0，本图不导入')

expressions = {
 '反击':('counterattack','pointing'), '沉思':('thoughtful','folded-arm-hand-on-chin'),
 '羞愧认可':('acknowledging','open-hand-acknowledgement'), '自信陈述':('confident','open-hand-statement'),
 '失落':('downcast','head-lowered-hand-on-chest'), '异议':('objection','pointing'),
 '思考':('thoughtful','hand-on-chin'), '自信':('confident','raised-fist-statement'),
 '震惊':('surprised','open-palms'), '01_平静聆听':('listening','hands-clasped'),
 '02_愉快敲槌':('gavel','raised-gavel'), '03_惊讶捂嘴':('surprised','hand-over-mouth'),
}
for record in inventory:
    source = record['source']
    record['sourceVersion'] = 'v1.0' if source.startswith('素材v1.0/') else 'v2.0-directory' if source.startswith(characters) else 'root-soft-noir'
    identity = ('defense' if '正方' in source or '律师' in source else 'prosecution' if '反方' in source or '检察官' in source else 'judge' if '法官' in source else None)
    if identity:
        emotion, pose = expressions.get(Path(source).stem, ('neutral','standing-default'))
        record.update(identity=identity,expression=emotion,pose=pose)
        if record['status']=='ambiguous':
            record['proposedAssetId']=f'{identity}-{emotion}'
            record['proposedTarget']=f'public/assets/characters/{identity}/{emotion}.png'

# Transparent replacements supplied in the workspace are authoritative runtime assets.
# Keep source metadata/hash intact: these files are derivatives, not byte-identical copies.
for record in inventory:
    if record['status']!='ambiguous' or not record.get('proposedTarget'):
        continue
    output = Path(record['proposedTarget'])
    if not output.is_file():
        continue
    with Image.open(output) as picture:
        if picture.format!='PNG' or picture.mode!='RGBA':
            raise RuntimeError(f'Expected real RGBA PNG: {output}')
        alpha = picture.getchannel('A')
        bounds = alpha.getbbox()
        if not bounds or alpha.getextrema()[0]!=0:
            raise RuntimeError(f'Expected visible content and transparent pixels: {output}')
        runtime = {'format':picture.format,'mode':picture.mode,'width':picture.width,'height':picture.height,'alpha':True,'alphaRange':alpha.getextrema(),'visibleBounds':bounds}
    record.update(status='imported',type='character',assetId=record['proposedAssetId'],target=output.as_posix(),
        targetSha256=hashlib.sha256(output.read_bytes()).hexdigest(),runtimeMetadata=runtime,
        note='原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算')
    assets.append({'id':record['assetId'],'label':('刘看山律师' if record['identity']=='defense' else '刘看山检察官')+' · '+Path(record['source']).stem,
        'src':'/'+output.relative_to('public').as_posix(),'type':'character','width':runtime['width'],'height':runtime['height'],'alpha':True,
        'identity':record['identity'],'variant':record['expression'],'bounds':list(runtime['visibleBounds'])})

Path('lib/visuals').mkdir(parents=True,exist_ok=True)
Path('lib/visuals/assets-data.json').write_text(json.dumps(assets,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
Path('docs/asset-manifest.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
counts = {status:sum(r['status']==status for r in inventory) for status in ['imported','existing','duplicate','ambiguous','reference']}
resolved = sum('runtimeMetadata' in r for r in inventory)
lines = ['# 美术资产映射与核验', '', f"源目录递归路径去重后 {len(inventory)} 张；SHA256 唯一内容 {len({r['sha256'] for r in inventory})} 份。资源接入 {counts['imported']}，已有演出 {counts['existing']}，完全重复 {counts['duplicate']}，待透明版 {counts['ambiguous']}，旧版/参考 {counts['reference']}。运行时索引共 {len(assets)} 项，其中 {resolved} 项采用用户提供的仓库透明版。", '', '源目录只读。根目录扫描与重点目录扫描不重复累计；运行时索引只含仓库 URL，不含外部本机路径。详细 SHA256、字节数、Alpha 范围和有效边界见 [asset-manifest.json](asset-manifest.json)。原始 RGB 元数据保留；透明派生版使用 targetSha256 / runtimeMetadata 单独记录，不能将其误报为与原图逐字节相同。', '', '## 重点人物目录', '', f'素材v2.0/人物素材 原始候选共16张：默认角色3张、法官差分3张已接入；另有 {resolved} 张律师/检察官表情通过仓库RGBA透明版接入，剩余 {counts["ambiguous"]} 张待透明版。原始RGB仍保持原状。根目录两张默认律师/检察官与重点目录哈希相同，仅复制重点目录版本。法官两版哈希不同，用户明确选择重点目录默认图。', '', '人物 identity 按律师/检察官/法官命名，不将文件名正方/反方绑定到游戏立场。画布留白不同，使用当前实际文件的可见边界进行显示锚点修正，不改原图；未提供的表情仍回退 neutral。', '', '## 中英文映射（覆盖所有候选）', '', '| source（相对素材根目录） | assetId | target | type | 源尺寸 | 源Alpha | 状态 | 备注 |', '| --- | --- | --- | --- | --- | --- | --- | --- |']
for r in inventory:
    lines.append(f"| {r['source']} | {r['assetId'] or '—'} | {r['target'] or '—'} | {r['type']} | {r.get('width','?')}×{r.get('height','?')} | {'有，含透明像素' if r.get('transparent') else '无'} | {r['status']} | {r['note']} |")
lines += ['', '## 人物身份、表情、姿势与版本', '', '以下按文件名和实际联系图核验；目录版本不等于自动批准。已接入透明版使用确认后的目标；仅尚未接入候选的拟定路径不会进入运行时索引。', '', '| source | identity | expression | pose | 来源版本 | 英文命名/拟定目标 |', '| --- | --- | --- | --- | --- | --- |']
for r in inventory:
    if 'identity' in r:
        lines.append(f"| {r['source']} | {r['identity']} | {r['expression']} | {r['pose']} | {r['sourceVersion']} | {r.get('proposedTarget') or r.get('target') or '旧版不导入'} |")
lines += ['', '## 缺失/限制', '', '- 未找到独立律师席/检察官席、独立桌面前景、正式 Logo、独立档案纹理，未生成空路径或假素材。', '- 08证物管理界面.png 为界面构图参考，不作为可点击页面；09认知判决书.png 为文书纸面，索引不将其描述为真实房间。', '- 没有裁切、滤镜、重新着色、格式转换或覆盖已有演出文件。背景已有家具，不额外绘制或叠加桌面。', '- 可用场景与中性角色允许在工作台组合；美术尺度和法官差分仍需人工调优，草稿不等于正式配置。', '']
Path('docs/asset-manifest.md').write_text('\n'.join(lines),encoding='utf-8')
print(json.dumps({'scanned':len(inventory),'supplemental':sum(r['source'].startswith(characters) for r in inventory),'counts':counts,'runtimeAssets':len(assets)},ensure_ascii=True))
