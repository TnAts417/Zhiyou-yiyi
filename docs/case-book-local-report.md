# 案件详情档案册 · 局部优化实施说明

在 `court-prototype-integration` 分支完成本轮局部修改，保留双页档案册原图、按钮组件、Archive Serif SC、配色及 Soft Noir 风格。未改动案件数据、会话存档、进入案件回调、关闭机制或认知判决书翻页系统；此前及队友的未提交修改保留。

## 根因与修复

1. **标题白色滚动条**：原题头占整册共同的第一行，但文字区只有 `width:44%`；标题同时设置 `max-height:3.9em; overflow:auto`。长名称先在狭窄题头内换行，再碰到三行高度上限，形成独立滚动容器。该容器只设置了 `scrollbar-width`，没有正文的灰褐轨道配色，所以出现浏览器浅色原生滚动条。
   **修复**：案件身份与标题移入左页阅读区，标题自然增高，不再有独立限高/滚动。公共壳题头只保留辅助技术所需的 dialog 名称，关闭控件继续复用原组件。长标题与案件正文统一在左页阅读区滚动，并非仅隐藏标题滚动条。
2. **右页无必要滚动**：此前左右正文共享题头和底部行；题头虽只显示左页内容，却消耗了右页顶部高度，右页“双方陈词”再占一次题头空间。两栏都只能在剩余高度中滚动，宽松的标题/段落尺寸进一步压缩了有效阅读区。
   **修复**：左右页各自采用“完整阅读区 + 页底操作”布局，移除共同题头/底部行的占高。每页只有一个 `overflow:auto` 阅读区域，常规案件不溢出时不产生滚动；长文或较小窗口才自然启用同一套主题滚动。
3. **安全区与排版**：按现有 1536×1024 素材的纸面、装饰框和中央书脊建立相对坐标安全区，左右各自留白。标题缩至约 27–34px、正文 17px/1.7、立场名称 21px；两方采用同一结构、字重与间距，预置案件维持正蓝反红。修正身份/提示与正文选择器相互覆盖的问题。
4. **按钮和提示**：“进入本案”最大宽 310px，在右页底部居中；覆盖提示留在左页安全区。窄屏切换到右页时同步呈现必要提示及取消覆盖操作，仍调用原有确认状态与回调。关闭入口位于右页顶部安全区，未增加新按钮素材。

常规桌面案件在 1440×900、1920×1080、1280×800 下，左右阅读区均通过 `scrollHeight <= clientHeight + 1`、无横向溢出的实际检查。长标题不裁成三行，长正文可滚动到底部。窄屏沿用原有左右页阅读切换；小窗口允许滚动，不宣称所有内容在手机上一屏容纳。

## 实际运行截图

[打开修改前后、六种窗口与长文本截图图集](release-images/case-book-local/index.html)。原始 PNG 在 `outputs/case-document-v10/before` 与 `after`；交付 WebP 是原尺寸无损转码，没有生成图、缩放、裁切或修图。

图集包括：修改前后默认桌面、修改前后长标题、1920/1440/1280 桌面、390/320 竖屏、844×390 横屏、长正文起始与末尾、长陈词末尾及存档覆盖确认。

## 测试结果

- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/case-document-v10-check.mjs --before`：修改前实际运行基线，8 项检查及截图。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/case-document-v10-check.mjs`：8 项通过，页面错误 0；验证六种尺寸、正常桌面无溢出、标题非独立滚动、所有可见按钮边界、长文本可达、关闭、取消覆盖、确认进入以及原存档/草稿保护。容器真实尺寸记录于 `outputs/case-document-v10/after/report.json` 的 `measurements`。
- `pnpm test`：103/103 通过；日志 `outputs/case-document-v10/tests.log`。
- `pnpm build`：生产构建通过，含 TypeScript 与静态路由生成；日志 `outputs/case-document-v10/build.log`。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/case-document-v10-check.mjs --long-only`：补充复核两种窗口下的长名称/长正文、滚动末尾与附带案件元信息的纸面文字颜色，2 项通过；证据 `outputs/case-document-v10/after/long-report.json`。
- `git diff --check`：无空白错误。

本轮没有把旧报告中的历史结果当作当前验证结果。现有进入/关闭/覆盖相关实际交互由本轮专项浏览器测试重新执行。

## 主要代码文件

- [CaseDocument.tsx](../features/ui-skeleton/CaseDocument.tsx)：左右页独立阅读区与操作区，标题随左页整体阅读，复用原有业务回调。
- [case-document.module.css](../features/ui-skeleton/case-document.module.css)：素材相对安全区、字体节奏、真正的溢出管理、主题滚动、按钮定位和附带案件信息的文字颜色。
- `tests/browser/case-document-v10-check.mjs`：前后截图、真实尺寸和功能验收。

其余增加本轮计划、说明与截图。没有修改共享 CourtOverlay、全局字体、背景资源或判决书组件。

## 未解决问题与边界

未发现本轮档案册的阻断问题。极端长文和小窗口仍需阅读滚动，这是保留全文的适配行为；滚动末尾已实际截图。验收基于 Chrome 实际运行与视口模拟，其他浏览器、真实触屏设备与屏幕阅读器未标记通过。当前工作区仍有既有与队友并行修改，本轮未暂存、提交或推送。
