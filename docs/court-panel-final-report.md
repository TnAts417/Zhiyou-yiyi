# 《知有异议》通用庭审行动面板最终细节优化｜实施与验收

日期：2026-12-07。分支：court-prototype-integration。目录：D:/College/Hackathon/worktrees/court-prototype-integration。

## 实施结果与真实原因

1. 原页眉使用两端分布，标题处于关闭按钮之外的剩余空间。改成左右等宽列的对称 Grid，中间标题相对整个面板居中，关闭按钮保持右上角。三种行动共用相同样式。
2. 原调查提示把 summary 放在 details 内，展开时 details 的 grid-column:1/-1 使包含入口的整块内容换行。改为始终挂载的“附加证物 / 调查提示”操作栏，展开内容为其下方独立 section；aria-expanded、aria-controls 与箭头同步。展开不重排入口、论点或输入区。
3. 纸面使用真实 overflow:auto 与稳定的 scrollbar-gutter。标题和页脚为独立 Grid 行，细节无固定裁切高度。窄屏的默认 Grid 自动列曾被操作栏最小宽度撑宽约6px，现以 minmax(0,1fr) 约束并调整控件内边距；320px 下两控件仍在同一行，文案自然换行且等高。
4. 删除“更多”按钮、details 菜单及相关 CSS。页脚左侧依次为“返回庭审”“保存并返回大厅”，右侧为主要提交按钮。手机竖屏分两行放在纸面下部安全操作区，保留原图外框与触控空间；桌面操作位于下方深绿区域。
5. 调查详情按真实数据分为待证问题、调查方向、推荐检索词、推荐调查地点、前往查证。检索词为克制的印刷标签；附证后的重复分隔线已移除。
6. 缩短输入标签，按行动提供互补的占位提示；完整目标论点保持较高阅读层级。统一同级控件高度、字体、图标和边框，补齐悬停、按下、展开、键盘焦点及清晰可读的禁用状态。

## 业务、素材与字体保护

- 通用保存入口仍调用 navigate hub；查证入口仍调用 pause-to-investigate，在没有既有查证草稿时带入方向/关键词/地点。没有合并不同业务操作。
- 关键词编辑继续使用既有调查页；已实际验证：进入调查、切换深度调查、编辑检索词、回大厅和回庭、再次查证，编辑值不会被推荐词覆盖。
- 原目标选择、单件选证、草稿、存档格式、提交校验、防重复提交、失败恢复、暂停取消以及“面板退出后才播放演出”逻辑保留。
- 继续使用 public/assets/ui/court-action-panel.png，1448×1086；比例边角九宫格适配方式保持。未新增、生成或编辑美术/字体资源。
- 使用现有 --archive-display / --archive-body、本地 Archive Serif SC 和 ArchiveIcon。浏览器验收确认输入、placeholder、论点的字体家族一致，现有字体已加载。
- [源码哈希核对](../outputs/court-panel-final/source-verification.json)：特效、舞台样式、提交 hook、use-session、引擎、Prompt、接口和原 PNG 共11个保护文件与本轮开始前一致。特效造型与时长继续留待最后处理。

## 本轮实际文件

| 文件 | 用途 |
| --- | --- |
| features/ui-skeleton/ActionComposer.tsx | 统一页眉、稳定操作栏、调查信息结构、显式保存入口和互补输入文案 |
| features/ui-skeleton/court-action.module.css | 对称居中、滚动与列宽约束、控件状态、字体层级、手机页脚和窄屏适配 |
| tests/browser/court-panel-final-check.mjs（新增） | 七种尺寸及三种行动、几何坐标、键盘、字体、选证、保存/查证/恢复和截图 |
| tests/browser/court-panel-v32-check.mjs | 适配移除“更多”后的直接保存入口，保留提交相关断言 |
| tests/browser/court-live-integration-check.mjs | 快速失败后等待真实恢复的提交按钮可用，再执行两次 requestSubmit；保留请求数与落库断言 |
| docs/superpowers/plans/2026-12-07-court-panel-final.md | 本轮实施计划 |
| docs/court-panel-final-report.md | 本报告 |

工作区原有大量未提交改动继续保留，未提交、暂存、切换或推送。当前完整状态见 [git-status.txt](../outputs/court-panel-final/git-status.txt)。上表仅列本轮触及文件，不把以前的前后端成果算作本轮修改。

## 实际截图

[全部实际截图与修改前后对照](../outputs/court-panel-final/index.html)

| 所需状态 | 实际截图 |
| --- | --- |
| 回应默认 | [回应陈述](../outputs/court-panel-final/after/回应-default-1440x900.png) |
| 追问默认 | [追问陈述](../outputs/court-panel-final/after/追问-default-1440x900.png) |
| 异议默认 | [异议陈述](../outputs/court-panel-final/after/异议-default-1440x900.png) |
| 调查提示展开前 | [收起状态](../outputs/court-panel-final/after/追问-guide-before-1440x900.png) |
| 调查提示展开后 | [展开状态](../outputs/court-panel-final/after/追问-expanded-1440x900.png) |
| 已附证并展开 | [附证状态](../outputs/court-panel-final/after/attached-expanded-1440x900.png) |
| 有效输入与提交可用 | [输入后](../outputs/court-panel-final/after/追问-valid-1440x900.png) |
| 长文本及小窗口 | [长文本输入](../outputs/court-panel-final/after/long-input-390x844.png)、[纸面下滚](../outputs/court-panel-final/after/long-small-390x844.png)、[手机横屏](../outputs/court-panel-final/after/追问-expanded-844x390.png)、[320px窄屏](../outputs/court-panel-final/after/追问-default-320x640.png) |

截图使用明确标为“隔离回归证物”的测试卡覆盖附证状态，仅在独立浏览器会话中注入；未修改用户浏览器存档或生产数据。没有用生成图替代实际运行。

## 几何验收

下表为 CSS viewport。标题误差是标题中心与整张面板中心的横向距离；展开位移为入口、输入和论点在展开前后 x/y 的最大变化。低横屏先正常滚动到可见操作栏，再比较展开前后坐标，避免把自动滚动误计为布局变化。

| Viewport | 行动 | 标题居中误差 | 展开最大位移 | 收起状态纸面 |
| --- | --- | --- | --- | --- |
| 1440×900 | 回应 | 0.000px | 0.000px | 无溢出 |
| 1440×900 | 追问 | 0.000px | 0.000px | 无溢出 |
| 1440×900 | 异议 | 0.000px | 0.000px | 无溢出 |
| 1920×1080 | 追问 | 0.000px | 0.000px | 无溢出 |
| 1600×900 | 追问 | 0.000px | 0.000px | 无溢出 |
| 1280×800 | 追问 | 0.000px | 0.000px | 无溢出 |
| 390×844 | 追问 | 0.000px | 0.000px | 无溢出 |
| 844×390 | 追问 | 0.000px | 0.000px | 正常滚动 |
| 320×640 | 追问 | 0.000px | 0.000px | 正常滚动 |

原始坐标与检查结果：[最终专项报告](../outputs/court-panel-final/after/report.json)。底部按钮边界始终在面板内，操作栏无水平溢出；常规桌面收起时无实际正文溢出，长文本与低高度窗口正常滚动。

## 命令与结果

在上述工作目录、http://localhost:3224、独立 Chrome 浏览器上下文执行：

~~~powershell
pnpm test
pnpm exec tsc --noEmit
pnpm build
git diff --check
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-final-check.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-v32-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-v32-editing-check.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-v31-flow-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
~~~

- Node 测试83/83通过；TypeScript、生产构建与 diff 检查退出码均为0。
- 最终布局与流程：8组通过。
- 既有面板及提交：13组通过。
- 长文键盘与恢复：2组通过。
- 附证与后续流程：4组通过。
- 整合回归：9组通过。
- 浏览器共36组通过，报告中无页面异常。覆盖关闭与返回、选证确认、保存回大厅、原草稿恢复、查证关键词编辑、快慢回执、失败稳定ID重试、重复提交、防过期回执、实际附证提交及后续裁定/深化/结案。

## 验证边界

本地实际接口已运行；庭审回执为“模型演示”。外部模型服务与知乎联网结果未作为本轮通过项。自动化已验证中文文本插入、换行及长文编辑；系统输入法候选窗、真实手机软键盘和触屏仍需实机复核。没有以动画或页面状态冒充未实现的业务结果。特效美术与时长仍按用户安排延后。
