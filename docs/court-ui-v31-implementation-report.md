# 《知有异议》庭审 V3.1 实施与验收报告

日期：2026-12-06。工作目录：`D:/College/Hackathon/worktrees/court-prototype-integration`。分支：`court-prototype-integration`。

## 1. 实施范围与 Git 状态

按只读核查后授权的六项 P0 实施：角色联动、证物双模式、逆转与深化来源、请求取消与行动标识、结果模式标识、共用面板及统一演出队列。

工作区保留未提交修改，未提交、未推送，未执行重置或清理。开始时已有的庭前布局 B / V2.1 / V2.2 代码、报告、素材和测试均保留；本次没有重新设计庭前会读、大厅或开门转场。共享导航、字体及对白组件完成相关页面回归。

依据为 `D:/College/Zhihu/知有异议_项目说明_V1.md`（正文 V1.2）及用户提供的 V3.1 报告。设计文档的目标、尺寸建议与真实实现分开核验，没有把文档中的目标当成已有功能。

## 2. 六项 P0 的实际结果

| 功能 | 结果与代码位置 | 验证边界 |
|---|---|---|
| 正反方、发言、角色联动 | `court-identity.ts` 固定左蓝律师正方 / 右红检察官反方；`CourtView.tsx`、`CourtStage.tsx`、`ArchiveDialogue.tsx` 根据当前玩家立场映射控制方、发言方和受挫方 | 正反方恢复、回看、演出均有自动化覆盖；不移动持久站位或摄像机 |
| 回应 / 追问 / 异议 | 继续使用 `ActionComposer.tsx` 与 `/api/debate`；三种行动可无附证或附一件已收录材料；保留原目标校验、空输入和服务失败处理 | 原有六种行动/附证组合由单元测试覆盖，正式浏览器回归调用现有接口 |
| 浏览与选证 | 主证物入口进入 browse；行动内进入 select；`use-session.ts` 暂存候选，确认才写入附件；取消保留原草稿和附件 | 浏览无请求、不创建行动；候选、取消、确认、调查后返回、刷新保存均实际验证 |
| 暂停、取消、去重 | `CourtRequestGuard` 提供会话互斥、AbortController、失效世代；行动 ID 保存在草稿；编辑会产生新 ID；`applyMove` 拒绝重复入账 | 关闭和生成中回大厅后，旧响应不能入账；失败重试沿用 ID；重复提交只发一个请求 |
| 逆转与深化 | `debate.ts` 要求已验证的 change 与实际让步；`applyMove` 保留旧论点和新版本；proposal 保存触发行号；`live-court.ts` 定位实际引文 / 证物来源 | 无版本变化的逆转被拒；「已限定」「已撤回」均可正确触发；逆转不改题，只有接受深化才改题 |
| 模式与演出 | 笔录保存 mode；对白、逆转详情、新题开场和判决显示来源；`court-fx.ts` 从已提交记录构建队列 | 正式接口当前返回「模型演示」，不会标成真实模型；恢复不重播，调试不写庭审 |

接口保持现有主要字段，兼容新增可选 `actionId`、`baseVersion`、`Game.version`、`Line.mode/actionId`、`Proposal.sourceLine`。不匹配的请求版本返回 409；行动回执校验 ID 和版本。

接口仍使用现有无状态架构。请求版本校验比较提交的快照，当前浏览器会话的取消与互斥由守卫完成；没有新增服务端数据库、跨设备锁或持久幂等账本，不将其描述成跨客户端的 exactly-once 保证。

## 3. 面板素材和动态排版

- 原图：`D:/College/Zhihu/素材v2.0/面板.png`。
- 接入：`public/assets/ui/court-action-panel.png`；原样复制，没有修改原图、重画或生成背景。
- 尺寸：1448 × 1086，4:3，RGBA，含透明边缘。原图和接入文件 SHA256 均为 `0AA91D1661E9B83594D58AA39EEB057A149A1B577039B9995C561036EC1C336A`。
- 原图无文字、输入框或固定槽位。检查的正文参考安全区约为 x=100–1348、y=240–880；标题、安全边距和角饰位置再按真实页面校准。
- `court-action.module.css` 使用 `border-image-slice:240 120 200 120 fill`，四边宽度随面板宽度等比计算。角饰和顶部饰件不随正文高度整体拉长，中间纸面和直边容纳动态内容。
- 面板宽度同时受窗口宽、高约束；正文在正常文档流中排版，长内容单独滚动，提交区保留在正文外。没有固定内容槽位、整图 cover 裁切或将控件烘焙进图。
- 长目标通过真实段落自然换行展示，多目标选择器保留键盘操作；长输入使用原生多行 textarea。手机长目标 / 长篇输入、低高度横屏和展开调查提示均验证过可滚动且提交可达。
- 字体继续使用 Archive UI 实际加载的本地 `Archive Serif SC` 及现有回退体系，没有新增字体包。

## 4. 统一演出、触发边界及调试

`CourtFX.tsx` 内的 `useCourtFX` 和 `CourtFXLayer` 共同管理去重、排队、计时、跳过与清理，`court-fx.ts` 负责把真实记录转为事件：

1. 有效提交发起 objection / question；回应没有强制起手动画。
2. 接口成功并写入真实附证快照后，播放 evidence。
3. 展示实际 ruling 与 reply。
4. 已确认逆转且目标论点确实「已限定 / 已撤回」时播放 reversal，突出被击破原话和实质让步，受挫对象为对手。
5. 同次还有真实 pending proposal 时最后展示 deepening，再进入独立决策。接受、保留、搁置继续沿用原业务逻辑。

事件带唯一 ID、发起方、需要时的受影响方、目标 ID、证物 ID、来源模式及笔录行号。跳过只改变表现，不发送请求或写业务结果。历史恢复、浏览证物、收录和候选选中均不构成演出成功事件。

四种演出使用 HTML 文字与 SVG 几何图形，复用现有角色图。固定机位保留，轻微冲击仅作用于可恢复舞台容器。减少动态效果时不震动；追问不闪白；闪白、音效和应用内减少动态可独立设置，闪白与音效默认关闭。提示音为短促合成音，没有添加来源不明的音频。

自动播放配置：追问 750ms、异议 950ms、举证 1100ms、逆转 2000ms；裁定 / 回应后才展示结果。浏览器内双方实测可见时间为追问约 766–774ms、异议约 959–969ms、举证约 1114–1115ms、逆转约 2018–2023ms，使用 DOM 事件时间测量。完整结果见 [时长记录](../outputs/court-ui-v31/fx-timing/report.json)，另验证系统减少动态模式。

开发入口：[本地演出调试](http://localhost:3224/dev/court-fx)。四个按钮明确标注测试，支持手动逐帧核对和排队，不调用真实 AI、不写入庭审笔录。生产构建实际请求该路径返回 **404**，首页返回 **200**。

## 5. 修改文件清单

以下为本轮修改 / 新增；此前庭前工作另行保留，不计作本轮重做：

| 范围 | 文件（相对仓库根目录） |
|---|---|
| 接口、数据与校验 | `app/api/debate/route.ts`、`types.ts`、`lib/game.ts`、`lib/game-input.ts`、`lib/debate.ts`、`lib/debate-prompts.ts` |
| 会话、映射与请求 | `features/ui-skeleton/court-identity.ts`、`court-request-guard.ts`、`use-session.ts`、`live-context.ts`、`live-court-request.ts`、`live-court.ts`、`state.ts` |
| 真实页面与共享对白 | `features/ui-skeleton/ActionComposer.tsx`、`CourtView.tsx`、`CourtStage.tsx`、`court-stage.module.css`、`EvidenceRoomView.tsx`、`InvestigationView.tsx`、`EvidenceSource.tsx`、`EvidenceBook.tsx`、`ReviewViews.tsx`、`ReversalFeedback.tsx`、`UISkeleton.tsx`、`archive-ui/ArchiveDialogue.tsx`、`archive-ui/archive-ui.module.css` |
| 面板、演出与调试 | `features/ui-skeleton/court-action.module.css`、`court-fx.ts`、`CourtFX.tsx`、`court-fx.module.css`、`CourtFXLab.tsx`、`app/dev/court-fx/page.tsx`、`public/assets/ui/court-action-panel.png` |
| 测试 | `tests/court-v31.test.mjs`、`tests/debate.test.mjs`、`tests/ui-v1-reference/state.ts`、`tests/browser/court-live-integration-check.mjs`、`court-ui-v31-check.mjs`、`court-v31-flow-check.mjs`、`court-fx-timing-check.mjs` |
| 交付文档 | 本报告、`docs/superpowers/plans/2026-12-06-court-ui-v31.md` |

参考 reducer 仅增加新事件未处理时返回原状态的兼容分支，原有有效测试断言保留。旧逆转测试补充了新的强制版本变化条件，并增加无 change 时拒绝逆转的回归断言。

## 6. 实际运行、截图与回归记录

开发地址 `http://localhost:3224`，Chrome 无头浏览器；截图均来自实际运行页面。测试材料放在隔离浏览器上下文，测试逆转画面和正式模型演示画面分别标识，没有写入用户正在使用的浏览器存档。

| 检查 | 结果 / 记录 |
|---|---|
| `pnpm test` | 83 项通过，0 失败 |
| `pnpm exec tsc --noEmit` | 通过；生产构建也完成 TypeScript 检查 |
| `pnpm build` | 通过；普通沙箱首次因 EPERM 创建构建目录失败，授权本地完整构建后成功 |
| V3.1 专项浏览器测试 | 11 项，[JSON](../outputs/court-ui-v31/report.json)；7 种尺寸，每种包含三行动 |
| 逆转 / 深化 / 暂停组合流程 | 4 项，[JSON](../outputs/court-ui-v31/flow/report.json)；调用现有正式演示 API |
| 双方四类演出时长与系统减少动态 | 9 项，[JSON](../outputs/court-ui-v31/fx-timing/report.json) |
| 正式会话、调查、附证、结案 | 9 项，[JSON](../outputs/court-live-integration/report.json) |
| 庭前 V2.2 回归 | 16 项，[JSON](../outputs/court-ui-v31/pre-court-regression/report.json) |
| 大厅、共享导航及本案手记回归 | 18 项，[JSON](../outputs/court-ui-v31/hall-regression/report.json) |
| 生产模式入口 | 首页 HTTP 200；`/dev/court-fx` HTTP 404 |
| `git diff --check` | 通过，无空白错误 |

浏览器命令使用：

```powershell
$pw = 'D:/College/Hackathon/tmp/court-tools/node_modules/playwright'
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-ui-v31-check.mjs --playwright $pw
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-v31-flow-check.mjs --playwright $pw
node tests/browser/court-fx-timing-check.mjs --playwright $pw
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --url http://localhost:3224 --playwright $pw
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright $pw --out outputs/court-ui-v31/pre-court-regression
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v3-check.mjs --url http://localhost:3224 --playwright $pw --out outputs/court-ui-v31/hall-regression
```

覆盖 1920×1080、1600×900、1440×900、1280×800、2048×1018、390×844、844×390；正式会话另含 1440×1000。窗口尺寸由 Playwright viewport 明确设置，不把截图像素尺寸推断成用户 CSS viewport。

代表截图：

- [桌面回应面板](../outputs/court-ui-v31/panel-回应-1440x900.png)、[桌面追问面板](../outputs/court-ui-v31/panel-追问-1920x1080.png)、[桌面异议面板](../outputs/court-ui-v31/panel-异议-1440x900.png)。
- [手机长目标 / 长输入与焦点](../outputs/court-ui-v31/panel-追问-390x844.png)、[低高度横屏滚动后的提交区](../outputs/court-ui-v31/panel-追问-844x390.png)。
- [证物浏览](../outputs/court-ui-v31/evidence-browse.png)、[候选选证](../outputs/court-ui-v31/evidence-select-candidate.png)、[附件恢复](../outputs/court-ui-v31/panel-attached.png)、[正式提交证物](../outputs/court-ui-v31/submitted-evidence.png)。
- [测试异议](../outputs/court-ui-v31/fx-objection.png)、[测试追问](../outputs/court-ui-v31/fx-question.png)、[测试举证](../outputs/court-ui-v31/fx-evidence.png)、[测试逆转](../outputs/court-ui-v31/fx-reversal.png)。
- [正式 API 的演示逆转](../outputs/court-ui-v31/flow/confirmed-reversal-demo.png)、[独立深化来源](../outputs/court-ui-v31/flow/deepening-provenance.png)、[接受后新题开场](../outputs/court-ui-v31/flow/accepted-new-opening.png)。

本轮未重新捕获改版前行动面板，不能将前一次庭前截图或测试构图当作本轮行动面板的修改前截图。上述链接均为本轮运行后的实际记录。

## 7. 未验证与后续范围

- **真实外部模型与知乎线上调用未验证**：本地正式接口当前为「模型演示」。传输、来源回执、错误与字段校验有隔离单元测试，但这些不能替代真实服务联调。
- **Windows 原生中文输入法未手工验收**：保留原生 textarea、中文多行、组合事件和编辑路径；自动化中文输入与原有组合事件回归通过，不能据此声称原生 IME 候选窗已实测。
- **扬声器实际听感未验收**：音效默认关闭，设置和资源清理已实现；音量和设备播放仍需人工听验。
- 当前完成的是已授权六项 P0；V3.1 中更完整的笔录视觉重排、归档确认单等 P1/P2 不列为完成，也没有借此重构其他页面。
- 截图和 JSON 位于仓库忽略的 `outputs/`，可本地审阅；需要团队长期保留时，可再按项目交付方式归档这些运行证据。
