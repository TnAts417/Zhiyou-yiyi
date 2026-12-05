# 美术资产映射与核验

源目录递归路径去重后 44 张；SHA256 唯一内容 42 份。资源接入 25，已有演出 4，完全重复 2，待透明版 0，旧版/参考 13。运行时索引共 29 项，其中 10 项采用用户提供的仓库透明版。

源目录只读。根目录扫描与重点目录扫描不重复累计；运行时索引只含仓库 URL，不含外部本机路径。详细 SHA256、字节数、Alpha 范围和有效边界见 [asset-manifest.json](asset-manifest.json)。原始 RGB 元数据保留；透明派生版使用 targetSha256 / runtimeMetadata 单独记录，不能将其误报为与原图逐字节相同。

## 重点人物目录

素材v2.0/人物素材 原始候选共16张：默认角色3张、法官差分3张已接入；另有 10 张律师/检察官表情通过仓库RGBA透明版接入，剩余 0 张待透明版。原始RGB仍保持原状。根目录两张默认律师/检察官与重点目录哈希相同，仅复制重点目录版本。法官两版哈希不同，用户明确选择重点目录默认图。

人物 identity 按律师/检察官/法官命名，不将文件名正方/反方绑定到游戏立场。画布留白不同，使用当前实际文件的可见边界进行显示锚点修正，不改原图；未提供的表情仍回退 neutral。

## 中英文映射（覆盖所有候选）

| source（相对素材根目录） | assetId | target | type | 源尺寸 | 源Alpha | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01案件大厅.png | case-hall | public/assets/backgrounds/case-hall.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 02主法庭.png | courtroom | public/assets/backgrounds/courtroom.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 03调查大厅.png | investigation-hall | public/assets/backgrounds/investigation-hall.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 04研究档案馆.png | archive | public/assets/backgrounds/archive.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 05证人访谈室.png | witness-room | public/assets/backgrounds/witness-room.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 06反例陈列馆.png | counterexample | public/assets/backgrounds/counterexample.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 07观点交流所.png | forum | public/assets/backgrounds/forum.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 08证物管理界面.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 09认知判决书.png | verdict-document | public/assets/backgrounds/verdict-document.png | background | 1672×941 | 无 | imported | 已核验可用 |
| 12证据卡.png | evidence-paper | public/assets/ui/evidence-paper.png | ui | 1448×1086 | 有，含透明像素 | imported | 已核验可用 |
| 15刘看山检察官.png | prosecution-neutral | public/assets/characters/prosecution/neutral.png | character | 1024×1536 | 有，含透明像素 | duplicate | 与重点人物目录文件逐字节相同，仅导入一份；目录正/反方命名不作为业务立场绑定 |
| 16刘看山律师.png | defense-neutral | public/assets/characters/defense/neutral.png | character | 1024×1536 | 有，含透明像素 | duplicate | 与重点人物目录文件逐字节相同，仅导入一份；目录正/反方命名不作为业务立场绑定 |
| 17刘看山法官.png | — | — | reference | 1024×1536 | 有，含透明像素 | reference | 与 v2.0 默认图哈希不同；用户明确选择 v2.0，本图不导入 |
| objection.png | objection | public/assets/effects/objection.png | effect | 1536×1024 | 有，含透明像素 | existing | 已核验可用 |
| present.png | present | public/assets/effects/present.png | effect | 1536×1024 | 有，含透明像素 | existing | 已核验可用 |
| press.png | press | public/assets/effects/press.png | effect | 1536×1024 | 有，含透明像素 | existing | 已核验可用 |
| reversal.png | reversal | public/assets/effects/reversal.png | effect | 1672×941 | 有，含透明像素 | existing | 已核验可用 |
| 参考.jpg | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/律师.png | — | — | reference | 1254×1254 | 有，含透明像素 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/案件大厅.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/检察官.png | — | — | reference | 1254×1254 | 有，含透明像素 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/法庭.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/研究档案馆.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/观点交流所.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/认知判决书.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/证人访谈室.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/证物管理背景.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v1.0/调查大厅.png | — | — | reference | 1672×941 | 无 | reference | 旧版/参考图或未选定版本，不作为正式运行资源 |
| 素材v2.0/人物素材/刘看山_反方.png | prosecution-neutral | public/assets/characters/prosecution/neutral.png | character | 1024×1536 | 有，含透明像素 | imported | 已核验可用 |
| 素材v2.0/人物素材/刘看山_正方.png | defense-neutral | public/assets/characters/defense/neutral.png | character | 1024×1536 | 有，含透明像素 | imported | 已核验可用 |
| 素材v2.0/人物素材/反方表情/反击.png | prosecution-counterattack | public/assets/characters/prosecution/counterattack.png | character | 1122×1402 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/反方表情/沉思.png | prosecution-thoughtful | public/assets/characters/prosecution/thoughtful.png | character | 1122×1402 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/反方表情/羞愧认可.png | prosecution-acknowledging | public/assets/characters/prosecution/acknowledging.png | character | 1122×1402 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/反方表情/自信陈述.png | prosecution-confident | public/assets/characters/prosecution/confident.png | character | 1122×1402 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/反方表情/震惊.png | prosecution-surprised | public/assets/characters/prosecution/surprised.png | character | 1122×1402 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/正方表情/失落.png | defense-downcast | public/assets/characters/defense/downcast.png | character | 1086×1448 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/正方表情/异议.png | defense-objection | public/assets/characters/defense/objection.png | character | 1086×1448 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/正方表情/思考.png | defense-thoughtful | public/assets/characters/defense/thoughtful.png | character | 1086×1448 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/正方表情/自信.png | defense-confident | public/assets/characters/defense/confident.png | character | 1086×1448 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/正方表情/震惊.png | defense-surprised | public/assets/characters/defense/surprised.png | character | 1086×1448 | 无 | imported | 原始 RGB 保留；已接入用户提供的仓库 RGBA 透明版，未改动图片；运行时尺寸与边界从当前文件重新计算 |
| 素材v2.0/人物素材/法官.png | judge-neutral | public/assets/characters/judge/neutral.png | character | 1024×1536 | 有，含透明像素 | imported | 保留原始 PNG；法官默认版本由用户明确选择 v2.0 |
| 素材v2.0/人物素材/法官表情/01_平静聆听.png | judge-listening | public/assets/characters/judge/listening.png | character | 512×1024 | 有，含透明像素 | imported | 已核验可用 |
| 素材v2.0/人物素材/法官表情/02_愉快敲槌.png | judge-gavel | public/assets/characters/judge/gavel.png | character | 512×1024 | 有，含透明像素 | imported | 已核验可用 |
| 素材v2.0/人物素材/法官表情/03_惊讶捂嘴.png | judge-surprised | public/assets/characters/judge/surprised.png | character | 512×1024 | 有，含透明像素 | imported | 已核验可用 |

## 人物身份、表情、姿势与版本

以下按文件名和实际联系图核验；目录版本不等于自动批准。已接入透明版使用确认后的目标；仅尚未接入候选的拟定路径不会进入运行时索引。

| source | identity | expression | pose | 来源版本 | 英文命名/拟定目标 |
| --- | --- | --- | --- | --- | --- |
| 15刘看山检察官.png | prosecution | neutral | standing-default | root-soft-noir | public/assets/characters/prosecution/neutral.png |
| 16刘看山律师.png | defense | neutral | standing-default | root-soft-noir | public/assets/characters/defense/neutral.png |
| 17刘看山法官.png | judge | neutral | standing-default | root-soft-noir | 旧版不导入 |
| 素材v1.0/律师.png | defense | neutral | standing-default | v1.0 | 旧版不导入 |
| 素材v1.0/检察官.png | prosecution | neutral | standing-default | v1.0 | 旧版不导入 |
| 素材v2.0/人物素材/刘看山_反方.png | prosecution | neutral | standing-default | v2.0-directory | public/assets/characters/prosecution/neutral.png |
| 素材v2.0/人物素材/刘看山_正方.png | defense | neutral | standing-default | v2.0-directory | public/assets/characters/defense/neutral.png |
| 素材v2.0/人物素材/反方表情/反击.png | prosecution | counterattack | pointing | v2.0-directory | public/assets/characters/prosecution/counterattack.png |
| 素材v2.0/人物素材/反方表情/沉思.png | prosecution | thoughtful | folded-arm-hand-on-chin | v2.0-directory | public/assets/characters/prosecution/thoughtful.png |
| 素材v2.0/人物素材/反方表情/羞愧认可.png | prosecution | acknowledging | open-hand-acknowledgement | v2.0-directory | public/assets/characters/prosecution/acknowledging.png |
| 素材v2.0/人物素材/反方表情/自信陈述.png | prosecution | confident | open-hand-statement | v2.0-directory | public/assets/characters/prosecution/confident.png |
| 素材v2.0/人物素材/反方表情/震惊.png | prosecution | surprised | open-palms | v2.0-directory | public/assets/characters/prosecution/surprised.png |
| 素材v2.0/人物素材/正方表情/失落.png | defense | downcast | head-lowered-hand-on-chest | v2.0-directory | public/assets/characters/defense/downcast.png |
| 素材v2.0/人物素材/正方表情/异议.png | defense | objection | pointing | v2.0-directory | public/assets/characters/defense/objection.png |
| 素材v2.0/人物素材/正方表情/思考.png | defense | thoughtful | hand-on-chin | v2.0-directory | public/assets/characters/defense/thoughtful.png |
| 素材v2.0/人物素材/正方表情/自信.png | defense | confident | raised-fist-statement | v2.0-directory | public/assets/characters/defense/confident.png |
| 素材v2.0/人物素材/正方表情/震惊.png | defense | surprised | open-palms | v2.0-directory | public/assets/characters/defense/surprised.png |
| 素材v2.0/人物素材/法官.png | judge | neutral | standing-default | v2.0-directory | public/assets/characters/judge/neutral.png |
| 素材v2.0/人物素材/法官表情/01_平静聆听.png | judge | listening | hands-clasped | v2.0-directory | public/assets/characters/judge/listening.png |
| 素材v2.0/人物素材/法官表情/02_愉快敲槌.png | judge | gavel | raised-gavel | v2.0-directory | public/assets/characters/judge/gavel.png |
| 素材v2.0/人物素材/法官表情/03_惊讶捂嘴.png | judge | surprised | hand-over-mouth | v2.0-directory | public/assets/characters/judge/surprised.png |

## 缺失/限制

- 未找到独立律师席/检察官席、独立桌面前景、正式 Logo、独立档案纹理，未生成空路径或假素材。
- 08证物管理界面.png 为界面构图参考，不作为可点击页面；09认知判决书.png 为文书纸面，索引不将其描述为真实房间。
- 没有裁切、滤镜、重新着色、格式转换或覆盖已有演出文件。背景已有家具，不额外绘制或叠加桌面。
- 可用场景与中性角色允许在工作台组合；美术尺度和法官差分仍需人工调优，草稿不等于正式配置。
