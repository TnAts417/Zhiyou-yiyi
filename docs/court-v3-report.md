# 庭审 V3 实施与验收报告

日期：2026-12-06（Asia/Shanghai）。分支：`feat/member4-court-polish`，基础提交 `8d21410`。

工作区：`C:/Users/徐晓楠/.codex/worktrees/member4-court-polish/Zhiyou-yiyi`。
生产预览：<http://localhost:3118/ui>；开发预览：<http://localhost:3017/ui>。

## 实施结果

本分支目标界面是 `/ui` 的 `features/ui-skeleton`。根路由 `/` 为另一套旧 API Demo，本次保留。`D:/College/Hackathon/Zhihu-yiyi` 判决书分支及其未提交修改未改动。工作区原有未跟踪 AGENTS.md 保留。

- 顶部集中案件详情、真实轮次、返回大厅、庭审笔录、申请结案与菜单。移除左侧大标题、专属暗色遮罩、重复论点卡及分散的流程按钮。试玩片段移入菜单，保留内容真实性说明。
- 中央使用新版无桌底图与三张独立桌体，先完成空场景复位再插入原人物。仅三把椅子，无旁听席。法官通过头肩定位、缩放和桌体遮挡形成视觉坐姿，未重绘；律师与检察官固定在各自桌后。席位标签随真实立场变化。
- 底部完整对白可逐字／立即显示、键盘操作和滚动；回应、追问、异议为三种行动，证物为独立辅助入口，窄屏为2×2布局。
- 16帧已有角色图片全部复用并作透明画布、头部锚点归一化。角色身份与立场独立；缺图回退同身份默认帧；常用图片预加载。镜头只变换同一世界层，导航与对白不参与缩放。
- 正式提交后的新消息才触发追问／异议／举证。打开编辑器、选择附件、取消、刷新、回看历史不触发。普通异议不认定成立或自动逆转；卡片正式出示不认定证明力。
- 举证卡展示现有标题、类别、摘要、范围与笔记，可关闭／跳过。现有卡没有 URL／作者，明确标为模拟材料，未编造来源。动态文本未烘焙成图片。
- 认知逆转只读取已有确认事件；恢复未处理结果时显示静态记录，不重复特殊动画。新问题采用独立的柔和反馈，接受后才改题及推进轮次。减少动态效果可用。
- 既有 reducer、存档格式、调查、收录、草稿、附件、观点管理、笔录、结案与判决逻辑保留。

## 实际文件

| 修改／新增 | 用途 |
| --- | --- |
| `features/ui-skeleton/CourtView.tsx` | 布局、正式提交演出生命周期、证物和结案 |
| `features/ui-skeleton/CourtStage.tsx` | 场景合成、排序、预加载与回退 |
| `features/ui-skeleton/court-presentation.ts` | 语义映射、锚点、提交消息去重 |
| `features/ui-skeleton/court-stage.module.css` | 共同世界层、镜头、遮挡和减少动态效果 |
| `features/ui-skeleton/court-layout.module.css` | 导航、对白、行动、证物、认知反馈及响应式 |
| `features/ui-skeleton/UISkeleton.tsx` | 顶部流程、卷宗详情与菜单试玩入口 |
| `features/ui-skeleton/ActionComposer.tsx` | 取消入口演出、直接选证、重复提交锁 |
| `features/ui-skeleton/ReversalFeedback.tsx` | 中立措辞、旧金反馈、静态恢复 |
| `features/ui-skeleton/assets.ts` | 法庭映射切换为新版无桌图 |
| `features/ui-skeleton/court-assets.json` | 21项来源、SHA256、尺寸、Alpha、边界与变换 |
| `public/assets/court-v3/` | 5项场景／参考、16帧人物派生图，合计约9.27 MB |
| `tools/import-court-v3.py` | 确定性校准导入，可复现，不覆盖原图 |
| `features/ui-skeleton/CourtLab.tsx`、`app/dev/court-v3/page.tsx` | 开发校准台，正式构建404 |
| `tests/court-presentation.test.mjs` | 事件、身份回退、资源完整性测试 |
| `tests/browser/court-v3-check.mjs` | 实际 Chrome 回归与截图 |

完整资源对应、尺寸、Alpha、偏移、人物坐标和复位结果见 [court-v3-assets.md](court-v3-assets.md)。原图实际为 `02主法庭新.png`；参考 WebP 是其无损派生。没有假定存在原始 WebP。旧背景保留但已从 `/ui` 法庭映射移除。复用四张现有字效与证据纸面，未引入字体或音效。

## 验证结果

| 命令／检查 | 结果 |
| --- | --- |
| `npm run test:ui` | 43/43通过 |
| `node --experimental-strip-types --test tests/court-presentation.test.mjs` | 3/3通过 |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过，Next 16.5.0 webpack |
| `git diff --check` | 通过 |
| 开发服务 Chrome 回归 | 13组通过，页面错误0 |
| 生产服务 Chrome 回归 | 12组通过，页面错误0，开发校准台404 |
| 独立 lint | 项目未配置，未执行 |
| 远端 AI／知乎失败与重试 | `/ui` 没有远端调用，未验证，不标通过 |

浏览器实际覆盖：真实首次开庭、两种立场、三种行动、取消与快速提交、调查／主动收录／选择附件／正式提交、证物阅读关闭、笔录、草稿暂停恢复与刷新、结案确认和取消、原有自主议题存档、预写逆转与独立深化、全部16帧、图片失败同身份回退、长文本、键盘、减少动态效果、1440×1000／1280×800／390×844／844×390。

```powershell
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3017
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3118 --production
```

Playwright 安装在工作区临时工具目录，项目依赖未改变。测试使用独立浏览器上下文，不覆盖用户存档，也没有发起远端 API 调用。详细结果见 `outputs/court-v3/browser-report.json` 与 `outputs/court-v3/production/browser-report.json`。

## 截图与合成对照

- `outputs/court-v3/court-before.png`：改造前。
- `outputs/court-v3/restored.png`：无人物复位。
- `outputs/court-v3/restoration-comparison.jpg`：新版母版与复位并排对照。
- `outputs/court-v3/production/court-desktop-1440.png`：生产界面。
- `outputs/court-v3/production/court-evidence.png`：正式举证卡。
- `outputs/court-v3/production/court-objection.png`：正式异议演出。
- `outputs/court-v3/production/court-reversal.png`：确认事件的依据与观点变化。
- `outputs/court-v3/production/court-insight.png`：独立问题深化提示。
- `outputs/court-v3/production/court-390x844.png`：窄屏。
- 同目录另有1280、横屏、长文本；开发目录包含角色校准截图。

## P0/P1 与剩余问题

| 项目 | 状态和边界 |
| --- | --- |
| P0 空间、三桌三椅、人物桌后、法官视觉坐姿 | 已实现并检查合成与实际运行截图，未重绘人物 |
| P0 导航、冗余移除、行动与证物辅助入口 | 已实现并回归，未改存档与业务 reducer |
| P0 语义表情、锚点、回退 | 16帧通过共享组件校准；语义不足时中性回退 |
| P1 镜头、追问／异议／举证、逆转与深化 | 已接入现有提交／确认事件，支持跳过与减少动态效果 |
| P1 法官镜头与表情 | 共享接口及校准台已实现；`/ui` 没有结构化法官台词或裁定事件，未伪造自动发言 |
| AI／真实知乎证物 | `/ui` 原有为本地流程，未接通远端；根路由旧 API Demo 保留，未作跨模块迁移，远端错误重试未验收 |
| 法官桌兼容性 | 独立素材并非母版精确抠图，书灯／面板比例有小差异；.413等比缩放校准，不宣称逐像素一致 |
| 声音 | 无可用音频，静音降级 |
| 自主议题新入口 | 大门原有“后续开放”保留；验证了已有自主题存档和状态测试，未宣称从关闭入口创建新案 |
| 窄屏构图 | 优先完整三席，因此上下留白、人物较小；交互和长文仍可使用 |

未提交 commit、未推送或部署。生产预览服务保留在3118端口。
