# 《知有异议》V3.2｜行动面板与操作流程实施报告

日期：2026-12-07。分支：court-prototype-integration。工作目录：D:/College/Hackathon/worktrees/court-prototype-integration。

按用户最新要求先完成动画之外的界面与操作修改；**四种特效的造型、配色、字效、舞台动画和播放时长均未改动**，留到最后处理。原有未提交工作保留，未提交或推送。

## 修改结果

- 标题和关闭移入上方深绿装帧，桌面返回/提交移入下方深绿装帧，中央纸面只承载论点、输入、附证和按需展开的调查提示。
- 继续使用原面板PNG与本地Archive字体；背景独立九宫格适配，正文为Grid/Flex正常布局，边角不随内容拉长。
- 标题、论点、输入标签与次级入口建立明确字号层级；输入边界/焦点和正文对比清楚，按钮统一为哑光材质。
- 删除“补充证据/选填/单次可附一件”等重复提示，折叠时仅保留附加证物和调查提示；附证后显示真实材料标题、替换与移除。
- 目标选择按需展开，原生选择器支持连续键盘操作；完整原文自然换行，不截断、改写或强制缩小。
- 只有纸面正文滚动，使用灰褐色滚动条；底部操作不随正文滚动。手机竖屏使用纸面底部安全操作行，确保触控空间并保留边角；低高度横屏允许正常滚动。
- 关闭或“返回庭审”保留草稿；“保存并返回大厅”保留在底部“更多”选项中。

## 提交、等待与失败恢复

请求由持续存在的CourtView所持有的useCourtSubmission负责，输入面板只负责编辑和退出。有效提交先锁定行动快照，面板完成220ms退出后才播放原有行动提示；不再在面板里播放字效。

退出完成主要由animationend通知，减少动态、零时长与卸载有清理/兜底。快回执在退出完成前缓冲；慢回执在法庭继续等待，可返回陈述或暂停到大厅。没有依靠动画回调虚构成功：只有原有接口的有效回执才能进入applyMove。

失败会保留/恢复同一行动、目标、全文和附件；重试沿用actionId。重复提交、退出完成前取消、生成中暂停和过期响应均做了实际回归。新增compose-exited仅关闭编辑视图，不会像用户主动取消那样撤销合法的父级请求；原有取消、版本守卫和草稿存档格式继续保留。

附证阅读从短时字效生命周期中分离：字效结束后，冻结的提交快照仍然可读，直到主动关闭、下一行动、换轮或离开；自动阅读不会把对手对白切成我方发言。关闭卡片不取消后续的裁定、回应或逆转队列，原文入口仍按实际来源数据展示。

## 本轮文件

| 范围 | 文件 |
|---|---|
| 面板布局与编辑 | features/ui-skeleton/ActionComposer.tsx、court-action.module.css |
| 请求退出与结果缓冲 | 新增features/ui-skeleton/use-court-submission.ts；CourtView.tsx |
| 视图事件 | features/ui-skeleton/state.ts、use-session.ts（新增compose-exited） |
| 新专项回归 | tests/browser/court-panel-v32-check.mjs、court-panel-v32-editing-check.mjs |
| 原有回归适配 | tests/browser/court-ui-v31-check.mjs、court-v31-flow-check.mjs：只适配背景所在元素、按钮文案和提交后返回陈述/大厅路径，保留业务断言 |
| 计划与交付 | docs/superpowers/plans/2026-12-07-court-panel-v32.md、本报告 |

后端、Prompt、案件数据、立场含义、逆转判定和深化逻辑未改动。相对于上一阶段源码哈希的变化范围见[change-scope.json](../outputs/court-panel-v32/change-scope.json)，不是把整个未提交工作区都算作本轮修改。

## 验证

| 检查 | 实际结果 |
|---|---|
| pnpm test | 83项通过，0失败；[日志](../outputs/court-panel-v32/unit-tests.log) |
| pnpm exec tsc --noEmit / pnpm build | 通过；生产构建完成类型检查和页面生成 |
| 面板与提交流程专项 | 13项：[report.json](../outputs/court-panel-v32/report.json) |
| 键盘、长内容与恢复 | 2项：[editing-report.json](../outputs/court-panel-v32/editing-report.json) |
| 原双模式选证/响应式/只读演出入口 | 11项：[report.json](../outputs/court-ui-v31/report.json) |
| 本地演示API选证/暂停/逆转/深化 | 4项：[report.json](../outputs/court-ui-v31/flow/report.json) |
| 正式会话、调查收录、附证和结案 | 9项：[report.json](../outputs/court-live-integration/report.json) |
| 庭前会读回归 | 16项：[report.json](../outputs/court-panel-v32/pre-court-regression/report.json) |
| 大厅/导航/本案手记回归 | 18项：[report.json](../outputs/court-panel-v32/hall-regression/report.json) |
| git diff --check | 通过 |

共73项浏览器检查。专项覆盖1440×900、1920×1080、1600×900、2048×1264、1280×800、390×844、844×390；包含10ms快回执、1700ms慢回执、失败重试、减少动态、快回执已到但退出未完成时取消、长中文输入及长论点。

首次专项测试在旧界面上确实因缺少装帧分区而失败；实现后通过。并发构建时曾发生一次导航超时，已将测试导航与资源等待分开、增加导航超时并独立复跑成功，没有删除有效断言。

本轮复用原Playwright/Chrome；主要命令：

~~~powershell
pnpm test
pnpm exec tsc --noEmit
pnpm build
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-v32-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-v32-editing-check.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --url http://localhost:3224 --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright
~~~

## 截图

- [修改前：1440×900追问](../outputs/courtroom-fx-review-v32/panel-current/1440x900/追问-default.png)。
- [修改后：1440×900追问](../outputs/court-panel-v32/panel-追问-1440x900.png)、[回应](../outputs/court-panel-v32/panel-回应-1440x900.png)、[异议](../outputs/court-panel-v32/panel-异议-1440x900.png)。
- [展开调查提示](../outputs/court-panel-v32/panel-expanded-追问-1440x900.png)、[手机竖屏](../outputs/court-panel-v32/panel-追问-390x844.png)、[手机横屏](../outputs/court-panel-v32/panel-追问-844x390.png)。
- [失败恢复](../outputs/court-panel-v32/failure-restored.png)、[字效结束后证物仍可读](../outputs/court-panel-v32/evidence-still-readable.png)。
- [长论点/长输入：桌面](../outputs/court-panel-v32/long-editing-1440x900.png)、[手机](../outputs/court-panel-v32/long-editing-390x844.png)。

上述均为实际运行截图，测试材料明确隔离标记，不作为真实AI或真实证物结果。上一阶段201张动画审查原图继续保留。

## 暂缓与验证边界

- CourtFX.tsx、court-fx.ts、court-fx.module.css、court-stage.module.css与面板PNG的哈希逐一确认未变：[校验记录](../outputs/court-panel-v32/preserved-assets-after.json)。本轮调整的是提交时序、编辑界面与证物阅读，不是特效美术或播放时长。
- 本地接口验证处于模型演示模式。真实外部模型、知乎线上服务、Windows原生IME候选窗和真机软键盘未手工验收；自动化覆盖中文换行/长文、键盘、恢复与减少动态。
- 代码仍在当前本地分支，工作区含前序和本轮未提交修改，无远端发布。可在[本地预览](http://localhost:3224)查看。
