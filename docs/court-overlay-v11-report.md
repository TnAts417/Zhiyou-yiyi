# 知有异议 · Court Overlay V1.1 实施报告

日期：2026-12-07（Asia/Shanghai）。实施工作区：`D:/College/Hackathon/worktrees/court-prototype-integration`。用户已确认本轮消息正文即完整修改规范，以本轮素材、比例和 P0 优先级为准。

## 交付结果

庭审笔录、申请结案与游戏菜单已接入正式材质，统一使用现有 Archive UI 的本地中文衬线字体、灰蓝/暗朱红/旧黄铜色系及原创图标。界面文字、记录、输入框、按钮和动态状态均由 React 渲染。

- **庭审笔录**：复用本案手记羊皮纸。固定标题和关闭入口，正文独立滚动。案件摘要、庭前想法、真实发言、个人观点分层呈现。按 `game.lines` 原始顺序显示，依据相邻记录的真实辩题和轮次分段；删除重复笔录标题、来源模式术语与逐条深蓝卡片。角色通过 `courtIdentity` 映射到刘看山律师、刘看山检察官与刘看山法官；我方/对席身份与正反方配色随实际立场切换。保留举证说明、证物名称与历史快照、目标观点、观点修正/撤回/搁置及其理由、前版观点关联。
- **申请结案**：主标题改为“申请结案”，输入标签为“最后的想法（选填）”。使用与庭前会读相同的文书字体、透明纸色输入和深褐聚焦反馈，减少装饰横线。归档是主操作；继续庭审是返回操作；认输以独立暗朱红操作呈现。继续沿用 `closeCase` 和正式 `/api/verdict`：确认前可取消并保留输入，空输入可归档；确认后保留原有冻结规则，失败可重试，刷新保留归档/认输意图。最终认知判决书组件和背景未修改。
- **游戏菜单**：按真实封皮比例使用居中的纵向菜单。继续探索和保存返回使用同宽 ArchiveAction，保留当前场景并压暗。移除对白说明及菜单中的音量控制，入场音效机制及既有大门控件保留。保留浏览器本地存储提示；保存操作根据真实 `localStorage.setItem` 结果决定是否离开，失败时留在菜单并显示原因。新增议题入口补齐新案替换确认；已有案件入口继续保留原有替换提示。

没有新增业务发言、观点、轮次、认知变化、设置功能或结案规则。没有修改 API、类型契约、庭审舞台、人物/桌体资源、特殊演出、大厅曝光资源或最终判决书。

## 美术资源映射与适配

| 界面 | 提供的源文件 | 实际尺寸 / 宽高比 | 源透明通道 | 项目使用路径 |
| --- | --- | --- | --- | --- |
| 庭审笔录 | `D:/College/Zhihu/素材v2.0/手记新.png` | 1535×864 / 1.77662 | RGBA，Alpha 0–254 | `/assets/hall-v31/case-notebook-v2.webp`，复用现有文件 |
| 申请结案 | `D:/College/Zhihu/素材v2.0/结案文书.png` | 1536×1024 / 1.5 | RGBA，Alpha 0–254 | `/assets/court-overlay/closing-document.webp` |
| 游戏菜单 | `D:/College/Zhihu/素材v2.0/菜单.png` | 1122×1402 / 0.800285 | RGBA，Alpha 0–255 | `/assets/court-overlay/menu-cover.webp` |

原始文件未改动。新增素材以无损 WebP 保存，像素尺寸保持原样，没有重生图、缩放或裁切。导入脚本清理菜单图 355 个明显绿色残边像素及低透明度杂点；结案图将低透明度外缘杂点清理、Alpha 上限校正为 255，并保留平滑边缘。来源及输出 SHA-256、尺寸、透明范围、清理数量见 [资源清单](../public/assets/court-overlay/manifest.json)。手记素材与现有来源清单一致，未覆盖本案手记资源。

桌面采用三张素材的各自原始比例：笔录最大宽 1380px，结案最大宽 1100px，菜单最大宽 510px，同时受可用视口高度约束。笔录将文字安排在原图上下横线之间，标题、关闭入口与正文分离；结案内容避开装饰边角，操作保留在底部安全区域。

窄屏纸页与低矮横屏采用 CSS 九宫格：完整保留装饰四角，在材质中心与边段延展可用空间，保证字号及按钮可读。菜单在常规桌面和竖屏保持 1122:1402；844×390 横屏使用保角延展布局、保持纵向按钮。没有用 `cover` 裁掉边角，也没有给透明区域铺黑色底板。实际截图已检查桌面、320/390px 竖屏及 844×390 横屏。

## 字体与组件

- 复用 `/assets/fonts/archive-serif/archive-serif-sc-variable.woff2`（Archive Serif SC）与 `--archive-display` / `--archive-body`。标题、按钮、关闭控件、记录及输入统一从该字体体系取值；标题约 25–36px，文书正文 15–17px，结案输入 16–18px。
- 复用 `ArchiveAction` 的原创切角轮廓、双层 SVG 边框与行动铭牌；使用 `ArchiveIcon` 的 back、folder、gavel 图标。主要行动取 `--archive-blue`，认输取 `--archive-red`，边框取 `--archive-gold`。
- 新增 `CourtOverlay` 仅服务本轮三个辅助界面，沿用既有原生 `<dialog>.showModal()` 机制，提供固定题头、独立正文、底部操作、关闭动画和焦点还原。其他页面继续使用原有 GameDialog / CaseNotebook。
- 补齐 Tab / Shift+Tab 循环，阻断底层鼠标操作，Esc 与关闭按钮统一走淡出。进入约 200ms、关闭约 180ms；关闭期间正文和底部操作 inert，减少动态偏好下取消过渡。已确认结案阶段的关闭锁定遵循既有业务冻结规则。

## 实际运行截图

[打开完整截图图集](release-images/court-overlay-v11/index.html)。图集包含修改前后和长文本、空记录、编辑、填写、保存失败、风险提示、恢复、归档错误与最终判决等 **24 张原尺寸运行截图**。WebP 由实际 PNG 无损转码，没有缩放、裁切或修图；原始 PNG 在 `outputs/court-overlay-v11/before` 与 `after`。

| 界面 | 修改前，1440×900 | 修改后，1440×900 |
| --- | --- | --- |
| 庭审笔录 | [查看](release-images/court-overlay-v11/before/record-1440x900.webp) | [查看](release-images/court-overlay-v11/after/record-1440x900.webp) |
| 申请结案 | [查看](release-images/court-overlay-v11/before/closing-1440x900.webp) | [查看](release-images/court-overlay-v11/after/closing-1440x900.webp) |
| 游戏菜单 | [查看](release-images/court-overlay-v11/before/menu-1440x900.webp) | [查看](release-images/court-overlay-v11/after/menu-1440x900.webp) |

关键状态：[空笔录](release-images/court-overlay-v11/after/record-empty.webp)、[多轮长笔录](release-images/court-overlay-v11/after/record-long-1280x800.webp)、[长笔录底部观点](release-images/court-overlay-v11/after/record-long-bottom-390x844.webp)、[观点编辑](release-images/court-overlay-v11/after/record-claim-edit.webp)、[已填写最后想法](release-images/court-overlay-v11/after/closing-filled.webp)、[竖屏长输入](release-images/court-overlay-v11/after/closing-long-390x844.webp)、[横屏结案](release-images/court-overlay-v11/after/closing-long-844x390.webp)、[窄屏菜单](release-images/court-overlay-v11/after/menu-long-320x640.webp)、[保存失败](release-images/court-overlay-v11/after/menu-save-failed.webp)、[新案覆盖确认](release-images/court-overlay-v11/after/new-case-overwrite-warning.webp)、[恢复庭审](release-images/court-overlay-v11/after/restored-court.webp)、[归档失败重试](release-images/court-overlay-v11/after/archive-error.webp)、[认输失败重试](release-images/court-overlay-v11/after/concede-error.webp)。

截图来自隔离浏览器测试上下文。长文本使用显式标注“隔离测试记录”的夹具；初始案件使用正式 `begin` 的预置开场。它们验证渲染和交互，不代表真实玩家新增记录。正式会话整合回归还实际调用了本地庭审、调查、结案路由。没有写入用户浏览器的真实存档。

## 测试命令与结果

执行目录均为本工作区，开发服务为已存在的 `http://localhost:3224`。尝试启动 `pnpm dev --port 3231` 时 Next 检测到同目录已有服务，随后复用原服务，没有终止队友进程。Chrome 通过隔离 Playwright 上下文实际运行。

| 检查 | 命令 | 结果与证据 |
| --- | --- | --- |
| 单元回归 | `pnpm test` | 103/103 通过；`outputs/court-overlay-v11/unit-tests.log` |
| 类型 | `pnpm exec tsc --noEmit` | 退出码 0；`outputs/court-overlay-v11/types.log` |
| 生产构建 | `pnpm build` | 退出码 0，完成编译、TypeScript 和路由生成；`outputs/court-overlay-v11/build.log` |
| 修改前截图 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v11-check.mjs --before` | 3 张实际运行截图 |
| 三辅助界面全量 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v11-check.mjs` | 14 项通过，页面运行错误 0；`outputs/court-overlay-v11/after/report.json` |
| 业务流程与编辑补充 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-overlay-v11-check.mjs --flows-only` | 包含观点纸色输入、已填写状态、保存/恢复、归档/认输重试；`outputs/court-overlay-v11/after/flows-report.json` |
| 正式会话整合 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --url http://localhost:3224 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | 9 项通过，错误 0；`outputs/court-live-integration/report.json` |
| 大厅/本案手记 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/hall-v31-check.mjs --url http://localhost:3224 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | 12 项通过，错误 0；`outputs/hall-v31/report.json` |
| 庭前会读 | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --url http://localhost:3224 --out outputs/court-overlay-v11/pre-court-regression --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | 16 项通过，错误 0；`outputs/court-overlay-v11/pre-court-regression/report.json` |
| 美术导入 | `python tools/import-court-overlay.py` | 输出两张保持原尺寸的正式美术衍生资源及来源清单 |
| 截图导出 | `python tools/export-court-overlay-proof.py` | 从实际运行 PNG 导出原尺寸无损图集 |
| 差异格式 | `git diff --check` | 无空白错误；Git 的 LF/CRLF 提醒不影响内容 |

全量辅助界面验收覆盖 1920×1080、1600×900、1440×900、1280×800、390×844、844×390、320×640。检查了空记录、单轮、6 轮 18 条长发言、原顺序、附证关联、正反方身份、观点编辑与取消、长输入内部滚动、归档空输入、关闭按钮、Esc、Tab / Shift+Tab、焦点还原、背景点击保护和减少动态偏好。

保存失败通过在隔离上下文让真实 Storage 写入抛出 QuotaExceededError 验证。归档错误通过首次返回 503 验证，随后重试放行到正式本地 `/api/verdict`。两种结案状态均检查了冻结、刷新后重试、实际判决书出现和发言记录不变。并未把模拟故障标为真实线上故障，也未把本地演示模式等同于外部模型质量验收。

实施中修复了模态 Tab 可暂时离开页面的问题，并让淡出期间的交互失效。旧庭前测试最初在菜单关闭动画结束前注入组合输入而失败；加入对弹层移除的等待后，中文组合输入、长手记、刷新恢复和正反方开庭回归通过。既有正式会话测试只更新了归档按钮的名称匹配。

## 修改文件与 Git 状态

初始分支 `court-prototype-integration`，初始 HEAD `88728b409b7d318907dedd3ef9cbe53211da9003`，初始工作区干净。实施保留在同一分支的未暂存工作区，没有提交、切换分支或推送。当前工作没有覆盖队友待处理修改。

修改的现有文件：

- `features/ui-skeleton/EvidenceBook.tsx`：真实笔录排版、角色、证物与观点。
- `features/ui-skeleton/CourtView.tsx`：替换申请结案界面，保持业务函数。
- `features/ui-skeleton/UISkeleton.tsx`：正式菜单、保存结果处理及新案覆盖确认。
- `features/ui-skeleton/use-session.ts`：复用同一存档结构的显式保存函数。
- `tests/browser/court-live-integration-check.mjs`：归档按钮名称匹配。
- `tests/browser/pre-court-check.mjs`：等待菜单淡出完成后进行输入。

新增文件：

- `features/ui-skeleton/CourtOverlay.tsx`、`court-overlay.module.css`：三个辅助弹层的材质、排版与交互。
- `public/assets/court-overlay/menu-cover.webp`、`closing-document.webp`、`manifest.json`：正式美术与来源校验。
- `tools/import-court-overlay.py`、`tools/export-court-overlay-proof.py`：可复现的资源导入与截图导出。
- `tests/browser/court-overlay-v11-check.mjs`：本轮浏览器验收。
- `docs/superpowers/plans/2026-12-07-court-overlay-v11.md`、本报告。
- `docs/release-images/court-overlay-v11/`：24 张实际运行截图、HTML 图集及清单。

完整运行日志、全部尺寸的 PNG 和测试 JSON 保存在 Git 已忽略的 `outputs/`，没有纳入源码存档。

## 已知限制与后续建议

1. 本轮 Chrome 实际运行验收与本地生产构建通过；没有将 Safari、Firefox、真实移动设备、屏幕阅读器或外部模型服务标为通过。后续可在目标发布浏览器做人工阅读与输入法体验确认。
2. `git fetch origin` 因 GitHub DNS 解析失败未取得最新远端。现有本地 `origin/dev/prototype` 为 `c198662`，已验证是当前 HEAD 的祖先；不能声称已确认远端当前最新状态。交付公共分支前按团队规范重新获取并核对。
3. 浏览器禁用存储、配额不足或清除站点数据时，仍无法保证持久存档。界面现在按实际失败呈现并阻止“保存并返回”离开，页面内状态继续保留。没有新增云存档能力。
4. 归档确认后不能返回未结案状态，属于原有冻结规则；错误后提供原意图的判决书重试。本轮未改动该规则。

未发现阻断本轮三个辅助界面使用的未解决问题。
