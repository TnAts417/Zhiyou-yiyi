# 案件卷宗 V2.1 实施说明

已在 `court-prototype-integration` 的既有工作区实施。此前辅助界面、移除“查看裁定”入口及队友的调查/HUD 修改保留，未提交或推送。

## 实现

- 直接复用指定 `D:/College/Zhihu/素材v2.0/判决书.png`。实际为 **1536×1024、3:2、RGBA、Alpha 0–254** 的无字双页底板。用户已明确确认保留其自带双页装帧。未新增纸卡、书脊、封皮或其他美术。
- 新资源 `/assets/ui/case-document.webp` 为保持原始像素尺寸的无损转码；来源和输出 SHA-256 在 `public/assets/ui/case-document.source.json`。源文件及最终认知判决书原有 `/assets/backgrounds/verdict-document.png` 均未修改。指定图片和旧最终判决素材不是同一文件，本轮没有擅自替换最终判决书。
- 共享 `CaseDocument` 消费真实 `UICase`，同时用于已有案件选择、HUD 案件详情、从本案手记展开的案前参考。移除这三个入口的蓝色外壳、双纸卡、英文重复栏目和亮金渐变按钮。
- 案件身份排在左页内部；左页阅读原始辩题、背景、个人情况与附加案件信息，右页上下排列双方陈词。正反方字号、字重与间距相同；预置案件使用克制的律师蓝/检察官红，自选案件使用中性色。
- 复用 Archive Serif SC、ArchiveAction、ArchiveTool 和 CourtOverlay 的原生 dialog、关闭、焦点循环/还原与减少动态偏好。正文采用 450 字重、1.7 行高，标题为 550–600 字重；素材自身承担装饰，场景仅适度压暗。
- 桌面完整显示原图，尺寸按 3:2 约束并留出场景空间。窄屏采用“案件信息 / 双方陈词”分页，一次阅读原图的一张完整纸面；两个视图来自同一张原图，保持原纸面比例。未把整幅双页图强拉为单页，也没有生成新图片。长标题与长正文分别支持滚动，操作与关闭保持可访问。
- 唯一主操作“进入本案”位于右页内侧安全区；已有有效存档时显示替换提示并增加明确的二次确认，可选择保留原存档。只有确认进入才调用原有 `onConfirm`。没有修改案件初始化、存档结构或归档逻辑。

## 实际截图

[打开 12 张实际运行截图](release-images/case-document-v21/index.html)。无损 WebP 与原始 PNG 像素一致，没有修图或缩放。长案件截图使用明确标记的隔离夹具，不代表新增正式案件数据。

- [桌面 1440×900](release-images/case-document-v21/default-1440x900.webp)
- [桌面 1920×1080](release-images/case-document-v21/default-1920x1080.webp)
- [窄屏案件信息](release-images/case-document-v21/default-390x844.webp) / [窄屏双方陈词](release-images/case-document-v21/positions-390x844.webp)
- [存档覆盖确认](release-images/case-document-v21/overwrite-confirmation.webp)
- [大厅中的案件详情](release-images/case-document-v21/hall-case-details.webp)
- [自选长案件](release-images/case-document-v21/long-case-1440x900.webp) / [窄屏长陈词](release-images/case-document-v21/long-positions-390x844.webp)

## 验证

| 命令 | 实际结果 |
| --- | --- |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/case-document-v21-check.mjs` | **8 项通过，页面错误 0**。覆盖 1440×900、1920×1080、1280×800、390×844、320×640、844×390，以及桌面/窄屏的动态长案件。检查可读区域、关闭、分页、取消覆盖、确认进入和原存档/草稿保护。 |
| `pnpm test` | **103/103 通过**。 |
| `pnpm build` | **通过**，含 TypeScript、静态页面和生产输出。 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --url http://localhost:3224 --timeout 45000 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright` | **9 项正式会话整合回归通过**，含开庭、草稿恢复、调查与附证、争议推进和正式结案。首次使用旧测试默认 12 秒等待时在结案阶段超时；按接口原有 45 秒上限复跑后通过，没有更改接口或业务超时规则。 |
| `git diff --check` | **通过**。 |

证据保存在 `outputs/case-document-v21/report.json`、`tests.log`、`build.log`、`live-integration.log` 及运行截图目录。首次长案件测试误用了预置案件 id，被现有投影按预置案件处理；修正隔离夹具 id 后完整验证通过，没有改动业务投影逻辑。正式整合测试仅新增可选等待时限参数，默认值保持不变。

## 文件范围与限制

新增 `CaseDocument.tsx`、`case-document.module.css`、指定素材无损资源与来源清单、本轮浏览器验收、计划、报告和截图。修改 `EntranceView.tsx`、`UISkeleton.tsx`、`CaseHubView.tsx` 的卷宗入口，并为 `CourtOverlay.tsx` 增加可选样式及 dossier 材质类型；其余弹层保持原用法。

保留全部真实案件信息、案前参考收录操作、我方立场、深化问题与返回手记入口。未修改 `use-session.ts`、`lib/game.ts` 或业务类型契约。

测试基于实际 Chrome 运行及视口模拟。Safari、Firefox、真实移动设备和屏幕阅读器未标记为通过。窄屏分页是用户确认保留双页原图后的响应式方案；桌面保持完整双页。工作区仍包含此前及队友的未提交修改，本轮没有做公共分支推送。
