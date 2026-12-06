# Court Prototype Integration Implementation Plan

> **For agentic workers:** Use this plan task-by-task. The current user has authorized local implementation; preserve the original worktree and do not publish the task branch.

**Goal:** 在最新 dev/prototype 上接入已保存的 V3.2 法庭美化，同时保留正式游戏引擎。

**Architecture:** 以 ef92eeb 为基线，只迁移 654089e 相对旧 UI 的增量。场景、档案组件和素材保持原实现；四处重叠组件手动适配 LiveContext、正式请求和现有会话。

**Tech Stack:** Next.js 16、React 19、TypeScript、CSS Modules、Node test、Playwright。

**Spec:** docs/知有异议_git开发手册.md；docs/court-v32-report.md；用户已授权的本地整合任务。

## Global Constraints

- 原法庭分支、判决书工作区和临时资料均保留。
- 任务分支只保留本地，不更新 main 或公共原型分支。
- 不迁移旧演示 reducer/storage，不改正式 API 或引擎数据结构。
- 固定三席机位、本地字体、素材来源和许可保持。
- 不读取用户密钥；浏览器验证使用演示模式和隔离存档。

## Review Focus

- 已恢复或回看的旧消息不得再次触发演出。
- 实际证物的来源和演示标记必须正确。
- 请求失败可重试，等待期间不可重复提交。
- 下一争议、换题开场、结案重试继续调用正式引擎。
- 窄屏、长对白和证物展示不能遮挡必需操作。

### Task 1: 保存阶段成果与创建整合工作区

- [x] 在原法庭工作区运行 UI 测试、展示测试、类型检查和构建。
- [x] 只暂存源码、运行素材、许可证、文档和测试，提交 654089e；保留 outputs、AGENTS 和临时文件。
- [x] 从 origin/dev/prototype 创建 mydev-court-prototype-integration，应用阶段增量，确认四处冲突。

### Task 2: 适配正式业务入口

**Files:** features/ui-skeleton/{CourtView,ActionComposer,ReversalFeedback,UISkeleton}.tsx；CourtLab.tsx。

**Interfaces:** 保留 useSession(mode)、LiveContext、useCourtRequest、applyMove、closeCase、finishOpening、advance。

- [x] 以原型 ActionComposer、ReversalFeedback、UISkeleton 为基础保留业务逻辑，接入 V3.2 展示。
- [x] CourtView 使用正式回合、消息、证物和结案数据，事件仅来自新提交消息。
- [x] 保留正式证物链接、下一争议、重试入口；独立证物按钮打开选证，不提交行动。
- [x] 完整运行现有单元测试、UI 测试、展示测试和类型检查。

### Task 3: 运行验收与本地交付

**Files:** tests/browser/court-live-integration-check.mjs；docs/2026-12-06-court-prototype-integration.md。

- [x] 构建通过，启动独立端口，隔离浏览器完成发言、回看、草稿恢复、调查附证和结案回归。
- [x] 检查桌面与窄屏页面异常、布局和固定机位，保存本地截图。
- [x] 记录实测结果，确认引擎/API/会话相对基线无改动、无未解决冲突。
- [x] 只提交本地任务分支并报告两个提交、目录和预览地址。
