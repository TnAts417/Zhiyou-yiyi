# Hall V3 案件大厅导航重构报告

日期：2026-12-06（Asia/Shanghai）。实际工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。

## Git 与实施范围

初始提交 `08e3e49`，工作树干净，实际分支 `mydev-court-prototype-integration`。检查发现本地及远端没有 `court-prototype-integration`，已先报告并等待确认；用户随后指定继续使用此目录，因此保留现有任务分支，没有另建、改名、合并、暂存或推送。

主工作区 `D:/College/Hackathon/Zhihu-yiyi` 的队友未提交修改未动。本轮修改保留在本任务工作区，交付时仍未提交。Next.js 自动追加的 AGENTS.md 段落已恢复为任务开始时内容，不纳入交付。

当前集成版游戏实际入口是根路由 `/`，不是历史演示版 `/ui`；沿用现有入口，没有改根路由文件或增加重复路由。`useSession`、LiveContext、正式 API、引擎、状态结构和存档键均沿用现有实现。

## 实施结果

新版主厅全屏等比覆盖顶栏下方，去掉原有巨型假拱框、重复案件标题和均匀灰蓝暗罩。保留新版高挑拱顶、吊灯、石柱、档案区和地面暖光，仅使用轻量上下渐变。

三个入口对应左侧调查拱廊、中央双开门、右侧证物登记柜台。默认只显示轻量切角铭牌；hover/focus 时建筑与铭牌同步显示细旧金轮廓，180ms 反馈。每个入口一个原生按钮、一个键盘停靠点，建筑和牌面共用导航回调；空白墙面、中央天平与地毯不作为入口。大厅入场采用 220ms 纯透明度淡入，减少动态偏好时取消，不移动背景、不增加第二次开门。

顶栏复用庭审的 Archive 字体、色板、徽记、纸质场景签及图标导航。大厅中央为几何居中的「案件大厅」，右侧为「庭审笔录」「菜单」，案卷详情和保存返回大门仍可访问。手机隐藏右侧按钮文案时保留可访问名称。

本案手记为右上角独立紧凑入口，弹层保留案卷与案前材料、当前议题、公开争点、庭审状态、证物数、草稿、待证问题及已记录变化，增加案件概要和下一步建议。建议依次读取结案、草稿、待证、新收录材料、继续庭审等真实状态。支持长文滚动、Escape、关闭和焦点返回。

## 资源映射与来源

| 映射 | 实际资源 | 使用范围 |
| --- | --- | --- |
| `hallInterior`（新增） | `/assets/hall-v3/01案件大厅最最新.webp` | 仅开门后的 CaseHubView 内部主厅 |
| `caseHall`（保留） | `/assets/backgrounds/case-hall.png` | 原 EntranceView 门后预览及开门演出 |
| `titleBackdrop`（保留） | `/assets/backgrounds/archive.png` | 原门前背景 |
| 原门扇、灯光、锁与动画 | 原 EntranceView 和 entrance.module.css | 原流程不变 |

提供的最新源文件实际为 `D:/College/Zhihu/素材v2.0/01案件大厅最最新.png`，PNG、1672×941、1,942,880 字节；本次用 Pillow 无损转码为指定名称的 WebP，1,395,216 字节。逐像素 RGBA 对比完全一致，没有裁切、缩放、绘制或生图。来源与源文件 SHA256 见 `public/assets/hall-v3/source.json`。旧版各 PNG 原图和项目背景未覆盖。

未新增字体下载。继续使用 `public/assets/fonts/archive-serif/archive-serif-sc-variable.woff2`（11,032,352 字节）及原 OFL 1.1 许可和来源记录。Chrome CDP 检查铭牌中文使用自托管字体；七种视口每次独立页面只请求一次该字体。现有 search/gavel/folder/book/menu 图标直接复用，新增铭牌几何边缘为代码内 SVG。

## 坐标与适配

`hall-scene.ts` 用 `s=max(W/1672,H/941)` 和居中偏移计算世界层，背景与建筑热区共用此变换。以下为实际采用的原图归一化区域，左右用紧凑多边形避开石柱，中央矩形只覆盖门扇。

| 入口 | x / y 起点 | 宽 / 高 | 牌面水平锚点 |
| --- | --- | --- | --- |
| 调查取证 | .10 / .45 | .11 / .34 | .17 |
| 法庭 | .43 / .438 | .14 / .325 | .50 |
| 证物管理室 | .787 / .49 | .112 / .312 | .84 |

铭牌初始 y 为原图 .84；为适配较宽屏幕，牌面可在本建筑前方地面略上移，预留底部引导区与安全距。文字独立采用 22–28px 标题、14px 状态，不随世界层放大。背景和建筑热区不会为了牌面安全距而分离移动。

宽度小于 700px、左右锚点被 cover 裁切、或极宽视口地面锚点不可见时，启用三入口列表；390×844 为纵向列表，844×390 为横向列表。背景失败也使用可操作列表及真实状态提示，手记仍然可用。

## 代码清单

| 文件 | 职责 |
| --- | --- |
| `features/ui-skeleton/CaseHubView.tsx` | 新大厅、语义入口、真实状态、手记与失败回退 |
| `features/ui-skeleton/hall-scene.ts` | 母版尺寸、建筑坐标、共同 cover 映射与回退判断 |
| `features/ui-skeleton/hub.module.css` | 大厅、建筑反馈、手记与响应式样式 |
| `features/ui-skeleton/UISkeleton.tsx` | 大厅复用 Archive 主题及庭审顶栏材料，分离场景签与专属操作 |
| `features/ui-skeleton/assets.ts` | 新增内部主厅映射，保留门前旧映射 |
| `features/ui-skeleton/archive-ui/ArchivePlaque.tsx` | 可复用轻量入口铭牌，不持有业务状态 |
| `features/ui-skeleton/archive-ui/archive-ui.module.css` | 新增 plaque variant，复用原字体与色彩变量 |
| `features/ui-skeleton/archive-ui/index.ts` | 导出 ArchivePlaque |
| `public/assets/hall-v3/` | 新 WebP 与 source.json |
| `tests/ui-hall.test.mjs` | cover、建筑位置、安全区与裁切回退单测 |
| `tests/browser/hall-v3-check.mjs` | 隔离存档的七视口、交互、状态及正式流程回归 |
| `docs/archive-ui-system.md` | 更新共享组件使用范围及大厅接口 |
| `docs/superpowers/plans/2026-12-06-hall-v3.md` | 实施计划 |

## 验证

以下均为本轮实际执行结果，未引用历史报告的通过数：

| 命令 / 检查 | 结果 |
| --- | --- |
| `npm test` | 77/77 通过 |
| `npm run test:ui` | 47/47 通过（总测试的子集） |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/court-presentation.test.mjs` | 4/4 通过（总测试的子集） |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过，生产构建 |
| `tests/browser/hall-v3-check.mjs` | 18 组通过，页面异常 0 |
| `tests/browser/court-live-integration-check.mjs` | 9 组通过，页面异常 0 |
| `git diff --check` | 通过 |
| 最新 PNG / WebP 像素比对 | 完全一致 |

浏览器命令参数：`--playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://127.0.0.1:3220`。使用本机 Chrome、隔离浏览器和隔离存档，未读取或覆盖用户浏览器数据。正式 `/api/debate`、`/api/investigate`、`/api/verdict` 以无密钥演示服务运行；没有调用新远端 AI 或知乎服务。

覆盖 1920×1080、1864×922、1889×940、1440×1000、1280×800、390×844、844×390：背景完整覆盖、标题中心误差小于 1px、字体实际加载、牌面边界与引导区不重叠。验证了建筑/牌面导航、空白不误跳转、键盘、触屏、手记焦点与长文、资源失败、原开门自然完成、两立场开庭、自选案件、待证和结案状态、草稿刷新、未收录搜索不增加数量、主动收录同步数量。

正式庭审回归还覆盖提交失败保留草稿、重试成功、重复提交互斥、正式举证、推进争议、结案与判决保存，固定机位及手机布局保持正确。原 `court-v32-check.mjs` / `court-v3-check.mjs` 使用旧 `/ui` 和 `zhiyou-ui-session-v1` 演示存档；遵循本工作区 AGENTS.md，保留这些历史脚本，以正式集成脚本验收当前引擎，未删除历史断言来制造通过结果。

验收中修复：关闭手记的焦点时序、宽屏牌面与引导区的安全距离。测试夹具在 about:blank 读取存储导致的错误也已通过限定 HTTP(S) 初始化修正，没有吞掉页面异常。一次沙箱内构建遇到 .next 生成目录 EPERM，使用授权的本机执行重建后完成验证。

## 实际运行截图

截图保存在 `outputs/hall-v3/`（按现有规则忽略生成物，不强行加入 Git）。

`outputs/hall-v3/index.html` 提供改造前后、七尺寸及交互截图共 18 张的图库；本地生产预览保持在 http://127.0.0.1:3220。

- 改造前：`before-1920x1080.png`、`before-opening.png`。
- 七视口：`hall-1920x1080.png`、`hall-1864x922.png`、`hall-1889x940.png`、`hall-1440x1000.png`、`hall-1280x800.png`、`hall-390x844.png`、`hall-844x390.png`。
- 建筑交互：`hover-investigation.png`、`hover-court.png`、`hover-evidence-room.png`。
- 手记与状态：`notebook.png`、`custom-pending-notebook-mobile.png`、`collected-draft-status.png`、`closed-hall.png`。
- 保留开门：`opening-preserved.png`、`first-hall.png`。
- 图片失败：`image-failure-mobile.png`。
- 机器结果与日志：`report.json`、`browser.log`、`unit-tests.log`、`ui-tests.log`、`court-tests.log`、`build.log`、`types.log`、`court-live.log`。

庭审跨页面回归截图及机器报告仍在 `outputs/court-live-integration/`。

## 输入限制与剩余问题

已读取大厅总 Prompt、court-v32-report.md、archive-ui-system.md 及正式原型整合报告；仓库和所提供目录未发现《大厅导航与本案手记_设计开发报告.md》及“此前修改建议报告”，本条消息没有提供独立的新版大厅概念图文件，因此未声称完成与该图的逐项视觉比对。本轮依据正式背景、总 Prompt 及现有庭审 Archive UI 完成实际构图校准。

真实远端模型、知乎线上搜索、线上部署与实体手机未测试；移动端验证使用 Chrome 的视口与触屏模拟。现有完整字体约 11MB 的首载成本仍保留，未在大厅任务中进行分片。手机因 cover 裁切无法同时呈现三个建筑，使用明确的列表回退，属于适配策略。

没有发现阻断当前演示服务主流程的剩余问题；现有资源足够，不需要补充生图或独立 UI 位图素材。
