# 庭审 V3 真实资源映射与复位验收

原始素材目录：`D:/College/Zhihu/素材v2.0`。原图保留，未调用生图。交付目录实际只有 `02主法庭新.png`；`reference.webp` 为该图的无损 WebP 派生参考，不是假定存在的原始 WebP。

## CT 编号对应

| 规范语义 | 真实交付文件 | 运行派生路径 | 原图尺寸 / Alpha | 可见边界（原 Alpha / >32） | 变换 |
| --- | --- | --- | --- | --- | --- |
| CT00 参考母版 | `02主法庭新.png` | `/assets/court-v3/reference.webp` | [1672, 941] / False | [0, 0, 1672, 941] / [0, 0, 1672, 941] | `{"scale": 1, "offset": [0, 0]}` |
| CT01 无桌底图 | `CT03.png` | `/assets/court-v3/background.webp` | [1672, 941] / False | [0, 0, 1672, 941] / [0, 0, 1672, 941] | `{"scale": 1, "offset": [0, 0]}` |
| CT02 法官桌 | `法官桌子.png` | `/assets/court-v3/judge-desk.webp` | [1672, 941] / True | [0, 50, 1668, 941] / [73, 310, 1600, 817] | `{"crop": [73, 310, 1600, 817], "scale": 0.413, "offset": [521, 319], "alphaNoiseThreshold": 16}` |
| CT03 左律师桌 | `CT01_left_counsel_desk.png` | `/assets/court-v3/left-desk.webp` | [1672, 941] / True | [64, 432, 485, 729] / [64, 434, 483, 727] | `{"scale": 1, "offset": [0, 0]}` |
| CT04 右检察官桌 | `CT02_right_prosecutor_desk.png` | `/assets/court-v3/right-desk.webp` | [1672, 941] / True | [1201, 431, 1615, 729] / [1204, 433, 1613, 726] | `{"scale": 1, "offset": [0, 0]}` |

所有派生场景图层为 1672×941。同一世界层统一 contain 等比缩放；镜头只变换世界层，对话、导航、行动栏均不参与。CT00 只用于对照，不与桌体一起渲染。旧 `public/assets/backgrounds/courtroom.png` 保留但已从 `/ui` 的法庭素材映射移除。

## 无人物复位

- `outputs/court-v3/restored.png`：CT01 + CT02–CT04，无人物。
- `outputs/court-v3/restoration-comparison.jpg`：左为新版母版，右为实际复位。
- 已视觉检查：中央椅与左右各一椅，无旁听席；左右桌全画布定位，台阶及建筑连续；无旧桌重影和重复道具。
- 法官桌原图存在 Alpha <16 的离散尘点；仅派生图清除这些像素后裁出 (73,310)–(1600,817)，以 .413 统一缩放，放置 (521,319)，底部约 y528 对齐高台。
- 独立法官桌并非 CT00 的精确抠图：书灯和面板比例略有差异。已使用同批新素材完成连续合成；不宣称逐像素一致，也未拉伸或生成替代家具。

## 人物锚点与遮挡

| 身份 | 头部中心 X | 头顶 Y | 可见全身高度 | 层级 | 遮挡 |
| --- | --- | --- | --- | --- | --- |
| 律师 | 210 | 278 | 440 | 5 | 左桌层 6 遮挡下半身 |
| 检察官 | 1460 | 278 | 440 | 5 | 右桌层 6 遮挡下半身 |
| 法官 | 836 | 205 | 300 | 2 | 法官桌层 3，额外下部安全裁切，腿脚不可见 |

坐标单位为母版像素。先复位空场景，再接入原立绘；法官仅定位、缩放、遮挡形成视觉坐姿。16 帧均以 Alpha >32 可见边界裁切、头部区域中心归一到 X550、头顶 Y100、全身可见高1000，写入 1100×1200 透明派生画布。原立绘、姿态、表情内容不变。

## 已有立绘复用清单

| ID | 原图尺寸 | Alpha | 原始可见边界 >32 | 派生路径 |
| --- | --- | --- | --- | --- |
| defense-confident | [1086, 1448] | True | [118, 131, 972, 1408] | `/assets/court-v3/defense-confident.webp` |
| defense-downcast | [1086, 1448] | True | [143, 134, 871, 1414] | `/assets/court-v3/defense-downcast.webp` |
| defense-neutral | [1024, 1536] | True | [99, 156, 861, 1496] | `/assets/court-v3/defense-neutral.webp` |
| defense-objection | [1086, 1448] | True | [61, 111, 1048, 1410] | `/assets/court-v3/defense-objection.webp` |
| defense-surprised | [1086, 1448] | True | [110, 84, 942, 1410] | `/assets/court-v3/defense-surprised.webp` |
| defense-thoughtful | [1086, 1448] | True | [134, 124, 869, 1415] | `/assets/court-v3/defense-thoughtful.webp` |
| prosecution-acknowledging | [1122, 1402] | True | [118, 35, 884, 1369] | `/assets/court-v3/prosecution-acknowledging.webp` |
| prosecution-confident | [1122, 1402] | True | [108, 43, 883, 1360] | `/assets/court-v3/prosecution-confident.webp` |
| prosecution-counterattack | [1122, 1402] | True | [171, 40, 1026, 1373] | `/assets/court-v3/prosecution-counterattack.webp` |
| prosecution-neutral | [1024, 1536] | True | [157, 140, 826, 1496] | `/assets/court-v3/prosecution-neutral.webp` |
| prosecution-surprised | [1122, 1402] | True | [132, 50, 906, 1381] | `/assets/court-v3/prosecution-surprised.webp` |
| prosecution-thoughtful | [1122, 1402] | True | [221, 42, 861, 1379] | `/assets/court-v3/prosecution-thoughtful.webp` |
| judge-gavel | [512, 1024] | True | [129, 281, 381, 743] | `/assets/court-v3/judge-gavel.webp` |
| judge-listening | [512, 1024] | True | [145, 281, 366, 742] | `/assets/court-v3/judge-listening.webp` |
| judge-neutral | [1024, 1536] | True | [178, 120, 842, 1498] | `/assets/court-v3/judge-neutral.webp` |
| judge-surprised | [512, 1024] | True | [138, 281, 374, 742] | `/assets/court-v3/judge-surprised.webp` |

完整来源绝对路径、SHA256、原图完整 Alpha 边界、派生变换、版本均见 `features/ui-skeleton/court-assets.json`。

## 特效与纸面

复用 `public/assets/effects/{press,objection,present,reversal}.png`、`public/assets/ui/evidence-paper.png`；动态证物标题、类型、摘要和适用范围来自已有状态，不烘焙进图片。现有 `/ui` 证物没有 URL / 作者字段，保留模拟材料标识，不编造来源。素材库未发现音频文件，本次静音降级，不引入外部音效或字体。

## 可复现命令

```powershell
python tools/import-court-v3.py --source "D:/College/Zhihu/素材v2.0"
```

仅覆写本工具生成的 `court-v3` 派生文件，不覆写原图。开发校准台 `/dev/court-v3` 可逐角色与语义检查，生产环境返回404。