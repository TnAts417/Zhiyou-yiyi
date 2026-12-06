# 《知有异议》Investigation V2.0 实施报告

日期：2026-12-07（Asia/Shanghai）。实施工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`，分支：`court-prototype-integration`。

---

## 1. 交付概览

本轮在 V1.1 重构基础上完成调查取证主界面与「准备调查」申请单的统一精修，严格遵循《知有异议》Soft Noir V4.2 视觉规范与 Archive UI 共享组件体系，不重新生成场景背景、不改动既有业务契约，保留全部队友未提交成果：

- **主界面安全边距与重心重组**：建立统一安全留白（1920×1080 实测左/右边距均为 `96px`，底边距 `56px`），形成左侧「场景标题 + 四地点导航 + 返回大厅」纵列与右侧放大版「调查手记」的稳定构图，中央保持开阔的场景空间。
- **左上标题区去重与提权**：移除与顶部 HUD 重复的「调查取证 ·」前缀，动态显示真实庭审状态（如 `庭审已暂停` / `尚未开庭` / `只读档案`）；地点主标题与功能说明统一采用 `Archive Serif SC` 并与下方地点导航严格左对齐（实测 `heading.x = nav.x = 96px`）。
- **四地点导航升级**：宽度增至 `353px`（1920×1080），四项采用统一复古深灰蓝/旧黄铜卡片语言，明确区分未选中态、悬停态与档案灰蓝+旧黄铜双框选中态（含菱形位置标记）；修复了旧全局 `.root button:hover` 覆盖激活项底色的问题；「返回大厅」独立分隔在导航下方，与第五个地点视觉隔离。
- **放大调查手记与层级重排**：在保留现有 `手记新.png`（`/assets/hall-v31/case-notebook-v2.webp`）保角九宫格羊皮纸材质的前提下，1920×1080 实测手记尺寸放大至 `870×540px`（宽增约 15%、高增约 20%+）；手记页眉改为 `案卷 XX` 消除三处地点名重复；强化暗朱红侧线批注的「待证问题」优先级；「建议调查地点」拆分为独立引导区块（含突出地点名、理由与条件显示的「切换至…… →」按钮）；「查看上次结果」与「调查此处」统一为等高（`52px`）、同双层边框与同 `Archive Serif SC` 字体的按钮组。
- **准备调查切换为证据卡背景**：正式替换为项目已有空白证据卡 `/assets/ui/evidence-paper.png`，重构为复古「调查申请单」，统一表单控件、自定义下拉箭头、无拖拽柄的纸色输入域、内联「AI 辅助拟定」（含非静默覆盖确认条）、复古索引签「建议检索词」与等高底部操作组。

---

## 2. 实际修改与新增文件清单

### 修改的现有文件
- `features/ui-skeleton/InvestigationView.tsx`：主界面左栏重组、标题去重、调查手记四段层级与建议地点引导块、证据卡准备调查弹层及首帧同步绘制预加载。
- `features/ui-skeleton/investigation.module.css`：统一安全边距、左侧导航与激活悬停样式、放大调查手记、统一纸质双框按钮、证据卡 4:3 比例与保角九宫格响应式适配。
- `features/ui-skeleton/UISkeleton.tsx`：将 `investigation` 纳入 `archivalScreen` 复用共享 `ArchivalHud`。
- `features/ui-skeleton/court-layout.module.css`：共享 HUD 证物计数角标与调查端窄屏适配。
- `features/ui-skeleton/archive-ui/ArchiveIcon.tsx`、`archive-ui.module.css`、`index.ts`：补充同规格 24 单位线框图标 `interview` / `exchange` 并导出 `ArchivalHud`。

### 新增文件
- `features/ui-skeleton/archive-ui/ArchivalHud.tsx`：庭审、大厅、庭前会读与调查取证共用的顶部 HUD 组件。
- `tests/browser/investigation-v20-check.mjs`：V2.0 全分辨率与交互状态 Playwright 验收脚本。
- `docs/investigation-v20-report.md`：本实施报告。

### 复用的既有美术资源（未修改、未重绘、未重生图）
- 四个调查场景背景：`/assets/backgrounds/archive.png`、`/assets/backgrounds/witness-room.png`、`/assets/backgrounds/counterexample.png`、`/assets/backgrounds/forum.png`。
- 调查手记纸质底板：`/assets/hall-v31/case-notebook-v2.webp`（`1535×864`，RGBA，来源 `手记新.png`）。
- 准备调查证据卡背景：`/assets/ui/evidence-paper.png`（`1448×1086`，RGBA，精确 `4:3` 比例）。
- 本地衬线字体：`/assets/fonts/archive-serif/archive-serif-sc-variable.woff2`（`Archive Serif SC`）。

---

## 3. 证据卡背景资源接入与比例适配说明

- **源文件核验**：`public/assets/ui/evidence-paper.png` 为 `1448×1086` RGBA 空白证据卡（Alpha 通道 `0–255`，实际有效绘制区 `(12, 19)–(1432, 1070)`），外褐边位于 `22–35px`，内双细线位于 `35–53px`，四角内凹弧饰止于 `95px`，中心区域完全无横线与文字。
- **桌面端等比呈现**：`width: min(1000px, calc(100vw - 48px), calc((100dvh - 44px) * 1448 / 1086)); aspect-ratio: 1448 / 1086;`，在 `1920×1080`、`1600×900`、`1440×900`、`1280×800` 下均保持精确 `1000×750`（4:3）无拉伸绘制，并通过同步 `<img>` 与进入调查页预加载确保首帧完整显影。
- **内容安全区**：`padding: clamp(36px, 6.8%, 62px) clamp(42px, 7.6%, 76px) clamp(34px, 6.6%, 60px)`，实测页眉、关闭按钮、正文与底部按钮距卡片边缘均保持 `60–76px` 安全内缩，彻底避开外框与四角装饰弧。
- **小屏与短横屏九宫格回退**：`@media (max-width: 720px)` 与 `@media (max-height: 580px) and (min-width: 701px)` 自动切换至 `border-image: url('/assets/ui/evidence-paper.png') 108 fill / 30px stretch`，完整保留四角弧饰并释放纵向可读空间，同时正文区独立滚动、水平溢出实测恒为 `0`。

---

## 4. 对手论点选择与待检验论点职责说明

核查 `InvestigationView.tsx` 业务契约后确认两者承担不同职责：
- `#investigation-claim`（选择对手论点）：绑定庭审对手论点 ID（`selectedClaim`），用于将反例结果与真实对方主张建立 `scope.target.id` 关联，同时提供「自己填写」选项。
- `#ui-research-goal`（待检验论点）：允许玩家在保留原句或改写表述之间自由编辑（改写后自动转为 `manual:...` 目标），提交实际反例检验范围。

因此保留两项业务字段，并通过更清晰的档案式副说明（`从庭审记录中选取原始论点，或选「自己填写」` / `可保留所选原句，或按调查目的调整表述`）明确操作顺序，未改动任何后端接口或数据契约。

---

## 5. 字体、颜色与 Archive UI 共享组件复用说明

- **字体统一**：调查主界面、调查手记、准备调查表单、输入框、下拉框、建议检索词及所有按钮全部继承 `var(--archive-display)` / `var(--archive-body)`（自托管 `Archive Serif SC`），Chrome 运行态 `getComputedStyle` 实测一致。
- **色板对齐**：浅纸面采用 `#3B3329`（主标题）、`#43392E`（正文与输入）、`#5F4E3B`（次级说明，较浅灰更清晰）、`#853E35`（暗朱红待证问题批注）；深色场景侧栏采用 `#15191D` / `#293842`（档案灰蓝）与 `#B99A60` / `#CFA967`（哑光旧黄铜）。
- **组件复用**：复用 `ArchiveIcon` 图标体系、`ArchivalHud` 顶部 HUD、`CourtOverlay`（庭审笔录与游戏菜单弹层）、`AssetSlot` 场景渲染及 `pre-court` / `CaseNotebook` 的羊皮纸九宫格语言。

---

## 6. 实际运行截图索引（位于 `outputs/investigation-v20/`）

- **修改前基线**（`outputs/investigation-v20/before/`）：`scene-archive-1920x1080.png`、`scene-archive-1440x900.png`、`query-modal-1440x900.png`、`query-modal-1920x1080.png`、`scene-archive-390x844.png`。
- **四个调查地点（修改后 1920×1080）**：`after/scene-archive-1920x1080.png`、`after/scene-witness-1920x1080.png`、`after/scene-counterexample-1920x1080.png`、`after/scene-forum-1920x1080.png`。
- **放大后的调查手记与长文本**：`after/scene-archive-1920x1080.png`（含等高双按钮）、`after/scene-longtext-1440x900.png`。
- **证据卡准备调查与交互状态**：`after/query-counterexample-1920x1080.png`（含对手论点选择）、`after/query-ai-applied-1920x1080.png`（AI 辅助拟定成功反馈）、`after/query-ai-proposal-1920x1080.png`（已有手写词时的防覆盖确认条）、`after/query-tag-selected-1920x1080.png`（建议检索词选中态）。
- **多分辨率实际运行截图**：`after/scene-archive-1600x900.png`、`after/query-archive-1600x900.png`、`after/scene-archive-1440x900.png`、`after/query-archive-1440x900.png`、`after/scene-archive-1280x800.png`、`after/query-archive-1280x800.png`、`after/scene-archive-390x844.png`、`after/query-archive-390x844.png`、`after/scene-archive-844x390.png`、`after/query-archive-844x390.png`。

---

## 7. 真实执行的测试命令与结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| TypeScript 类型检查 | `npx --prefix worktrees\court-prototype-integration tsc --noEmit -p worktrees\court-prototype-integration\tsconfig.json` | 退出码 0（0 错误） |
| 单元测试全量 | `npm --prefix worktrees\court-prototype-integration test` | 103/103 通过 |
| 生产构建 | `npm --prefix worktrees\court-prototype-integration run build` | 退出码 0（10 路由编译通过） |
| Investigation V2.0 视觉与交互验收 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/investigation-v20-check.mjs --url http://localhost:3224` | 10/10 通过，0 页面错误；详见 `outputs/investigation-v20/after/report.json` |
| 四地点完整调查与回庭同步回归 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/prototype-sync-check.mjs` | 1440×900 与 390×844 全部通过，0 错误 |
| 案件大厅与本案手记回归 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v31-check.mjs --url http://localhost:3224 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | 12/12 通过，0 错误 |

---

## 8. Git 分支与工作区状态

- 当前分支：`court-prototype-integration`（未切换、未提交、未覆盖队友未提交的 `CourtOverlay` / `EvidenceBook` / `CourtView` 等成果）。
- 已知限制与后续建议：
  1. 本轮自动化浏览器验收在本地 Chrome（Playwright）与开发/生产构建环境中完成，尚未覆盖 Safari、Firefox 与真机触屏输入法实测；建议发布前做一次真机人工走查。
  2. 调查所得结果墙（`InvestigationResults`）与证人访谈窗（`WitnessInterview`）不在本轮精修范围内，保持原有功能与样式稳定；后续如需统一升级，可复用本轮沉淀的 `evidence-paper` 卡片安全区与双框按钮规范。
