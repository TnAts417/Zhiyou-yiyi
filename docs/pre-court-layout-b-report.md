# 庭前会读：布局方案 B 实施与验证

日期：2026-12-06。工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。分支：`mydev-court-prototype-integration`。

## 实施结果

- 采用横向案卷：共享导航 → 案件名、完整辩题与背景 → 对等双立场 → 选填手记 → 正式开庭。手机改为单栏；低高度和长文本在纸页正文内滚动，底部开庭按钮始终可达。
- 复用大厅背景、Archive UI 顶栏、图标与本地 Archive Serif SC；庭前顶栏显示「庭前会读」与返回大厅，不提供尚未产生的庭审笔录入口。
- 提供的 `手记新.png` 原样复制为 `public/assets/ui/pre-court-paper.png`。CSS 九宫格边框保持角饰，中央使用同一图的无横线纹理，并在接缝处渐隐混合。没有生成新素材，没有修改原始文件。
- 两方相同默认权重，无预选；选中显示勾号和「已选」，键盘焦点另有外框。原生 radio 保留 Tab、方向键与读屏名称/说明。
- 手记保留原生 textarea、真实 label 和已有保存逻辑；初始两行，长手记在输入框内滚动，保留全部值。
- 移除大号重复印章及底部冗余规则，保留小型待开庭状态。主按钮区分未选择、可开庭和入庭中，选填为空可开庭。
- 220ms 纸页展开、180ms 入庭收起；同步 ref 锁阻止重复提交；离开页面清理计时器，减少动态效果时取消位移并立即进入原流程。

## 文件

| 文件 | 作用 |
| --- | --- |
| `features/ui-skeleton/CaseViews.tsx` | 庭前案卷 DOM、单选、手记与入庭防重复 |
| `features/ui-skeleton/pre-court.module.css` | 独立响应式纸页、纹理边框、立场签、焦点与转场 |
| `features/ui-skeleton/UISkeleton.tsx` | 将庭前页纳入共享 Archive UI 顶栏 |
| `public/assets/ui/pre-court-paper.png` | 用户原图的原样副本 |
| `tests/browser/pre-court-check.mjs` | 定向布局、交互、草稿与长内容回归 |
| `tests/browser/hall-v3-check.mjs` | 同步调整后的按钮和立场标题选择器，保留原有业务断言 |
| `docs/superpowers/plans/2026-12-06-pre-court-layout-b.md` | 实施计划 |

原图与副本 SHA256 均为 `D1F12877FCA1CD6662FD0CE447DF81B93A12A77D2060F2A6A6D02395C03A9C76`。

## 运行验证

浏览器环境：本地 Chrome、Playwright，使用隔离的浏览器上下文和正式 `zhiyou-court-v2` 存档结构；模型与调查走本地演示配置的正式应用接口，未验证外部模型或知乎服务。

```powershell
pnpm test
# 78 tests / 78 pass / 0 fail

pnpm build
# webpack 编译、TypeScript、静态页面与构建收尾全部成功，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
# 12 checks passed，errors: []

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-hall-regression
# 18 checks passed，errors: []

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
# 9 项通过，errors: []，退出码 0

git diff --check
# 无空白错误
```

定向检查包含 1920×1080、2048×1063、1440×900、1280×800、390×844、844×390；按钮在视口内、无页面横溢、双方等宽等高（并排时）、手机单栏、正文不覆盖操作、实际自托管字体渲染。交互包含默认禁用、方向键、焦点、中文长手记、双方正式映射、空/非空手记、重复提交、返回与刷新保存、继续庭审不重建首轮、长自选案件/辩题/双说明/个人情况、触屏及减少动态效果。开庭前无庭审/调查/判决 API 请求。

共享回归包含大厅三入口、本案手记、笔录、原开门演出、字体、图片失败回退、首次和继续庭审、调查收录计数、暂停与草稿恢复。正式整合回归包含 API 失败/重试、重复提交防护、调查、收录与附件/正式举证分离、推进争议、结案与判决保存。

## 运行截图

截图和 JSON 位于被 Git 忽略的 `outputs/`，均为实际运行画面。

- [桌面默认](../outputs/pre-court/default-1920x1080.png)
- [正方选中](../outputs/pre-court/selected-pro.png)
- [反方选中及键盘焦点](../outputs/pre-court/selected-con.png)
- [长手记](../outputs/pre-court/long-note.png)
- [手机默认](../outputs/pre-court/default-390x844.png)
- [低高度横屏](../outputs/pre-court/default-844x390.png)
- [长自选案件手机页](../outputs/pre-court/long-content-390x844.png)
- [庭前检查原始结果](../outputs/pre-court/report.json)
- [大厅检查原始结果](../outputs/pre-court-hall-regression/report.json)
- [正式会话检查原始结果](../outputs/court-live-integration/report.json)

## 范围与限制

沿用现有 `useSession`、引擎、AI/证据接口及存档结构。未操作公共分支，未推送；本次修改保留在指定任务分支的工作区供审阅。

中文文本编辑、触屏和键盘操作已自动验证；真实 Windows 中文输入法候选窗、实体手机和屏幕阅读器尚未人工验证。字体颜色根据纸面校准加深了辅助墨色；纹理不均匀，未执行逐像素的全页对比度审计。无已知阻塞问题。
