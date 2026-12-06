# 《知有异议》Verdict V2.0 实施报告

日期：2026-12-07（Asia/Shanghai）。实施工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`，分支：`court-prototype-integration`。

---

## 1. 交付概览

本轮对《知有异议》认知判决书（`VerdictView`）进行了视觉、信息架构、成就展示与结案演出的全面重构，遵循项目统一美术总控 V4.2（Soft Noir 柔暗悬疑）与 Archive UI 档案式设计体系，零新增生图、零虚构数据，完整保留既有庭审、结案接口、认输机制与成就判定规则：

- **正式接入 `09认知判决书.png`**（仓库正式路径 `/assets/backgrounds/verdict-document.png`，`1672×941`），建立与背景图片像素坐标严格对齐的等比容器与安全阅读区，彻底解决原背景裁切、灰色填充与按钮出界问题。
- **纳入统一顶部 HUD**：将 `verdict` 接入共享 `ArchivalHud`（顶部中央显示「结案归档」，右上提供「返回大厅」「庭审笔录」「菜单」），移除旧版顶部「模型演示」技术标签；并在页脚低调保留真实数据来源说明（colophon），不隐瞒演示/本地状态。
- **三页递进式档案结构**：重构为 `01｜议题与立场`（我从哪里出发）、`02｜认知发现`（我在探索中理解了什么）、`03｜探索归档`（我最终留下了什么），三页共用固定页眉、复古切角档案索引签、独立滚动正文与固定双框页脚按钮。
- **成就纪念章无卡片陈列**：第三页将「发现者」「求证者」「自省者」「开放思考者」四枚正式徽章直接置于羊皮纸上横向陈列，移除旧网页矩形卡片；未达成以低饱和复古灰褐保留浮雕细节，已达成保留原彩并在点击/聚焦时展示真实达成依据。
- **克制结案演出与翻页过渡**：仅在正式 `/api/verdict` 成功完成首次结案时触发约 `1.85s` 沉静落印演出（支持 `跳过演出` / `Esc` / `Space` 跳过，且刷新或重开已归档判决书不重播，支持 `prefers-reduced-motion`）。

---

## 2. 实际修改与新增文件清单

### 修改的现有文件
- `features/ui-skeleton/ReviewViews.tsx`：全面重构 `VerdictView`（保留 `DeepeningView` 不动），接入三章节视图模型、复古索引签、成就纪念章陈列、克制结案演出与等高页脚按钮。
- `features/ui-skeleton/CourtView.tsx`：仅在 `/api/verdict` 成功返回正式判决后写入一次性 `sessionStorage('zhiyou-verdict-ceremony')` 标志，不改变任何结案或冻结逻辑。
- `features/ui-skeleton/archive-ui/ArchivalHud.tsx`、`features/ui-skeleton/UISkeleton.tsx`、`features/ui-skeleton/court-layout.module.css`：将 `verdict` 纳入共享 `ArchivalHud` 体系。

### 新增文件
- `features/ui-skeleton/verdict-model.ts`：纯展示层投影模块，负责开场陈述/重复问题去重、空状态合并、真实出示证物计数（绝不将未出示的已收录证物计入）与成就映射。
- `features/ui-skeleton/verdict.module.css`：1672:941 等比舞台、内容安全区、自定义低饱和滚动条、复古档案索引签、成就纪念章、结案盖印动画与移动端响应式布局。
- `tests/verdict-v20.test.mjs`：判决书数据投影与去重/计数单元测试。
- `tests/browser/verdict-v20-check.mjs`：Verdict V2.0 全分辨率与业务状态 Playwright 验收脚本。
- `docs/verdict-v20-report.md`：本实施报告。

### 复用的既有正式资源（新增生图数量：0）
- 判决书背景：`public/assets/backgrounds/verdict-document.png`（`1672×941` RGB，即 `09认知判决书.png`）。
- 归档印章与四枚成就徽章：`public/assets/achievements/探索归档.webp`、`发现者.webp`、`求证者.webp`、`自省者.webp`、`开放思考者.webp`。
- 本地字体与图标：`/assets/fonts/archive-serif/archive-serif-sc-variable.woff2`（`Archive Serif SC`）与 `ArchiveIcon` 原创 SVG 图标。

---

## 3. 原判决书背景适配问题的实际原因

排查原 `ui-skeleton.module.css`（L258、L620–622）与 `ReviewViews.tsx`（L50–55）确认了旧版异常的根因：
1. `.verdictPaper` 采用 `width: min(960px, 94%); height: 95%`，在 1920×1080 视口下呈近 1:1 竖方框，与正式素材 `1672×941`（16:9）严重失配；
2. 内部 `.verdictArtwork > img` 强制设置了 `opacity: .52; object-fit: cover !important;`，导致 `verdict-document.png` 左右约 40% 的双层边框、叠放纸页与皮革包角被直接裁切，并被不透明米色底板覆盖；
3. `verdict` 界面未接入统一 `ArchivalHud`，且页脚与滚动容器使用浏览器默认白色滚动条及旧版金色渐变按钮，在长内容第三页造成内容溢出。

---

## 4. 新背景与内容安全区实现说明

- **像素实测校准**：对 `public/assets/backgrounds/verdict-document.png`（`1672×941`）逐像素测得：羊皮纸主体位于 `X: 3.29%–96.23%`、`Y: 3.93%–95.01%`，内双细线边框位于 `X: 5.14%–94.56%`、`Y: 5.95%–93.09%`，四角内凹弧饰止于约 `7.2%` 处。
- **统一坐标基准**：外层 `.screen` 声明 `container-type: size`，`.sheet` 使用 `width: min(1672px, calc(100cqw - 32px), calc((100cqh - 24px) * 1672 / 941)); aspect-ratio: 1672 / 941;`，在 1920×1080 下精确渲染为 `1672×941`，在 1600×900、1440×900、1280×800 下严格等比缩放，完整保留深灰蓝底板、左上/右下包角与叠放纸页。
- **内容安全区**：`.safeArea` 直接相对于 `.sheet` 定位 `inset: 8.4% 7.6% 9.2% 7.6%`（1920×1080 实测 `1418×775`，距纸边四向安全内缩），页眉、印章（`94×94`）、索引签、独立滚动正文（自定义灰褐细滚动条，水平溢出恒为 `0`）与页脚按钮（双按钮等高 `48px`）全部严格位于双线边框内侧，切换三页时零抖动、零偏移。
- **移动端适配**：在 `max-width: 860px` 或 `max-height: 540px` 下不强行压缩 16:9 整图，切换为自适应羊皮纸双框卷宗布局，确保手机竖屏（`390×844`）与横屏（`844×390`）正文、成就徽章（竖屏 2×2、横屏 4 列）与页脚按钮清晰可达。

---

## 5. 结案演出、成就动画与翻页过渡实现

- **正式结案演出（P1）**：仅在 `CourtView` 正式请求 `/api/verdict` 成功归档时写入一次性 `sessionStorage` 标志，`VerdictView` 采用 React 19 StrictMode 安全的惰性初始态读取并播放 `1.85s` 沉静序列（纸页淡入上浮 → 标题墨迹显现 → `探索归档` 印章落印 → 索引/正文/页脚显现），提供「跳过演出」按钮及 `Esc` / `Space` 快捷键；完成或跳过即清除标志，刷新与重新打开已归档判决书不重播。
- **成就徽章出现动画**：首次进入第三页且真实达成数 `> 0` 时，已达成徽章按序轻落（`360ms` 微距淡入，无等级暗示）；未达成徽章与 0 成就状态保持静态；再次切回第三页不重复触发。
- **章节翻页过渡**：仅正文容器 `.chapterPane` 执行 `220ms` 轻微淡入与 `6px` 横移并重置滚动顶部，页眉、印章、索引签与页脚保持稳定；所有动画均遵循 `prefers-reduced-motion: reduce`。

---

## 6. 字体与 Archive UI 共享组件复用说明

- 全部标题、案件信息、章节索引、正文、成就名称/说明、页码与按钮统一使用自托管 `Archive Serif SC`（`var(--archive-display)` / `var(--archive-body)`），实机 `getComputedStyle` 验证无无衬线回退。
- 复用色彩体系：`#383126`（主标题）、`#43392E`（正文）、`#69563F`（次级说明）、`#293842`（档案灰蓝）、`#3E5366`（正方）、`#794640`（反方）、`#854638`（暗朱红印章与批注）、`#B99A60`（旧黄铜双框）。
- 复用 `ArchivalHud`、`ArchiveIcon`、`CardSources` 与既有双框切角按钮语言，移除旧金色渐变按钮与网页下划线 Tab。

---

## 7. 实际运行截图索引（位于 `outputs/verdict-v20/after/`）

- **三章节（1920×1080）**：`verdict-p1-1920x1080.png`、`verdict-p2-1920x1080.png`、`verdict-p3-earned-1920x1080.png`（含已达成成就依据展示）。
- **正常结案（开庭即结案 / 合并空想法 / 0 成就）**：`verdict-early-p1-1440x900.png`、`verdict-early-p2-1440x900.png`、`verdict-zero-badges-p3-1440x900.png`。
- **认输结案状态**：`verdict-conceded-1440x900.png`（`主动认输归档` + 认输归档印章区分）。
- **长文本滚动与固定页脚**：`verdict-long-scroll-1440x900.png`（自定义低饱和滚动条位于安全区内，页脚固定不动）。
- **多分辨率适配**：`verdict-p1-1600x900.png`、`verdict-p3-1600x900.png`、`verdict-p1-1440x900.png`、`verdict-p3-1440x900.png`、`verdict-p1-1280x800.png`、`verdict-p3-1280x800.png`、`verdict-p1-390x844.png`、`verdict-p3-390x844.png`、`verdict-p1-844x390.png`、`verdict-p3-844x390.png`。

---

## 8. 真实执行的测试命令及结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| TypeScript 类型检查 | `npx --prefix worktrees\court-prototype-integration tsc --noEmit -p worktrees\court-prototype-integration\tsconfig.json` | 退出码 `0`（0 错误） |
| 单元测试全量（含 `verdict-v20.test.mjs`） | `npm --prefix worktrees\court-prototype-integration test` | **105/105** 通过 |
| 生产构建 | `npm --prefix worktrees\court-prototype-integration run build` | 退出码 `0`（10 路由编译通过） |
| Verdict V2.0 全场景与多分辨率验收 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/verdict-v20-check.mjs --url http://localhost:3224` | **9/9 通过**，0 错误；详见 `outputs/verdict-v20/after/report.json` |
| 正式结案/认输/失败重试与辅助弹层回归 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v11-check.mjs --flows-only` | **8/8 通过**，0 错误（含真实 `/api/verdict` 正常归档与认输归档重试） |

---

## 9. Git 分支状态与已知限制

- 当前分支：`court-prototype-integration`（未提交、未切换、未覆盖队友任何未提交修改）。
- 已知限制与后续建议：
  1. 自动化验收基于本地 Chrome（Playwright）完成，未覆盖 Safari、Firefox 与真实移动设备触屏实测，建议发布前补充真机人工核查。
  2. 翻页与盖印音效目前未强绑定新增音频文件（项目现有音频集中在入场大门阶段）；如后续引入纸页翻动或落印短音效，可在 `VerdictView` 的 `selectPage` 与 `ceremony` 节点无痛挂接。
