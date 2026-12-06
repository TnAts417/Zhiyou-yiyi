# 《知有异议》Pre-Court V2.2 实施报告

日期：2026-12-06。工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。当前分支：**`court-prototype-integration`**。

本轮仅修改庭前手记、操作行及必要排版；开工时的全部未提交成果保留，没有切分支、重置、清理、提交或推送。使用本工作区的实际运行画面采集前后对照，没有把报告中的截图像素尺寸视为真实 CSS viewport。

## 实际修改文件与资源

| 文件 | 本轮修改 |
| --- | --- |
| [CaseViews.tsx](../features/ui-skeleton/CaseViews.tsx) | 两章节共用标题类；移除手记标题书本图标；整行 label；输入/开庭操作行；按是否选择显示占位；原图纹理过渡层 |
| [pre-court.module.css](../features/ui-skeleton/pre-court.module.css) | 标题/选填字体、输入边界/hover/focus、两条不重复书写线、按钮居中、底部安全区、移动端对齐、说明文字换行及纹理接缝 |
| [pre-court-check.mjs](../tests/browser/pre-court-check.mjs) | 计算字体、书写线、按钮中心、输入点击/Tab/编辑/占位/草稿、八尺寸及现有业务回归 |
| [实施计划](superpowers/plans/2026-12-06-pre-court-v22.md) | 本轮范围及验证计划 |
| 本报告 | 原因、实测、文件、截图和结果 |

没有新增生图、字体或派生位图。继续复用 `public/assets/ui/pre-court-paper.png`，原图未改动；SHA256：`D1F12877FCA1CD6662FD0CE447DF81B93A12A77D2060F2A6A6D02395C03A9C76`。

`UISkeleton.tsx` 和 Archive UI 共享样式本轮未改动。其前后 SHA256 分别保持为 `D3554065CF1D1DBDD8BC2691368DD19E9CEB92D103EEA2FDDC3DB9A592CC3ACC`、`98EA9DAF3B3DD26EBF7F5461769384F482FE6B2A1162AA7A2AA6EBF3DAF93E3A`。

## 原因与实际修复

**标题不一致。** 原手记 label 单独定义为 17px、600 字重，选填另用 `--archive-aux`，而立场 legend 为 22–25px、650 字重的展示字体。本轮两个节点共用 `.sectionTitle`，不单独放大上半部分。保留真实 `label[for=ui-initial]`；「（选填）」同字体、70% 字号、400 字重及次级墨色，与标题基线对齐。

1920×1080 下，两标题的实际计算样式均为 `Archive Serif SC` 字体族、24.96px、650、34.944px 行高、normal 字距及 `rgb(59,51,41)`。选填为相同字体族、17.472px、400。八种尺寸均逐项比对这六种属性，结果一致。沿用本地 `archive-serif-sc-variable.woff2`，没有下载字体。

**输入范围不清。** 旧输入仅有书写线及底边，缺少完整轻边界。本轮将 textarea 自身作为整个可点击表面：透明暖灰纸色、轻灰褐边界、鼠标文本光标、轻微 hover、鼠标/键盘均可见的墨褐焦点外框。没有额外不可点击的外观区域，也未增加白色面板。移除标题前图标，使两章左缘统一。

未选立场时显示「写下你对这个问题的初步想法……」，选中后显示「你为什么选择这一立场？试着写下你的理由……」。两者都是 placeholder，不写入数据，不限制先输入后选择。切换立场保留真实输入，选填仍可为空。

**横线过多。** 原输入使用 `repeating-linear-gradient`，又以 30px 小图默认平铺并偏移 6px；上一块平铺图的线会出现在输入上缘。再叠加 textarea 底边与章节分隔，形成多条横线。本轮保留一个章节分隔，输入使用两个独立的非重复渐变层，位于 38px、68px，与 30px 行高配合；取消重复渐变和额外底部装饰线。轻边界仅用于识别输入范围，书写线仍为两条。背景随 textarea 内容滚动，避免线条与文字的滚动坐标错开。

**按钮偏下。** 原 footer 采用 `align-items:end`，按钮上方提示还占据独立高度。本轮 label 占整行，其下 Grid 放入输入框和按钮，按钮所在列 `align-self:center`，按钮本身按输入框中心对齐。必要的禁用状态提示放在按钮上方，不参与按钮中心计算；按钮不使用绝对定位。保留法槌、深蓝灰、旧黄铜双框、字号和真实禁用/可用逻辑，主题不随立场改变。

桌面输入宽度约占操作行的 76%–78%，右列约 20%–22%。窄屏输入全宽，按钮移至下一行右对齐。增加底部安全区；1920×1080 下输入框距纸页容器下缘约 61.4px，其中包含原图装饰边框占用，实际画面中输入与按钮均不贴装饰边。新增断言还发现了手机正文 3px、页脚 6px 内边距造成的 3px 错位，现已统一。

**立场说明提前换行。** 实际原因是上一版 `.position p { text-wrap:balance; }` 平衡两行，导致第一行在卡片中部结束；未发现该段的 max-width、显式换行或残留双栏限制。本轮改为 `text-wrap:pretty`，优先利用可用宽度，同时减少孤立短行，未压缩字号或改写案件内容。1920×1080 下正文框宽 607px，正方第一行使用 551px、反方单行 570px；不再在中段强制均衡断行。仍允许正常自然换行，保留等宽等高、中性默认和仅选中时的正蓝反红规则。

**纸纹与顶栏。** 运行页面及代码中共享导航完整存在，本轮未删除、隐藏或重构；无法仅凭报告判断原截图是否裁切。纸页容器没有不透明纯色底板，浅色矩形痕迹对应边框切片与中段裁切纹理的取样衔接。本轮使用同一原图中相邻的无横线纸纹作短距离渐隐过渡，淡化接缝；未覆盖纯色、引入原始内横线或改动共享手记素材。

## 布局与输入实测

| CSS viewport | 输入高度 | 按钮相对输入中心偏差 | 首案正文溢出 |
| --- | --- | --- | --- |
| 1920×1080 | 84px | 0px | 0px |
| 1600×900 | 84px | 0px | 0px |
| 2048×1063 | 84px | 0px | 0px |
| 2048×1018 | 84px | 0px | 0px |
| 1440×900 | 84px | 0px | 0px |
| 1280×800 | 84px | 0px | 0px |
| 390×844 | 82px | 下一行，右对齐 | 147px，正常滚动 |
| 844×390 | 80px | 0px | 323px，正常滚动 |

2048×1018 是额外测试 viewport，不声称等于所提截图的实际 CSS viewport。其余七种尺寸在修改前也进行了实际采集。

上述输入高度扣除 Padding 与边框后，均可容纳两个完整 30px 行框。长手记保留全部值并使用 textarea 自身的内部滚动；正文滚动区与 textarea 位于不同区域，没有新增嵌套正文滚动。没有隐藏滚动条来伪装一屏显示。

## 前后截图与状态截图

以下均为本轮实际运行截图，位于被 Git 忽略的 `outputs/pre-court-v22/`。

| 场景 | 修改前 | 修改后 |
| --- | --- | --- |
| 桌面默认、空输入 | [1920×1080](../outputs/pre-court-v22/before/default-1920x1080.png) | [1920×1080](../outputs/pre-court-v22/after/default-1920x1080.png) |
| 正方选中 | [原效果](../outputs/pre-court-v22/before/selected-pro-1920x1080.png) | [灰蓝选中](../outputs/pre-court-v22/after/selected-pro.png) |
| 反方选中 | [原效果](../outputs/pre-court-v22/before/selected-con-1920x1080.png) | [暗朱红选中](../outputs/pre-court-v22/after/selected-con.png) |
| 1600×900 | [前](../outputs/pre-court-v22/before/default-1600x900.png) | [后](../outputs/pre-court-v22/after/default-1600x900.png) |
| 2048×1063 | [前](../outputs/pre-court-v22/before/default-2048x1063.png) | [后](../outputs/pre-court-v22/after/default-2048x1063.png) |
| 1440×900 | [前](../outputs/pre-court-v22/before/default-1440x900.png) | [后](../outputs/pre-court-v22/after/default-1440x900.png) |
| 1280×800 | [前](../outputs/pre-court-v22/before/default-1280x800.png) | [后](../outputs/pre-court-v22/after/default-1280x800.png) |
| 手机竖屏 | [前](../outputs/pre-court-v22/before/default-390x844.png) | [后](../outputs/pre-court-v22/after/default-390x844.png) |
| 手机横屏 | [前](../outputs/pre-court-v22/before/default-844x390.png) | [后](../outputs/pre-court-v22/after/default-844x390.png) |

输入状态：[空输入聚焦](../outputs/pre-court-v22/after/note-focused-empty.png)、[未选立场先输入/换行](../outputs/pre-court-v22/after/note-entered-before-selection.png)、[已输入](../outputs/pre-court-v22/after/note-entered.png)、[长手记](../outputs/pre-court-v22/after/long-note.png)。

其他：[2048×1018](../outputs/pre-court-v22/after/default-2048x1018.png)、[长案件手机滚动](../outputs/pre-court-v22/after/long-content-390x844.png)、[长案件横屏](../outputs/pre-court-v22/after/long-content-844x390.png)、[长案件桌面](../outputs/pre-court-v22/after/long-content-1440x900.png)。

## 实际执行的测试

复用本工作区已经启动的 `http://localhost:3224` 开发服务，Chrome/Playwright 使用独立测试上下文和正式存档结构，未修改用户浏览器已有存档。

```powershell
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v22/before --capture-baseline
# 修改前七尺寸采集成功，退出码 0

pnpm test
# 78 tests / 78 pass / 0 fail

pnpm build
# 最终编译、TypeScript、页面生成和构建收尾成功，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v22/after
# 16 checks passed，errors: []，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v22/hall-regression
# 18 checks passed，errors: []，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
# 9 项检查通过，errors: []，退出码 0

git diff --check
# 无空白错误
```

原始结果：[庭前检查与 computed styles](../outputs/pre-court-v22/after/report.json)、[修改后布局](../outputs/pre-court-v22/after/layout.json)、[修改前布局](../outputs/pre-court-v22/before/layout.json)、[大厅回归](../outputs/pre-court-v22/hall-regression/report.json)、[正式会话回归](../outputs/court-live-integration/report.json)。

新增检查覆盖章节六项计算样式、选填同字体/70%字号/常规字重、标题左缘、两个非重复书写线背景层、两行实际空间、按钮中心、安全区、空输入可辨识、点击/label 聚焦、hover、未选择先写、换行、选中替换、Tab/Shift+Tab、提示不存值、切换保留输入和长文内部滚动。既有正反双方/悬停/键盘/无跳动/空手记开庭/短手记开庭/重复提交/暂停与刷新恢复断言均保留。

大厅及正式会话回归验证了统一导航、本案手记、原开门演出、菜单/笔录、调查、收录与举证分离、失败重试、草稿恢复、争议推进和判决保存。使用的是本地演示配置的正式应用接口，没有外部模型或知乎服务调用。

## 当前 Git 状态及剩余验证

当前为 `court-prototype-integration`，所有改动仍未提交或推送。相对 Git HEAD 的待处理文件包含本轮及前两轮成果：

```text
 M features/ui-skeleton/CaseViews.tsx
 M features/ui-skeleton/UISkeleton.tsx
 M tests/browser/hall-v3-check.mjs
?? docs/pre-court-layout-b-report.md
?? docs/pre-court-v21-report.md
?? docs/pre-court-v22-report.md
?? docs/superpowers/plans/2026-12-06-pre-court-layout-b.md
?? docs/superpowers/plans/2026-12-06-pre-court-v21.md
?? docs/superpowers/plans/2026-12-06-pre-court-v22.md
?? features/ui-skeleton/pre-court.module.css
?? public/assets/ui/pre-court-paper.png
?? tests/browser/pre-court-check.mjs
```

没有改动案件数据、`useSession`、存档格式、AI/证据接口或庭审业务。原生 textarea 未拦截剪贴板事件，中文插入、组合输入事件、选择替换、换行及草稿恢复已自动验证；系统中文输入法候选窗、系统剪贴板、实体手机及读屏器未做人工验证，未标记为通过。没有已知阻塞问题；长案情和低高度窗口保留必要的正常滚动。
