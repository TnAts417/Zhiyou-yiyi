# 公共原型同步到庭审整合工作区

日期：2026-12-07（Asia/Shanghai）。工作区：D:/College/Hackathon/worktrees/court-prototype-integration。

用户确认后，在本地 court-prototype-integration 合入 origin/dev/prototype，保留当前庭前和庭审成果。本轮不推送任何远端分支，不移动其他工作树或覆盖未提交工作。

## 基线与 Git 操作

- 原任务分支：1fad01e875c67b52495c4a8cacbf4d6abefec4f2，开始前工作区干净。
- fetch 后公共原型：c198662dabe0bf62f4429f6405848297d27acaa1。
- 共同祖先：ef92eebb4101c2097af872cabb909813fe55e5c2；合并前本地独有3个提交、公共独有12个提交。
- 使用 git merge --no-commit --no-ff origin/dev/prototype，先逐段解决冲突，验证后在任务分支形成合并提交。
- AGENTS.md 仅校正实际任务分支及公共引用信息，原保护已有工作、先同步验证和公共推送授权要求不变。

## 16 个冲突文件的处理

| 文件 | 处理依据 |
| --- | --- |
| app/api/debate/route.ts | 合并公共版未查证线索拒绝、调查来源核验，与本地行动ID、版本校验及回执字段 |
| ActionComposer.tsx | 保留已精修的共享面板与父级提交时序，调查提示接入公共版按当前目标/议题动态生成的参数 |
| CourtStage.tsx | 保留固定席位、双方身份/受挫方映射及已有演出支持；资源映射沿用公共更新 |
| CourtView.tsx | 保留请求持有、退出后演出、证物持续阅读；加入公共版多来源调查卡展示 |
| EvidenceRoomView.tsx | 保留候选确认/取消，公共版未查证线索只能阅读，不能收录/附证 |
| EvidenceSource.tsx | 引入公共版多来源与原文摘录组件，同时保留普通材料的时间、材料类型及核验说明 |
| InvestigationView.tsx | 保留公共版完整四入口与访谈实现，仅保留本地“返回本次选证”的上下文入口 |
| ReversalFeedback.tsx | 保留实际模式、目标、让步和独立深化入口 |
| ReviewViews.tsx | 保留结果模式，合入公共版归档图标和来源组件 |
| UISkeleton.tsx | 合并新版入场音效/确认流程/徽记与本地庭前共享导航、请求取消及暂停保护 |
| archive-ui/ArchiveDialogue.tsx | 保留正反方/法官标签与控制方无关的物理立场映射 |
| archive-ui/archive-ui.module.css | 保留对应立场标签色规则，未重做共享样式 |
| court-stage.module.css | 保留原有受控舞台反馈与减少动态规则 |
| live-context.ts | 同时保留会话级请求守卫和新版分地点调查工作区/收录接口 |
| use-session.ts | 合并新版调查工作区持久化、收录与线索限制，以及本地行动身份、版本、候选确认和暂停恢复 |
| lib/game.ts | 合并公共版探索成就与重复奖励规则，同时保留行动幂等、结果模式和深化来源行号 |

表中的组件均位于 features/ui-skeleton，完整路径可由文件名定位。没有使用整文件 ours/theirs 覆盖双方修改；非冲突公共进展按 Git 自动合并结果保留。

## 必要的兼容修复

新版调查按地点、议题和争议保存 queryDrafts。旧存档只有 view.research/workspace 中的全局手写查询，直接切到新界面会无法显示这份输入。

在 investigation-workspace.ts 增加 restoreInvestigationWorkspace，use-session 恢复存档时仅对缺少新版工作区字段的旧格式迁移。已有新版地点草稿优先，旧全局查询不覆盖新格式；不同议题/争议独立，空白或损坏旧输入不创建虚构草稿。补充3项测试，先实际确认缺失函数导致失败，修复后通过。

本地选证与确认同时拒绝 lead 材料。CardSources 继续显示真正的组合来源；原API、分析逻辑、WitnessInterview、InvestigationResults 和线索墙实现与公共版保持一致。未修改调查AI行为来伪造整理成功。

公共说明文档原有两处 Markdown 双空格换行改为等价的 br 换行，仅使差异检查保持清晰，不改变产品约束。

## 保持不变

通过 Git 与原任务 HEAD 对照，CaseViews.tsx、pre-court.module.css、court-action.module.css、CourtFX.tsx、court-fx.ts、court-fx.module.css 均没有本轮差异。庭前布局、面板居中/展开/底部布局，以及原有特效造型和时长均保留。引入的是公共版已有资源与音效，没有重新生图或下载字体。

## 实际验证

| 项目 | 结果 |
| --- | --- |
| pnpm test | 103/103通过，包含公共版新增调查/来源/成就测试和3项旧存档迁移测试 |
| pnpm exec tsc --noEmit | 通过 |
| pnpm build | 最终修复后的生产构建通过，退出码0 |
| 整合流程 | 9组通过；实际本地API提交、失败/重试、防重复、调查回执、附证、推进争议及结案 |
| 庭前会读 | 16组通过，含桌面/手机、长案、立场、手记、空手记开庭和恢复 |
| 提交和面板专项 | 13组通过，含7种尺寸、快慢回执、减少动态、失败稳定ID、暂停和取消旧响应 |
| 四入口调查与旧草稿 | 桌面和手机各1组，包含地点隔离、访谈草稿、证言确认、观点追问、收录、刷新和回庭 |
| 最终面板布局/调查往返 | 桌面2组、手机1组通过，标题中心、展开坐标、原目标/附件及编辑查询保留 |
| 逆转/深化流程 | 4组通过；只有接受深化后才改题 |

上述浏览器共47组，成功报告中页面异常数组均为空。没有把测试组数与103项Node测试合并计数。

主要执行命令：

~~~powershell
pnpm test
pnpm exec tsc --noEmit
pnpm build
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/sync-prototype/pre-court
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-v32-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/prototype-sync-check.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-final-check.mjs --size 1440x900
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-panel-final-check.mjs --size 390x844
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-v31-flow-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
~~~

## 验证边界与证据

实际调查接口返回 mode:demo、analysis_error：本机没有可用的真实模型分析配置，因此新公共流程把这些材料保留为未整理线索，不能收录。已实际验证这项限制；实际 /api/debate 对 lead 附证返回400。

成功的四入口分析/访谈/对照回执使用独立浏览器内、明确标记为“隔离回归”的传输夹具，仅证明UI、状态、收录和恢复，不作为真实模型或知乎联网成功。整合测试保留真实检索/整理失败回执，并用同样明确的隔离整理重试覆盖后续收录断言；没有删除原来收录数量和附证分离断言，也未更改生产接口以通过测试。

- [四入口浏览器报告](../outputs/sync-prototype/browser/report.json)
- [新调查与手机访谈截图](../outputs/sync-prototype/browser/)
- [实际接口与隔离重试记录](../outputs/court-live-integration/report.json)
- [庭前报告](../outputs/sync-prototype/pre-court/report.json)
- [提交专项](../outputs/court-panel-v32/report.json)
- [组合流程](../outputs/court-ui-v31/flow/report.json)
- [冲突逐段对照备份](../outputs/sync-prototype/conflict-blocks.json)

outputs 是本地忽略的验收生成物，不随本地合并提交上传。真实模型、知乎联网、真机软键盘和最终特效美术仍不标为本轮已验证/完成。

## 接下来在哪里开发

继续使用 D:/College/Hackathon/worktrees/court-prototype-integration，分支 court-prototype-integration。合并提交同时保留原交付1fad01e和公共原型c198662的历史；不用回旧庭审美术或主仓库判决书/成就工作树。

后续先核查实际远端进展，再在任务分支同步与开发。公共分支和已有远端交付分支都不会因本轮本地合并自动更新；如要再次推送或交付公共分支，应按团队约定另行执行。
