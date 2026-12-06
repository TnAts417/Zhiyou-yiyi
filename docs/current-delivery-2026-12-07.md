# 《知有异议》当前成果交付说明

日期：2026-12-07。工作分支：`court-prototype-integration`；远端交付分支：`mydev-court-prototype-integration`。上一交付提交为 `51a086f`，本次增量以本说明文件所在提交为准。此次不直接修改公共开发分支。

## 当前成果概览

| 模块 | 当前实现 | 详细说明 |
| --- | --- | --- |
| 庭审辅助界面 | 庭审笔录、申请结案与游戏菜单接入正式背景，统一 Archive UI；移除庭审画面独立“查看裁定”入口，裁定仍保留在笔录中。 | [Overlay V1.1](court-overlay-v11-report.md)、[V1.2](court-overlay-v12-report.md) |
| 案件档案册 | 指定双页背景、动态案件介绍、独立页面安全区、长文阅读、窄屏分页及存档替换确认。常规桌面内容无需滚动，长案件保留全文。 | [案件卷宗 V2.1](case-document-v21-report.md)、[局部修正](case-book-local-report.md) |
| 自选议题受理 | 左页稳定编辑，右页真实请求状态及完整分析/材料展示结构；旧分析失效/恢复、取消与重复提交保护，新案确认纸面化。 | [受理 V3.0](intake-v3-report.md) |
| 调查界面 | 已有调查工作区、地点导航、证物呈现和公共 HUD 的视觉整合。 | [调查 V2.0](investigation-v20-report.md) |
| 认知判决书 | 独立章节、文书布局、成就展示及翻页交互；本次进一步优化提前结案和内容稀疏状态。 | [判决书 V2.0](verdict-v20-report.md) |

现有交付截图位于各详细报告链接的 `docs/release-images/` 子目录。截图中明确标记的隔离夹具仅用于 UI 或协议验收，不代表真实玩家记录或真实 AI 检索结果。

## 本次相对 51a086f 的新增内容

1. 提前结案或认知发现较少时，使用独立的精简布局，突出真实开庭陈述、“形成的理解”和待探索问题，减少无内容分栏与不必要的滚动。
2. 对来自开庭陈述的遗留问题标注“开庭遗留追问”，继续保留去重处理，不新增不存在的交锋或认知变化。
3. 调整判决书正文、章节标题、段落间距、卡片与分隔的排版；新增第一页常规空想法状态零滚动和标题间距的浏览器断言。
4. 文书落款统一为“庭审探索卷宗 · 已归档”或“庭审探索卷宗 · 认输归档”。模型来源判断仍保留在投影数据中，不以文书落款代替模型配置状态。

主要增量代码：

- [ReviewViews.tsx](../features/ui-skeleton/ReviewViews.tsx)：精简/完整认知发现布局与判决书内容呈现。
- [verdict-model.ts](../features/ui-skeleton/verdict-model.ts)：稀疏状态判断、遗留问题标记及落款投影。
- [verdict.module.css](../features/ui-skeleton/verdict.module.css)：文书层级、间距与响应式样式。
- [verdict-v20-check.mjs](../tests/browser/verdict-v20-check.mjs)：实际浏览器布局验收。
- [verdict-v20.test.mjs](../tests/verdict-v20.test.mjs)：提前结案投影和来源标签测试。

本次提交保存当前已有修改，不重写或覆盖队友的并行工作。上述为相对上一交付的增量；之前已交付模块的历史实现详情以各报告为准。

## 启动方式

在项目根目录安装依赖并启动：

```powershell
pnpm install
pnpm dev
```

打开终端打印的本机地址。验证与生产预览：

```powershell
pnpm test
pnpm build
pnpm start
```

已有同目录开发服务时，优先复用其地址，不终止他人的进程。

真实模型需在受控服务端环境中配置 `LLM_API_KEY`、`LLM_MODEL`、`LLM_BASE_URL`，修改后重启实际服务。基址不要重复包含 `/chat/completions`。密钥不得写入源码、提交或截图。知乎真实检索还需有效的服务端检索配置。

## 验证结果

本次推送前重新运行：

- `pnpm test`：106/106 通过。
- `pnpm build`：生产构建通过，包含 TypeScript 检查与静态路由生成。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/verdict-v20-check.mjs --url http://localhost:3224 --out outputs/current-delivery-verdict`：9 项实际浏览器验收通过、页面错误 0，覆盖提前结案首页无滚动、三章节、认输状态、长记录、首次演出/刷新和 1920×1080 至窄屏/横屏的多分辨率布局。
- `git diff --check`：无差异格式错误。

本轮本地日志分别为 `outputs/push-current-tests.log`、`outputs/push-current-build.log`、`outputs/push-current-browser.log`。`outputs/`、`.next/`、`node_modules/` 和本地环境配置不纳入 Git 交付。

## 未完成或未验证范围

- 自选议题真实成功链路仍需有效模型与检索配置后验收。当前已有实际失败/重试及旧存档保护验证；隔离协议测试证明前端状态处理，不能当作真实分析完成、来源质量或自选议题开庭质量验收。
- 浏览器专项使用 Chrome 实际运行及视口模拟；Safari、Firefox、真实移动设备和屏幕阅读器未统一验收。
- 各旧实施报告中的“未提交/未推送”描述记录的是其实施时点；当前提交与远端状态以本次推送结果为准。

## 后续建议

先配置真实模型与知乎检索，在同一议题下验证检索来源、分析结果、输入修改失效、确认进入、庭审和最终判决，再按团队规范将本交付分支合入公共原型。真实验收前保留现有配置失败提示，不用静态示例冒充成功。
