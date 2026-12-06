# Pre-Court Layout B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 将庭前会读改为方案 B 的横向案卷，保持正式会话和立场映射。

**Architecture:** StanceView 独立使用纸页 CSS 模块。UISkeleton 将 stance 纳入现有 Archive UI 共享顶栏；纸页素材原样复制，CSS 九宫格边框与中央纹理分离以避开内置横线。原生 radio、textarea 与现有 dispatch 保留。

**Tech Stack:** React 19、Next.js 16、CSS Modules、现有 Archive Serif SC、Playwright。

**Spec:** `D:/College/Zhihu/知有异议_庭前会读与立场选择界面修改建议报告_v2.md`，用户指定方案 B、`mydev-court-prototype-integration` 分支和 `D:/College/Zhihu/素材v2.0/手记新.png`。

## Global Constraints

- 所有案件名称、正反方内容、说明及状态由真实数据渲染。
- 不改写存档格式、AI/证据接口或庭审业务。
- 选填手记不阻止开庭；无默认立场；双方视觉权重一致。
- 原图不覆盖，不生成新图；减少动态效果设置下禁用纸页位移。
- 用户已授权直接修改，当前会话实施，不另设审批环节。

## Review Focus

- 长案件名、辩题、说明、个人情况：完整换行，正文滚动，开庭仍可达。
- 390×844 与 844×390：单栏重排，不横溢，不缩小整张桌面图。
- 键盘与触屏：真实单选、方向键、可见焦点、整张签可点击。
- 返回/刷新与重复开庭：保留既有草稿，双击只进入一次正式会话。
- 共享顶栏、手记与庭审：回归现有入口、字体和会话逻辑。

## Design

- 颜色：墨褐 #3B3329、次级墨褐 #655640、灰蓝 #293842、暗朱红 #713B38、旧金 #B99A60。
- 字体：现有 Archive Serif SC 负责纸页标题与正文；辅助文字沿用共享字体。
- 结构：共享顶栏 / 案件名与完整辩题 / 对等双立场 / 2 行选填手记 / 固定可达的开庭操作。
- 以提供的羊皮纸边框为主要视觉特征；不增加角色、重复印章、装饰编号或现代白色表单面板。

### Task 1: 横向庭前案卷

**Files:** Modify `features/ui-skeleton/CaseViews.tsx`, `features/ui-skeleton/UISkeleton.tsx`; create `features/ui-skeleton/pre-court.module.css`, `public/assets/ui/pre-court-paper.png`.

**Interfaces:** Consumes `ViewProps`、`SkeletonEvent`、ArchiveIcon；produces unchanged `StanceView(ViewProps)`。

- [x] 复制原图，分离中央无横线纹理与可伸缩边框。
- [x] 重排 DOM，复用共享导航、真实 radio 和 textarea；开庭本地防重复。
- [x] 实现响应式、独立键盘焦点、未选择/可开庭/入庭中状态和减少动态效果。
- [x] 浏览器验证长内容、六个目标尺寸与键盘/触屏。

### Task 2: 回归与交付证据

**Files:** Create `tests/browser/pre-court-check.mjs`, `docs/pre-court-layout-b-report.md`; update `tests/browser/hall-v3-check.mjs` 中因文案变化而过时的选择器。

**Interfaces:** Uses official session save fixture `zhiyou-court-v2`; verifies DOM, persisted game.side/game.initial, no duplicate start, no early API calls。

- [x] 编写并运行定向浏览器检查，保存默认、双方选中、长手记及窄屏截图。
- [x] 执行 `pnpm test`、`pnpm build`、大厅与正式庭审整合回归。
- [x] 检查 diff 和分支，记录真实命令、结果及限制；不推送公共分支。
