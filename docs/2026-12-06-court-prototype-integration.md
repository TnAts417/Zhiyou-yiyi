# V3.2 法庭美化接入正式原型

日期：2026-12-06（Asia/Shanghai）。任务分支：`mydev-court-prototype-integration`。

## 分支与保存方式

- 最新公共原型基线：`ef92eeb`，来自 `origin/dev/prototype`。
- 原法庭分支的阶段保存：`654089e`，位于 `feat/member4-court-polish`，保留其原工作区。
- 新工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。
- 只迁移阶段提交相对旧 UI 的增量，未重放旧 UI V1 的完整历史。四处重叠文件手动适配后形成独立本地提交。
- 遵循团队手册的本地任务分支原则；后续先同步公共进展到任务分支、验证，再按团队约定交付。本次未推送或更新公共分支。

## 整合结果

- 保留 V3 三席场景、16 帧角色、固定机位、档案式对话与行动组件、本地中文字体及许可证。
- `UISkeleton` 保留原型 `useSession(mode)` 和 `LiveContext`，接入庭审 HUD、案卷与结案入口。
- `ActionComposer` 保留正式 `useCourtRequest` / `applyMove`、目标论点选择、失败重试和提交互斥；独立证物按钮只打开选证。
- `CourtView` 使用正式回合、消息、情绪、裁定、推进争议、新题开场重试和结案接口。
- 展示演出只由新增已提交消息触发，恢复历史不重播。推进回合会清理前一轮演出。
- 证物展示优先读取提交时冻结的来源快照，保留原始摘要、作者及链接；演示材料单独标记。
- `ReversalFeedback` 保留正式逆转数据和确认行为，接入 V3.2 视觉。
- 原型 `app/api/`、`lib/`、`types.ts`、`state.ts`、`use-session.ts` 和现有 live 适配文件相对基线无改动。
- 原法庭工作区的临时截图、输出和自动生成文件保留原处，未作为交付源码纳入。新工作区忽略 `outputs/`、`tmp/`。

## 验证证据

| 检查 | 结果 |
| --- | --- |
| 原分支阶段保存前 UI / 展示测试 | 43 / 3 项通过 |
| 原分支类型检查及生产构建 | 通过 |
| 整合版 `pnpm test` | 75 项通过（含新增来源快照测试） |
| 整合版 `pnpm test:ui` | 45 项通过（上述总数的子集） |
| 展示专项 | 4 项通过（上述总数的子集） |
| 最终 `pnpm build`、`pnpm exec tsc --noEmit` | 通过 |
| 最终生产浏览器回归 | 9 组通过，页面异常 0 |

浏览器回归覆盖：正式会话恢复；1440×1000、390×844、844×390 的三席与操作可见性；固定机位；正式 API 提交；注入一次 503 后保留草稿并重试；重复提交只发一个请求；草稿刷新恢复；调查、收录、回庭；独立选证与正式附证分离；推进争议；结案和判决保存。

回归使用隔离浏览器存档和无密钥演示服务。为覆盖推进争议路径，测试夹具在卷宗定义上增加了一项争议；没有改动正式案件定义。真实模型、真实知乎服务和线上部署未在本轮调用。

运行：

```powershell
pnpm test
pnpm test:ui
pnpm build
pnpm exec tsc --noEmit
node tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://127.0.0.1:3216
```

本地预览：<http://127.0.0.1:3216>。新工作区未复制个人 `.env.local`，生产预览以演示模式启动。

本地验收记录（生成物，不提交）：`outputs/court-live-integration/report.json`，同目录保存三种尺寸的法庭、正式附证及判决截图。`docs/court-v3*-report.md` 是原法庭分支的历史设计与验收记录，本报告说明本次正式引擎整合结果。

后续开发请在新工作区继续，避免回到旧演示分支重复开发。原来的判决书／成就工作区保持独立，未纳入本次迁移。
