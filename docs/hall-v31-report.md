# Hall V3.1 实施与运行验收报告

日期：2026-12-06（Asia/Shanghai）。预览：http://127.0.0.1:3220/ 。

后续素材替换：按用户新指令，当前手记背景改为 `D:/College/Zhihu/素材v2.0/手记新.png`（1535×864、RGBA），无损转码为 `public/assets/hall-v31/case-notebook-v2.webp`，原图片与旧 WebP 均保留。纸页原比例同步更新为 1535:864，交互与正文内容不变。新来源记录见 `case-notebook-v2.source.json`；以下主体报告保留 V3.1 初版实施记录。

## Git 与开发基线

工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。实际分支仍为 `mydev-court-prototype-integration`，HEAD `08e3e49`。沿用用户上轮明确确认的目录与分支；没有重新切换、改名、合并或推送。本轮是在上轮未提交 Hall V3.0 修改之上继续实施，工作树同时包含两轮变更，尚未暂存或提交。

开工时核对 Git 状态、团队手册、AGENTS.md 与最近提交，没有发现相对上轮的新提交或额外未提交文件。其他工作区及队友的开门、正式引擎、API、存档格式、庭审场景和人物演出均未改动。本轮使用原有 `useSession` / LiveContext，手记和聚焦状态仅为临时界面状态。

## 实际完成

- 桌面铭牌按原 .17 / .50 / .84 水平建筑锚点扩展。1920×1080 下统一为 380×116px；较窄桌面自动按照左右安全距统一收窄，保持建筑对应关系。没有居中聚拢、贯穿底板或连接线。
- 切角外框为 2.5px 哑光旧黄铜，内框 .8px 灰金；标题 24–32px、状态 14–16px，图标统一 30–41px。中央法庭状态直接融入铭牌，移除原浅色小卡片。
- 旧热点 SVG 描边和亮色几何面完全移除。建筑热区继续用于命中，但始终透明；键盘焦点只在铭牌上显示清晰轮廓。
- 大厅底图亮度 .86，局部同图层恢复原始曝光；240ms 柔和过渡。三处分别调校软遮罩，不添加白、黄或彩色发光面。建筑和铭牌共享同一焦点，110ms 短暂离开缓冲减少两者之间跨越空隙时的闪断。
- 本案手记入口保留在右上角，改为双层边线、切角索引签及真实进度摘要。顶部继续使用原庭审共享字体、图标和纸质场景签。
- 手记主体为真实羊皮纸页，不再使用灰蓝容器包裹两列表格。按案件页眉、当前辩题、调查重点、进度记录和底部操作排版，案件概要保留为可展开正文。
- 手记保留关闭、Esc、原生模态焦点约束、关闭后焦点返回、长文滚动和案前参考往返。打开/关闭采用 220ms / 200ms 透明度与短距离位移，减少动态时立即开关。
- 手记、菜单、笔录或案卷模态打开时，清空大厅聚焦状态并对三个入口设置 inert，不保留业务状态驱动的悬停效果。

## 聚光灯及坐标

`hall-scene.ts` 继续以 1672×941 母版计算 `scale=max(W/1672,H/941)` 与居中偏移；母版和三个曝光图层在同一 world 元素中绝对定位，使用相同 src、尺寸、裁切和位置。自动检查四张图片的实际边界一致。

| 地点 | 遮罩中心 x / y | 软椭圆半径 x / y |
| --- | --- | --- |
| 调查取证 | .16 / .63 | .22 / .40 |
| 法庭 | .50 / .55 | .26 / .49 |
| 证物管理室 | .85 / .64 | .22 / .40 |

遮罩透明度从中心 1，经过 28% 的 .9、64% 的 .35，连续衰减到边缘 0。CSS Mask 只控制原图曝光层的可见性，不绘制边界或染色。切换两个地点时各层独立淡入淡出，不改变镜头。

1920 截图实际像素检查：以三个入口中心附近 5×5 像素做加权 RGB 采样，聚焦调查 / 法庭 / 证物时自身分别增加约 11.30 / 8.01 / 7.83，另两处采样变化均为 0。建筑悬停与对应铭牌悬停的整张截图逐像素相同。详见 `outputs/hall-v31/exposure-pixels.json`；这些是截图样本证据，不作为整幅画面的色度测量。

## 羊皮纸接入与正文适配

原文件：`D:/College/Zhihu/素材v2.0/手记.png`，RGBA，1672×941，2,891,538 字节。附件与目录文件压缩字节不同，本轮采用项目目录中的正式源文件；保留原文件。

新增内部资源：`public/assets/hall-v31/case-notebook.webp`，无损转码，1,711,878 字节。映射键 `notebookPaper`；源 SHA256、尺寸、转换方法及透明边缘记录见同目录 `source.json`。没有生图、重绘、裁切原文件或增加字体。

识别出的 6,419 个彩色残边像素均为 Alpha≤16/255。纸张独立图层通过 SVG Alpha 转换 `a'=clamp(1.067a-.067)` 去除近透明残边；不影响正文，不改变完全不透明纸面。透明区继续真实透明，不带入预览黑底或棋盘格。

桌面纸页保持 1672:941 原比例，文字按原页眉线、正文区和底部操作留白定位。正文区可独立滚动，页眉、关闭按钮与底部操作固定可访问。调查重点较宽，进度记录较窄；长草稿、多个待证问题和案件背景完整保留。

手机竖屏使用 110px 源切片、27px 显示纸边的九宫格，角饰保持自然比例，中部纸纹理延展，正文改为单栏并保持可读字号。底部按钮位于原装饰横线下方。手机横屏继续保持完整原比例纸页，正文滚动。没有通过缩小字号塞入全部内容。

字体仍为已加载的 Archive Serif SC（本地 Noto Serif SC，可变 WOFF2、OFL 1.1），未重复下载。纸页墨色为 #3B3329 / #6C5B47 / #853E35，没有浅纸上的纯白正文或夸张手写字。

## 本轮文件清单

| 文件 | 本轮增量 |
| --- | --- |
| `features/ui-skeleton/CaseHubView.tsx` | 柔边曝光图层、共享聚焦状态、模态阻断、放大铭牌、接入纸页 |
| `features/ui-skeleton/hall-scene.ts` | 软遮罩母版坐标、铭牌尺寸及安全距 |
| `features/ui-skeleton/hub.module.css` | 删除旧几何高亮，曝光反馈、铭牌与索引签样式 |
| `features/ui-skeleton/CaseNotebook.tsx`（新增） | 原生纸页模态、语义阅读分区、开关演出与原功能回调 |
| `features/ui-skeleton/notebook.module.css`（新增） | 羊皮纸布局、九宫格、墨色、正文滚动及响应式 |
| `features/ui-skeleton/UISkeleton.tsx` | 将顶部模态状态传给大厅以清理/阻断热点 |
| `features/ui-skeleton/assets.ts` | 新增 notebookPaper；原背景与门前映射不动 |
| `features/ui-skeleton/archive-ui/ArchivePlaque.tsx` | 双层 SVG 切角边框 |
| `features/ui-skeleton/archive-ui/archive-ui.module.css` | 放大铭牌、统一排版及边框；只改 plaque 相关规则 |
| `public/assets/hall-v31/`（新增） | 羊皮纸 WebP、来源记录 |
| `tests/ui-hall.test.mjs` | 新尺寸、原锚点与连续遮罩单测 |
| `tests/browser/hall-v31-check.mjs`（新增） | 八视口、光照、模态、纸页及长文专项 |
| `tests/browser/hall-v3-check.mjs` | 增加输出目录参数，原单背景断言扩展为每张曝光图层同源检查 |
| `docs/archive-ui-system.md` | 共享铭牌和纸页使用说明 |
| `docs/superpowers/plans/2026-12-06-hall-v31.md`（新增） | 实施计划 |
| `docs/hall-v31-report.md`（本文件） | 运行验收与交付记录 |

## 实际测试结果

| 命令 / 专项 | 本轮结果 |
| --- | --- |
| `npm test` | 78/78 通过 |
| `npm run test:ui` | 48/48 通过，包含在总测试中 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/court-presentation.test.mjs` | 4/4 通过，包含在总测试中 |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过，最终生产构建 |
| `tests/browser/hall-v31-check.mjs` | 12 组通过，页面异常 0 |
| `tests/browser/hall-v3-check.mjs` | 原 18 组通过，页面异常 0 |
| `tests/browser/court-live-integration-check.mjs` | 9 组通过，页面异常 0 |
| `git diff --check` | 通过 |
| 实际截图比较 | 三组建筑/铭牌悬停效果逐像素一致，目标采样提亮、其他两地采样不变 |

浏览器参数为 `--playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://127.0.0.1:3220`；旧大厅专项另传 `--out outputs/hall-v31/regression`，避免覆盖 V3.0 交付截图。使用本机 Chrome、生产服务、隔离存档，没有覆盖用户浏览器数据。

本轮实际检查 1920×1080、1600×900、1440×900、1280×800、1864×922、1440×1000、390×844、844×390。原大厅回归还检查了 1889×940。

覆盖原开门流程、三建筑热点与铭牌、聚焦切换/离开/空隙缓冲、键盘与触屏、模态清理、纸页打开/关闭/焦点返回、未开庭/暂停/结案、双立场、自选案件、待证问题、0/1/3件证物、长草稿、长概要、案前参考往返、草稿与进度刷新恢复。正式庭审回归覆盖失败重试、提交互斥、调查收录、正式附证、推进争议、结案与判决保存。

长文夹具仅存在于隔离浏览器：三个待证段落、三件演示证物、长篇草稿和背景。没有把测试内容加入实际案件或新增业务功能。

验收期间修复了窄桌面铭牌安全距与手机底部按钮压装饰线的问题。没有删除有效业务断言；同源断言由单张图片推广到全部曝光图层，回退模式按实际无建筑热点检查。

## 截图与记录

`outputs/hall-v31/index.html` 为本轮实际截图图库，包含改造前后大厅/手记、三地点聚焦、八种视口、长文首屏及滚动底部。全部为真实运行截图，不是概念图。

- 改造前：`before-hall.png`、`before-notebook.png`。
- 默认：`hall-1920x1080.png` 及其他七种尺寸同名截图。
- 聚焦：`focus-investigation.png`、`focus-court.png`、`focus-evidence-room.png`，对应 `*-building.png` 是建筑悬停对照。
- 手记：`notebook-1920x1080.png` 及其他七种尺寸。
- 长文：`long-notebook-1920x1080.png`、`long-notebook-bottom-1920x1080.png`、`long-notebook-390x844.png`、`long-notebook-bottom-390x844.png`。
- 机器记录：`report.json`、`regression/report.json`、`exposure-pixels.json`、各测试与构建日志；庭审机器报告位于 `outputs/court-live-integration/report.json`。

这些输出沿用项目忽略规则保留在本地，没有强行加入 Git。

## 剩余问题与后续建议

未发现阻断当前演示服务流程的问题。真实线上模型、知乎服务、实体手机、Safari/Firefox 和线上部署没有在本轮验证；手机为 Chrome 触屏模拟。没有请求补充生图或额外 UI 位图。

现有完整中文字体约 11MB 的首载成本仍保留，后续如做发布性能优化，可在独立任务中分片，避免影响本轮已验证的字符覆盖。手机纸页为九宫格单栏适配，与桌面整页构图不同；后续如要求与实体纸张完全同版，可单独制作经确认的竖版纸张素材，但当前不影响阅读和功能。
