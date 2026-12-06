# Court Overlay V1.2 修正说明

本轮在 `court-prototype-integration` 上继续修改 V1.1，仅调整三个辅助界面的视觉与排版。正式背景、本地 Archive Serif SC 字体、庭审记录结构、归档/认输与存档逻辑保持原样。

## 三个界面的实际修正

| 界面 | 修正内容 | 实际运行截图 |
| --- | --- | --- |
| 庭审笔录 | 纸面主墨色加深至 `#29231d`，辅助色加深至 `#4f4133`；发言正文去掉 `72ch` 限宽，使用完整阅读区；收紧轮次/发言纵向间距，保留底部阅读留白；标题、副标题和关闭入口按纸面安全区排列。观点管理按钮也沿用 ArchiveAction。 | [1440×900](release-images/court-overlay-v12/record-1440x900.webp)、[1920×1080](release-images/court-overlay-v12/record-1920x1080.webp)、[窄屏底部](release-images/court-overlay-v12/record-bottom-390x844.webp) |
| 申请结案 | 标题、关闭入口、输入与操作区整体内收；主操作居中、最大宽度 580px，下面的继续庭审/认输操作等宽排列，窄屏改为同宽纵列；三枚按钮统一复用 ArchiveAction 的切角、双层描边、图标与文字基线，以灰蓝/炭灰/暗朱红区分层级；删除认输重复说明和泛化说明，保留真实忙碌、错误、待深化与草稿状态。输入区缩短并提高文字对比。 | [1440×900](release-images/court-overlay-v12/closing-1440x900.webp)、[已填写](release-images/court-overlay-v12/closing-filled-1440x900.webp)、[390×844](release-images/court-overlay-v12/closing-390x844.webp)、[844×390](release-images/court-overlay-v12/closing-844x390.webp) |
| 游戏菜单 | 标题居中并避开顶部原图装饰，关闭按钮内收；两枚按钮同宽、固定间距、减去重复副文案；存档说明加深并收进封皮安全区。窄屏/横屏的真实保存错误状态通过保角九宫格延展素材中央区域，保证错误、按钮与存档说明可同时阅读。 | [1440×900](release-images/court-overlay-v12/menu-1440x900.webp)、[320×640](release-images/court-overlay-v12/menu-320x640.webp)、[844×390](release-images/court-overlay-v12/menu-844x390.webp)、[窄屏错误](release-images/court-overlay-v12/menu-error-320x640.webp)、[横屏错误](release-images/court-overlay-v12/menu-error-844x390.webp) |

[打开 12 张实际运行截图图集](release-images/court-overlay-v12/index.html)。截图由隔离浏览器实际运行采集；测试文本有“隔离排版测试”标记。交付图为原始 PNG 的无损 WebP 转码，没有裁切、缩放或修图。全部尺寸的 PNG 在 `outputs/court-overlay-v12/`。

## 五项验收结论

| 问题 | 本轮处理与验证 |
| --- | --- |
| 字体过淡 | 已加深正文、辅助信息、轮次与角色文字；继续使用原有中文衬线字体。运行时检查计算样式并查看截图。 |
| 提前换行 | 已移除发言 `72ch` 限宽，检查实际段落接近正文可用宽度；保留真实换行，不改写记录。窄屏按设备实际宽度自然换行。 |
| 元素贴边 | 以背景自身尺寸建立安全区，统一标题/副标题间距和关闭控件；窄屏纸页题头额外内收。检查标题、关闭与底部操作均在安全区内。 |
| 按钮风格不统一 | 结案三操作、菜单两操作与观点管理统一复用 ArchiveAction；次操作与危险操作等宽，图标与文字通过同一 flex 对齐。未修改共享 ArchiveAction 本身。 |
| 内容超出背景安全区 | 六种分辨率检查通过；额外覆盖 320×640 和 844×390 的真实存储失败状态，错误文字完整位于可见正文区域内。 |

三个界面的内容盒使用背景相对 inset 与内部网格，正文独立滚动，底部操作不会被长内容推出背景。常规桌面仍使用原图比例；窄屏纸页、低矮横屏和小屏菜单错误状态使用保角九宫格。没有修改或重新生成素材。

## 实际验证

| 命令 | 结果 |
| --- | --- |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v12-check.mjs --url http://localhost:3224` | 8 项通过，页面错误 0；覆盖 1920×1080、1440×900、1280×800、390×844、320×640、844×390 以及两个小屏保存错误状态。证据：`outputs/court-overlay-v12/report.json`、`layout-check.log`。 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v11-check.mjs --out outputs/court-overlay-v12/regression` | 14 项通过：长文本、焦点循环/还原、Esc、观点编辑、保存失败/重试/恢复、空输入归档、认输及正式接口重试。证据：`outputs/court-overlay-v12/regression/after/report.json`。 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --url http://localhost:3232 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | 9 项正式会话整合回归通过，页面错误 0；在实际启动的独立生产预览服务执行。证据：`outputs/court-overlay-v12/live-integration.log`。 |
| `pnpm test` | 103/103 通过。证据：`outputs/court-overlay-v12/unit-tests.log`。 |
| `pnpm build` | 生产构建通过，包含 TypeScript 与静态路由生成。证据：`outputs/court-overlay-v12/build.log`。 |
| `git diff --check`；基线/资源 SHA-256 校验 | 差异格式检查通过；`use-session.ts`、`lib/game.ts`、`types.ts` 和正式素材相对 V1.1 基线未变。 |

构建初期的基线副本扫描问题已通过 `.snapshot` 后缀处理；构建产物的 EPERM 在正常本机权限重跑后通过。过程中出现并行构建锁时没有删除锁或终止队友进程。没有把失败尝试标为通过。

## Git 与修改范围

当前分支：`court-prototype-integration`。基线 HEAD：`88728b4`。V1.1 原有未提交修改保留；本轮没有暂存、提交或推送。

本轮产品改动集中于五个文件：

- `features/ui-skeleton/CourtOverlay.tsx`：增加背景相对的内容安全区容器。
- `features/ui-skeleton/court-overlay.module.css`：文字、宽度、留白、安全区、统一按钮与动态状态适配。
- `features/ui-skeleton/EvidenceBook.tsx`：观点管理按钮改为共享 ArchiveAction，保留原回调。
- `features/ui-skeleton/CourtView.tsx`：只重排结案展示与精简重复说明，保留原归档/认输回调。
- `features/ui-skeleton/UISkeleton.tsx`：只精简菜单文案；同文件内并行进行的 HUD 改动已保留。

另新增本轮测试、实施计划、说明和截图；已有 V1.1 测试增加可选的输出目录/预览地址参数，以保留 V1.1 验收产物。

工作过程中检测到队友对调查页、共享 ArchivalHud、图标、Archive UI 样式、导出入口和庭审布局的并行修改。这些修改保留在当前工作区，不计作本轮交付，也未进行回退、覆盖或提交。

## 未解决问题与验证边界

没有发现阻断本轮三个界面使用的问题。验收基于桌面 Chrome 的实际运行和视口模拟；Safari、Firefox、真实移动设备及屏幕阅读器未标记为通过。首次开发服务曾发生一次脚本加载失败，后续开发服务与生产预览复跑无页面错误；若再次出现，应单独排查开发构建/加载状态。
