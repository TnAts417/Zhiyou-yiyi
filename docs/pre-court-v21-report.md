# 《知有异议》Pre-Court V2.1 实施报告

日期：2026-12-06。工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。

## Git 与工作区

本轮开始时处于 `mydev-court-prototype-integration`，本地及已知远端引用均没有 `court-prototype-integration`。按照本轮明确要求，从当前 HEAD `8ed8a80` 执行 `git switch -c court-prototype-integration`，所有未提交成果随工作区完整保留。没有重置、清理、合并或推送。

**当前分支：`court-prototype-integration`。本次代码尚未提交或推送。**

上一轮已存在的 `UISkeleton.tsx` 顶栏调整、本案纸张 PNG、布局 B 报告与计划全部保留。`UISkeleton.tsx` 修改前后 SHA256 均为 `D3554065CF1D1DBDD8BC2691368DD19E9CEB92D103EEA2FDDC3DB9A592CC3ACC`，本轮没有继续修改共享顶栏。开工时的庭前源码文本备份位于 `outputs/pre-court-v21/baseline-source/`。

当前相对 Git HEAD 的工作区状态（包含上一轮未提交成果）：

```text
 M features/ui-skeleton/CaseViews.tsx
 M features/ui-skeleton/UISkeleton.tsx
 M tests/browser/hall-v3-check.mjs
?? docs/pre-court-layout-b-report.md
?? docs/pre-court-v21-report.md
?? docs/superpowers/plans/2026-12-06-pre-court-layout-b.md
?? docs/superpowers/plans/2026-12-06-pre-court-v21.md
?? features/ui-skeleton/pre-court.module.css
?? public/assets/ui/pre-court-paper.png
?? tests/browser/pre-court-check.mjs
```

## 本轮实际修改文件

| 文件 | 本轮修改 |
| --- | --- |
| [CaseViews.tsx](../features/ui-skeleton/CaseViews.tsx) | 新标题、删除说明、按真实立场 ID 区分主题、SVG 印章/文书边框/单选确认标记、手记与开庭操作并列 |
| [pre-court.module.css](../features/ui-skeleton/pre-court.module.css) | 中性/灰蓝/暗朱红主题、180ms 过渡、全宽案情、内容决定纸页高度、紧凑底部、行距书写线、无内线的纸纹切片及响应式 |
| [pre-court-check.mjs](../tests/browser/pre-court-check.mjs) | 修改前采集、七尺寸布局测量、完整输入区/无溢出断言、悬停与双向切换/无跳动/固定按钮色、组合输入事件和原有业务回归 |
| [hall-v3-check.mjs](../tests/browser/hall-v3-check.mjs) | 将立场章节定位文案同步为「选择你的立场」，保留原有有效断言 |
| [实施计划](superpowers/plans/2026-12-06-pre-court-v21.md) | 本轮范围与验收计划 |
| 本报告 | 原因分析、实测对照、截图与测试记录 |

**资源文件：本轮无新增或修改的位图、字体文件；SVG 均为组件内的真实 DOM。**

## 立场反馈与文书造型

两方未选中时使用相同的纸面、灰褐双框、墨褐标题和正文、中性功能标签与空心菱形确认标记。悬停只轻微改变中性纸面和边线，不预示蓝/红主题。

选中正方时，仅该卡片应用 `#3E5366` 灰蓝文字/边框和 `#C5CED2` 的 70% 透明底色；反方仍为中性。选中反方时，仅该卡片应用 `#794640` 暗朱红文字/边框和 `#DCC0B2` 的 70% 透明底色；正方恢复中性。说明正文始终为深墨褐，底色保留纸纹。原来的绿色通用选中样式已从该组件移除。

两方共用相同边框强度、字重、标记大小和 180ms 过渡。「已选」与米白勾形同时呈现，保留真实 radio 单选、方向键及独立可见焦点。反复切换后，原卡片的填色、标题与边框回到中性；实测卡片坐标和外部尺寸没有变化。主题依据 `position.id`，未绑定律师/检察官身份。

立场签参考现有 Archive UI 铭牌，使用克制切角、双层 SVG 印刷边线和 3px 纸质叠层。两卡由同一 Grid 行自然等高，内容不截断、不改写。说明采用自然的平衡换行，改善原正方末尾短行；未强制双方行数相同。

## 提前换行：实际原因与修复

原 `.brief { max-width:72ch; }` 是直接原因，且 `ch` 取决于字体中数字「0」的宽度，并不代表 72 个汉字。实际案情块在多个桌面尺寸下被限制为约 **641.66px**，而同一行的正文空间超过 1200px。没有发现数据中的显式换行、残留双栏 Grid 或正文被印章挤占。

本轮删除该限宽，案情使用纸页完整内容宽度，保留自然换行和原始文案；没有使用 `nowrap`、压缩字距或缩小字体来塞成一行。印章独立位于标题页眉右侧，不约束案情宽度。

| 视口 | 案情宽度：修改前 → 后 | 首案背景行数：前 → 后 |
| --- | --- | --- |
| 1920×1080 | 642 → 1324px | 2 → 1 |
| 1600×900 | 642 → 1290px | 2 → 1 |
| 2048×1063 | 642 → 1324px | 2 → 1 |
| 1440×900 | 642 → 1160px | 2 → 1 |
| 1280×800 | 642 → 1030px | 2 → 1 |
| 390×844 | 296 → 296px | 3 → 3 |
| 844×390 | 642 → 660px | 2 → 2 |

「选择探索立场」已改为「选择你的立场」，「选择本案要探索的一方，不代表你的个人信念。」连同节点和间距完全删除。没有替换成相近解释，也没有恢复「由对方先提出论点……」文案。

## 滚动与输入区：实际原因与修复

原纸页采用固定 `1535/864` 比例，内侧大 Padding、分区 Margin、辅助说明共同消耗高度；手记位于可滚动正文末尾，之后另有独占一行的固定开庭页脚。正文空间不足时，滚动容器会裁切手记，而按钮行仍占据完整高度。输入框本身没有折叠，原高度为 78px。

本轮采集的基线在 1920×1080、1600×900、2048×1063 下没有正文溢出，**没有将这些尺寸描述成已复现滚动故障**。实际复现了 1440×900、1280×800 的正文溢出与手记裁切，以及手机/低高度横屏输入区落在阅读视口外的问题。

修复措施：纸页由内容决定高度，最大高度服从视口；继续使用可伸缩原图边框。移除无用说明和案情限宽，收紧分区间距及字重/行高；将手记移出正文滚动区，与右下开庭按钮组成同一底部区域。手机改为手记在上、按钮在下。正文仅保留一个 `overflow:auto` 容器，没有隐藏滚动条；长手记使用 textarea 自身的正常内部滚动。

| 视口 | 正文溢出高度：前 → 后 | 修改后手记高度 | 首案表现 |
| --- | --- | --- | --- |
| 1920×1080 | 0 → 0px | 84px | 全部可见，无正文滚动 |
| 1600×900 | 0 → 0px | 84px | 全部可见，无正文滚动 |
| 2048×1063 | 0 → 0px | 84px | 全部可见，无正文滚动 |
| 1440×900 | 14 → 0px | 84px | 全部可见，无正文滚动 |
| 1280×800 | 51 → 0px | 84px | 全部可见，无正文滚动 |
| 390×844 | 192 → 124px | 76px | 正文正常滚动；输入与按钮完整可见 |
| 844×390 | 342 → 301px | 72px | 正文正常滚动；输入与按钮完整可见 |

溢出按 `max(0, scrollHeight - clientHeight)` 记录，均为浏览器实测，非隐藏滚动条后的外观判断。纸页在 1920×1080 下由约 844px 收为约 680px，在 1600×900 下由 778px 收为约 597px；内容更紧凑，仍保留边框安全区和外部大厅空间。

手记保持真实 label、选填属性、原占位、18px 阅读字体（手机 16px）与 30px 行高，提供约两行完整书写空间。背景为透明纸面加细书写线，线条按实际行高布置，取消厚矩形框和拖拽角。长文本完整保存与阅读，未添加必填条件。

开庭按钮继续使用原法槌 SVG、深蓝灰、双层旧黄铜边框、暖米白展示字；主题不随立场变化。禁用、可用、悬停、按下、键盘焦点及入庭中状态保留。未选时的必要提示位于按钮上方，选中后清空但保留相同小行高，避免底部跳动。

## 印章、纸纹与字体

「待开庭」改为约 154px 宽（1920 基准）的横向 SVG 朱红双框印章，倾斜 -7°。双框采用轻微不规则路径，以 `feTurbulence`、透明度分级和合成生成克制的印刷磨损；文字仍为动态 SVG text，清晰可读，无额外图片。状态由现有 `closed` / `courtHasOpened` 派生，正常庭前显示「待开庭」。印章与案件标题不重叠，位于实际纸页安全区内，默认静态呈现。

此前纸页内线残段来自九宫格 `border-image` 的中央 fill 与渐隐遮罩交界；仅覆盖中央时，两边仍会露出原图横线。本轮去掉 fill，中央纹理和左右竖边均从同一原图的无内线中间三分之一取样，顶底与角饰继续使用原九宫格外框。没有纯色遮盖层，没有制作派生位图，也未改变本案手记组件。

原 `public/assets/ui/pre-court-paper.png` 保持不变，SHA256：`D1F12877FCA1CD6662FD0CE447DF81B93A12A77D2060F2A6A6D02395C03A9C76`。

复用实际已有的 `Archive Serif SC` 字体别名及本地 `/assets/fonts/archive-serif/archive-serif-sc-variable.woff2`（200–900），未引入新字体。案件名称 750、辩题 600、章节标题 650、立场标题 700，正文 400；功能标签复用 `--archive-aux`。通过浏览器 CDP 确认标题实际使用自托管字体。Archive UI 的共享顶栏、居中场景签、返回/菜单图标及导航高度本轮未修改。

保留既有 220ms 纸页展开、180ms 入庭收起和防重复提交锁；减少动态效果设置下禁用位移和立场过渡。不新增或重复开门演出。

## 修改前后实际截图

所有截图由本次真实运行采集，使用隔离测试存档；位于被 Git 忽略的 `outputs/`。最终选中图使用下表无分辨率后缀的文件。

| 内容 | 修改前 | V2.1 |
| --- | --- | --- |
| 1920×1080 默认、完整手记与开庭 | [前](../outputs/pre-court-v21/before/default-1920x1080.png) | [后](../outputs/pre-court-v21/after/default-1920x1080.png) |
| 正方选中 | [前](../outputs/pre-court-v21/before/selected-pro-1920x1080.png) | [灰蓝选中](../outputs/pre-court-v21/after/selected-pro.png) |
| 反方选中 | [前](../outputs/pre-court-v21/before/selected-con-1920x1080.png) | [暗朱红选中](../outputs/pre-court-v21/after/selected-con.png) |
| 1600×900 | [前](../outputs/pre-court-v21/before/default-1600x900.png) | [后](../outputs/pre-court-v21/after/default-1600x900.png) |
| 2048×1063 宽屏 | [前](../outputs/pre-court-v21/before/default-2048x1063.png) | [后](../outputs/pre-court-v21/after/default-2048x1063.png) |
| 1440×900 | [前](../outputs/pre-court-v21/before/default-1440x900.png) | [后](../outputs/pre-court-v21/after/default-1440x900.png) |
| 1280×800 | [前](../outputs/pre-court-v21/before/default-1280x800.png) | [后](../outputs/pre-court-v21/after/default-1280x800.png) |
| 手机竖屏 | [前](../outputs/pre-court-v21/before/default-390x844.png) | [后](../outputs/pre-court-v21/after/default-390x844.png) |
| 手机横屏 | [前](../outputs/pre-court-v21/before/default-844x390.png) | [后](../outputs/pre-court-v21/after/default-844x390.png) |

其他状态：[悬停正方](../outputs/pre-court-v21/after/hover-pro.png)、[悬停反方](../outputs/pre-court-v21/after/hover-con.png)、[键盘焦点](../outputs/pre-court-v21/after/keyboard-pro.png)、[长手记](../outputs/pre-court-v21/after/long-note.png)、[长案件手机滚动](../outputs/pre-court-v21/after/long-content-390x844.png)、[长案件横屏滚动](../outputs/pre-court-v21/after/long-content-844x390.png)、[长案件桌面滚动](../outputs/pre-court-v21/after/long-content-1440x900.png)。

原始数据：[修改前测量](../outputs/pre-court-v21/before/layout.json)、[修改后测量](../outputs/pre-court-v21/after/layout.json)、[庭前检查](../outputs/pre-court-v21/after/report.json)、[大厅检查](../outputs/pre-court-v21/hall-regression/report.json)、[正式会话检查](../outputs/court-live-integration/report.json)。

## 实际测试命令与结果

```powershell
# 复用工作区已有开发服务
pnpm dev --port 3224

# 修改前的实际截图及布局采集
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v21/before --capture-baseline
# 七种尺寸及桌面双方选中截图，退出码 0

pnpm test
# 78 tests / 78 pass / 0 fail

pnpm build
# 最终编译、TypeScript、页面生成、构建收尾成功，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v21/after
# 14 checks passed，errors: []，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/pre-court-v21/hall-regression
# 18 checks passed，errors: []，退出码 0

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
# 9 项正式会话检查通过，errors: []，退出码 0

git diff --check
# 无空白错误
```

本轮尝试启动 3226 端口时，Next 检测到已有 3224 服务，未启动第二个实例；后续复用了原服务。第一次构建被基线备份的 `.tsx` 后缀影响，TypeScript 尝试编译输出目录中的源码副本；将其重命名为 `.tsx.txt` 后重新构建成功，没有修改 TypeScript 配置或业务源码规避检查。

庭前检查保留上一轮的有效业务断言，并增加七尺寸无横溢、五种桌面首案无正文溢出、输入区完整显示、导航几何居中、印章安全区、原生单选、悬停中性、双方选中主题、反复切换恢复/无跳动、按钮不变色、组合输入事件、菜单及字体真实渲染。两种立场分别使用空/非空手记正式开庭，并检查重复提交、首轮数量及继续庭审不重建。

长自选案件检查覆盖长名称、辩题、个人情况、双长说明、长手记、触屏和减少动态效果。大厅回归覆盖共享顶栏、三入口、本案手记、笔录、原开门演出、草稿/刷新、收录计数与失败回退。正式会话检查覆盖提交失败/重试、草稿保留、调查、收录与正式举证分离、推进争议、结案与判决保存。

## 尚未验证的范围

测试环境为本机 Chrome/Playwright 和本地演示配置的正式应用接口；没有调用外部模型或知乎服务。真实 Windows 中文输入法候选窗、实体手机及屏幕阅读器尚未人工测试；中文插入、组合输入事件、多行编辑、长文与草稿恢复已自动验证。建议下一次人工试玩时补上系统输入法和实体触屏体验。

当前没有已知阻塞问题。长案件和低高度窗口继续需要正常正文滚动，这是保留完整内容及可访问操作的既定行为。
