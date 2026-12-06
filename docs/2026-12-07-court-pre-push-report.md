# 《知有异议》庭前会读与庭审整合：推送前详细修改报告

日期：2026-12-07（Asia/Shanghai）。工作目录：D:/College/Hackathon/worktrees/court-prototype-integration。

本报告覆盖当前 HEAD 8ed8a80 之后尚未提交的完整工作区增量，包含庭前布局 B / V2.1 / V2.2、庭审 V3.1、V3.2 面板流程及最终细节优化。不是只记录最后一轮标题、按钮修改，也不把已经在历史提交中的大厅/字体/庭审基础重复算作本次新增。

本次仅核查、重新验证和整理交付文档；未暂存、提交、合并或推送，未改动应用源码、运行时素材及个人配置。报告末尾的 Git 命令是供人工执行的步骤，不代表已经执行。

执行阶段补充（2026-12-07）：上述为推送准备时快照。用户随后授权代为操作，执行路径A，向已有远端交付分支 mydev-court-prototype-integration 保存成果，不合并或推送公共分支。暂存全部新增文件后，检查发现 court-fx.module.css 末尾一处多余空行，已仅清理该空行，未改特效声明或时长；最终提交号与远端结果以Git记录和执行回执为准。

## 1. 已阅读的约束与实际分支

已读取：[仓库 AGENTS.md](../AGENTS.md)、[团队 Git 开发手册](知有异议_git开发手册.md)、[正式原型整合记录](2026-12-06-court-prototype-integration.md)、[此前交付说明](2026-12-06-court-hall-release-notes.md)。手册引用的独立《Git 操作规范》没有提供可打开链接，未找到独立原文；不声称已阅读该原文。

适用约束：保护已有未提交改动及其他工作树；按路径审阅和暂存；常规任务分支保留本地；先把公共进展合入任务分支、解决冲突并验证，再交付公共分支；不强推、不覆盖队友内容、不上传凭证/依赖/构建输出；交付前必须构建和按范围回归。AGENTS.md 另明确“未经当前任务授权不要推送公共分支”。

文档中的分支名称和“远端只有 main”是历史状态，以下以本轮实际 Git 检查及 git fetch --no-tags origin 为准：

| 项目 | 实际结果 |
| --- | --- |
| 当前本地分支 | court-prototype-integration；未设置上游 |
| 当前 HEAD | 8ed8a80b1f1862a8924ad72d4eb176444e764052 |
| 远端 origin | git@github.com:TnAts417/Zhiyou-yiyi.git；已为 SSH，无需改地址 |
| 已有远端交付分支 | origin/mydev-court-prototype-integration，仍为 8ed8a80 |
| 现有公共原型分支 | origin/dev/prototype，最新 c198662dabe0bf62f4429f6405848297d27acaa1 |
| origin/dev | 未发现该引用；不能照旧示例直接推 dev |
| 当前 HEAD 与公共原型关系 | 本地独有2个提交，公共分支独有12个提交，已分叉 |
| 其他工作树 | 主仓库、庭审美化、原型美术工作树均保留，未切换或搬动 |
| 核查开始时工作区 | 29个已跟踪文件修改、32个未跟踪文件；暂存区为空 |

关键结论：**公共原型已前进，当前版本不应直接覆盖 dev/prototype，也不要推 main。** 已有交付分支与公共集成是两个不同目的；应先保存当前工作为本地提交，再选择下面的交付路径。

## 2. 版本基线和修改边界

- 公共原型历史基线 ef92eeb。
- 08e3e49：已有庭审 V3.2 美术接入正式引擎。
- 8ed8a80：已有大厅导航、共享界面与纸质本案手记。上述两个提交已经位于既有远端交付分支，不属于此次未提交增量。
- 本次待提交增量是在此基础上完成的庭前会读、庭审业务联动修复、通用面板与回归。
- 最新“最终面板细节”一轮仅变更 ActionComposer 与局部 CSS；但整个待提交集合还包含此前 V3.1 的接口、类型、Prompt 和状态修复，不能据最后一轮报告误判整个增量没有后端改动。

## 3. 庭前会读：布局 B、V2.1 和 V2.2

主要文件：CaseViews.tsx、UISkeleton.tsx、pre-court.module.css、pre-court-paper.png。

| 区域 | 最终行为与修复 |
| --- | --- |
| 阅读布局 | 共享导航 → 案件名/完整辩题/介绍 → 并列立场 → 选填手记和开庭操作；手机单列，不恢复旧左右分栏 |
| 立场反馈 | 默认两方均为中性纸色；仅正方选中灰蓝、仅反方选中暗朱红；保留“已选”、勾形、原生单选及键盘操作，不再使用绿色通用选中色 |
| 案情提前换行 | 原 max-width:72ch 将桌面案情限制在约642px；取消该限制，用纸面真实宽度自然换行，不改写文案或使用 nowrap |
| 说明文字短行 | 原 text-wrap:balance 导致卡片中段提前折行；改为自然优先的 pretty 排版，不截断说明 |
| 文案与印章 | 标题为“选择你的立场”；删除个人信念说明和低价值开庭说明；复古朱红“待开庭”印章采用动态 SVG/CSS |
| 手记 | 标题与立场章节复用同一类；选填采用同字体次级层级；默认两行、真实 label 和 textarea，保留中文、多行及草稿恢复 |
| 重复书写线 | 取消重复平铺梯度及额外线条，保留克制分隔和两条与文字行高配合的书写线 |
| 底部空间 | 输入和开庭按钮位于同一操作行，按钮按输入框垂直中心对齐；窄屏换行，底部安全留白 |
| 滚动 | 取消不合理的固定区域/留白累计，常规桌面短案一屏可见；长案、窄屏和长输入保留真实滚动，不隐藏内容 |

原始手记背景原样复制，纸纹和边角使用 CSS 切片适配；未生成派生位图或新增字体。原开庭校验、选填规则、对方开场、返回大厅和转场保留。

阶段明细：[布局B](pre-court-layout-b-report.md)、[V2.1](pre-court-v21-report.md)、[V2.2](pre-court-v22-report.md)。

## 4. 庭审 V3.1：真实状态与业务联动

| 功能 | 实现及限制 |
| --- | --- |
| 立场/身份/发言 | court-identity 统一映射固定左蓝正方律师、右红反方检察官；控制方、发言方和受挫方按玩家真实选择映射，未交换站位或加入动态机位 |
| 行动与证物 | 回应/追问/异议继续走现有引擎和接口；独立证物入口为 browse，行动内为 select；候选确认才写入本次附件，取消不覆盖旧附件 |
| 暂停与取消 | 会话级 CourtRequestGuard 管理互斥、AbortController、失效世代；关闭、离开和换状态后，旧回执不得写入新状态 |
| 行动身份 | 草稿保存稳定行动ID；编辑后撤销旧ID；失败重试沿用ID；applyMove 拒绝同ID重复入账 |
| 逆转 | 同时要求真实目标版本限定/撤回和实质让步；只有赞同、次要认可或无 change 的结果不算逆转 |
| 深化 | proposal 保存触发行号；原问题、实际引文和实际附证可以追溯；逆转本身不改题，接受深化后才切换 |
| 来源模式 | 笔录行保留 mode；对白、逆转、开场和判决能显示真实来源模式；演示结果不标成真实模型 |
| 演出 | 新提交记录形成统一队列，恢复历史/浏览/收录/候选选择不重播或伪造成功；跳过只改变表现 |

### 4.1 接口、类型和 Prompt 的实际变化

- /api/debate 增加可选 actionId（1–120字符）、baseVersion（非负整数）；快照版本不匹配返回409，成功回执带回ID和版本；新题开场返回实际 mode。
- Game.version、Move.id、Line.actionId/mode、Reply.actionId/baseVersion、Proposal.sourceLine 为兼容性可选扩展；原主存档键 zhiyou-court-v2 保留，旧数据有默认处理。
- useSession 在状态变化时递增本机会话版本并取消旧请求；live-court-request 对行动回执ID和版本做匹配。
- Prompt 与服务端结果校验要求逆转伴随实际 change；没有改变双方立场内容、证物来源真实性规则或把按钮点击当成反驳成功。
- 保留原无状态接口架构；没有新增数据库、跨设备锁或服务端持久幂等账本。不能宣称实现跨客户端 exactly-once。

详细实现：[庭审V3.1报告](court-ui-v31-implementation-report.md)。

## 5. V3.2 与最终通用行动面板

主要文件：ActionComposer.tsx、court-action.module.css、use-court-submission.ts、CourtView.tsx。

- 三种行动共用原面板PNG；标题相对整张面板几何居中，右上保留关闭；正文和附件在中央纸面动态排版，页脚独立。
- 调查入口原先随 details 的跨列规则换行；现为稳定操作栏 + 独立展开 section。附证、调查同级控件等高，展开只改变箭头和选中样式，论点及输入不因展开重排。
- 调查信息按待证问题、调查方向、检索词、地点、查证操作分层。关键词仍在既有调查页编辑；已有调查草稿不会被推荐词覆盖。
- 删除“更多”菜单，页脚直接呈现返回庭审 / 保存并返回大厅 / 主要提交。通用保存与带入调查方向的查证入口保留不同事件。
- 统一阅读字体、目标层级、互补输入提示、焦点、悬停、按下、展开和禁用状态。只让纸面真实滚动，长内容不截断；窄屏保留操作可达。
- 新的父级提交 hook 持有请求与快照：快回执先缓冲，面板真实退出后才进入已有演出/提交；失败恢复同一草稿、目标和附件；退出前取消和暂停会丢弃旧响应。
- 证物阅读生命周期独立于短时特效；动画结束后仍可读，直到主动关闭或真实换轮/离开。自动展示不错误切换发言方。

特效艺术和时长按用户决定延期：当前接入并保留现有追问750ms、异议950ms、举证1100ms、逆转2000ms等配置，不把这版描述为已完成最终特效美术。开发调试入口有生产环境 notFound 守卫；没有将调试结果写入真实庭审。

详细记录：[V3.2](court-panel-v32-implementation-report.md)、[最终面板细节](court-panel-final-report.md)。

## 6. 素材、字体与本报告截图

| 资源 | 来源、大小与处理 |
| --- | --- |
| public/assets/ui/pre-court-paper.png | 用户手记新.png的原样副本，2,284,304字节；SHA256 D1F12877FCA1CD6662FD0CE447DF81B93A12A77D2060F2A6A6D02395C03A9C76 |
| public/assets/ui/court-action-panel.png | 用户面板.png的原样副本，1448×1086，2,477,162字节；SHA256 0AA91D1661E9B83594D58AA39EEB057A149A1B577039B9995C561036EC1C336A |
| 字体与共享组件 | 使用已接入的 Archive Serif SC、本地许可文件和 Archive UI；本轮待提交增量无新增字体包 |
| docs/release-images/court-2026-12-07/ | 仅归档4张真实运行截图，未改像素或生成概念图，不作为游戏运行素材 |

下面4张图片随报告纳入候选清单，push后仍可在仓库中查看。其他历史报告引用的 outputs/ 截图和JSON是本地验收证据，继续忽略；GitHub上不会自动包含它们，不应声称整套本地图库已上传。

### 庭前会读：选中与完整手记

![庭前会读实际运行](release-images/court-2026-12-07/pre-court.png)

### 共用行动面板：居中标题、固定操作栏和直接保存

![回应陈述默认实际运行](release-images/court-2026-12-07/action-default.png)

### 已附证、展开调查与可提交状态

![附证调查实际运行](release-images/court-2026-12-07/action-evidence-guide.png)

### 手机长内容滚动与底部操作

![手机滚动实际运行](release-images/court-2026-12-07/action-mobile-scroll.png)

附证图中的“隔离回归证物”为明确标记的测试卡，仅用于独立浏览器回归，没有注入用户存档或模拟未实现的生产业务。

## 7. 本次推送准备重新执行的验证

| 检查 | 本次实际结果 |
| --- | --- |
| pnpm test | 83/83通过，0失败 |
| pnpm exec tsc --noEmit | 退出码0 |
| git diff --check | 退出码0，无空白错误；现有CRLF换行提示不属于检查失败 |
| pnpm build | 编译、类型、静态页和构建收尾通过，退出码0 |
| 正式整合浏览器回归 | 9组通过、errors为空：失败恢复/重试/防重复、草稿刷新、调查收录、浏览与选证分离、附证提交、推进争议、结案、三种视口 |
| 庭前会读专项 | 16组通过、errors为空：八种尺寸、立场切换、空/非空手记、开庭、长案、中文编辑、草稿及减少动态 |
| 候选文本常见凭证模式 | 未发现token/私钥模式命中；未读取个人.env，不能代替完整安全审计 |
| .gitignore | .env.local、node_modules、.next、outputs等被忽略；新增报告截图位于docs而非放开outputs |

本次命令：

~~~powershell
pnpm test
pnpm exec tsc --noEmit
pnpm build
git diff --check
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/court-live-integration-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/pre-court-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3224 --out outputs/push-readiness/pre-court
~~~

本机工具路径是本地环境实际值；队友应安装可用的Playwright/Chrome并按测试支持的参数调整。部分旧专项脚本硬编码本机工具位置，尚未统一为跨机器测试入口。

上一轮最终面板有36组浏览器检查通过，含7种尺寸、坐标、调查关键词、快慢回执、失败和退出时序；属于上一轮证据，本轮未重新跑满这36组，不能把它们与本轮25组简单累加宣称新的61组回归。对应报告和本地JSON保留可查。

所有新测试都在当前本地代码上运行，**尚未同步这12个公共提交，因此不能用本次结果证明合并后也通过**。本地流程使用演示配置，未验证外部真实模型、知乎联网、线上部署及真实手机软键盘。特效美术仍待后续。

## 8. 公共分支新增内容和22个重叠文件

本次 fetch 实际发现公共原型新增：

- `c198662` 更新最新可玩原型的 README
- `7e038b6` 将新版完整界面接入现有原型玩法
- `c644560` 删除旧ui
- `e2c4e49` 降低探索成就门槛并支持查证证物
- `2fe3fe0` 修改证人开场问题生成
- `4694d35` 修改取证样式
- `3432562` 让调查引导随当前辩题和争议更新
- `6f74ee2` 让证人以真实案例作者视角进行访谈
- `1a69050` 将证人访谈拆为案例选择和独立聊天
- `c8bc67b` 实现查证四入口 V1.1
- `898ca11` 新增查证四入口 V1.1 执行计划
- `b894945` 更新查证功能

这些变化涉及新调查四入口、证人访谈和证物界面，不能用本地较早的完整文件覆盖。下列是“公共进展触及的文件”与“当前待提交文件”的交集，**不是已执行合并得出的冲突清单**；尚未尝试合并，实际冲突数量未验证。

- `app/api/debate/route.ts`
- `features/ui-skeleton/ActionComposer.tsx`
- `features/ui-skeleton/CourtStage.tsx`
- `features/ui-skeleton/CourtView.tsx`
- `features/ui-skeleton/EvidenceRoomView.tsx`
- `features/ui-skeleton/EvidenceSource.tsx`
- `features/ui-skeleton/InvestigationView.tsx`
- `features/ui-skeleton/ReversalFeedback.tsx`
- `features/ui-skeleton/ReviewViews.tsx`
- `features/ui-skeleton/UISkeleton.tsx`
- `features/ui-skeleton/archive-ui/ArchiveDialogue.tsx`
- `features/ui-skeleton/archive-ui/archive-ui.module.css`
- `features/ui-skeleton/court-stage.module.css`
- `features/ui-skeleton/live-context.ts`
- `features/ui-skeleton/state.ts`
- `features/ui-skeleton/use-session.ts`
- `lib/debate-prompts.ts`
- `lib/debate.ts`
- `lib/game-input.ts`
- `lib/game.ts`
- `tests/debate.test.mjs`
- `types.ts`

优先人工检查 use-session / state / live-context、InvestigationView / EvidenceRoomView、CourtView / ActionComposer、/api/debate / game / types / Prompt。保留公共新增调查能力并适配本地状态守卫和视觉，禁止整批采用 ours/theirs 覆盖解决。

## 9. 可执行的提交与推送步骤

### 9.1 先在当前任务分支形成可回退的本地提交

下面使用本报告附带的逐文件清单，不使用 git add . 或仅提交已跟踪文件的 git commit -a；新增CSS、hook、类型配套、两张运行时PNG和测试必须一并审阅，否则远端可能缺依赖/素材。Git不能判断作者归属，应对照清单与同事确认同工作树内混合修改的归属。

~~~powershell
Set-Location 'D:\College\Hackathon\worktrees\court-prototype-integration'
git status --short --branch
git branch --show-current

# 核对CSV中的每个候选路径；若只提交部分，先编辑为明确审核过的清单。
$courtPushFiles = Import-Csv -LiteralPath 'docs/2026-12-07-court-push-manifest.csv' | Select-Object -ExpandProperty Path
git add -- $courtPushFiles
git diff --cached --stat
git diff --cached --check
git diff --cached
# 确认没有无关文件、凭证、个人配置后提交；以上命令不会推送。
git commit -m 'feat(court): 完成庭前会读与庭审行动整合'
git status --short --branch
~~~

提交后确认工作树已干净，再做同步/合并；若仍有同事修改，不继续切分支或合并，不自动stash。

### 9.2 路径A：沿用此前已发布的交付分支，仅保存当前成果

此路径不更新公共原型。团队手册的一般规则是普通任务分支留本地；此前交付说明和远端已存在 mydev-court-prototype-integration。**只有本轮继续采用此前这个远端交付约定时执行本节**，不据此自行新增远端私有分支或推 main。

当前远端交付分支仍是8ed8a80，位于当前HEAD上；形成上述新本地提交后可以普通快进推送。因为本地分支名与远端交付名不同，显式写出映射，不依赖无上游的默认 git push：

~~~powershell
git fetch --no-tags origin
git merge-base --is-ancestor origin/mydev-court-prototype-integration HEAD
if ($LASTEXITCODE -ne 0) { throw '远端交付分支已有新进展；先核查，不强推。' }
git push origin HEAD:refs/heads/mydev-court-prototype-integration
git rev-parse HEAD
git ls-remote --heads origin refs/heads/mydev-court-prototype-integration
~~~

最后两个提交SHA必须一致才算远端保存成功；公共原型仍需要后续整合。如果团队要求所有交付经公共分支或PR，使用下一节或先由该已有交付分支发起团队审查，不绕过协作要求。

### 9.3 路径B：按团队规范同步，再交付公共原型

本轮公共集成目标需由团队确认；以下以实际存在的 dev/prototype 对应手册中公共 dev 的角色。不要创建/推送一个名字相似但团队未使用的 dev，也不要直接推 main。尚未获得明确公共交付指令时，先完成本地提交与报告即可。

已检查本机尚无本地 dev/prototype，第一次才使用 switch -c；如执行时分支已经存在，改用 switch 并检查其工作树归属。

~~~powershell
git fetch --no-tags origin
git switch -c dev/prototype --track origin/dev/prototype
git merge --ff-only origin/dev/prototype
git switch court-prototype-integration
git merge dev/prototype
# 如冲突，停在任务分支逐文件处理；不要继续执行下面的交付步骤。
~~~

冲突处理完成后，在任务分支按冲突文件路径 add，再用 git merge --continue；重新执行 pnpm test、TypeScript、生产构建、整合浏览器、庭前/面板/调查专项。公共新增了调查流程，本地旧版测试不能代替新调查回归。全部通过后再做第二次合并与明确公共推送：

~~~powershell
git switch dev/prototype
git merge --ff-only court-prototype-integration
git push origin dev/prototype
git rev-parse dev/prototype
git ls-remote --heads origin refs/heads/dev/prototype
~~~

如push被拒，先fetch，回任务分支合入origin/dev/prototype、处理并重测，再快进本地公共分支；不强推、不改写共享历史。本报告没有执行上述提交或推送。

## 10. 完整候选文件清单与排除项

核查开始时为61个候选：29个修改、32个新增未跟踪。本次交付整理只额外增加本报告、CSV和4张文档截图共6个文件。当前总计67个候选（29个修改、38个未跟踪），暂存区仍为空。M代表已跟踪修改，??代表新增但尚未git add。

[可导入PowerShell的逐文件CSV](2026-12-07-court-push-manifest.csv)。清单是候选审阅范围，不会自动暂存或推送，也不能证明文件作者归属。

| 状态 | 分类 | 相对路径 |
| --- | --- | --- |
| ?? | 实施文档与计划 | `docs/2026-12-07-court-pre-push-report.md` |
| ?? | 实施文档与计划 | `docs/2026-12-07-court-push-manifest.csv` |
| ?? | 实施文档与计划 | `docs/court-panel-final-report.md` |
| ?? | 实施文档与计划 | `docs/court-panel-v32-implementation-report.md` |
| ?? | 实施文档与计划 | `docs/court-ui-v31-implementation-report.md` |
| ?? | 实施文档与计划 | `docs/pre-court-layout-b-report.md` |
| ?? | 实施文档与计划 | `docs/pre-court-v21-report.md` |
| ?? | 实施文档与计划 | `docs/pre-court-v22-report.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-06-court-ui-v31.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-06-pre-court-layout-b.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-06-pre-court-v21.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-06-pre-court-v22.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-07-court-panel-final.md` |
| ?? | 实施文档与计划 | `docs/superpowers/plans/2026-12-07-court-panel-v32.md` |
| ?? | 开发调试 | `app/dev/court-fx/page.tsx` |
| ?? | 开发调试 | `features/ui-skeleton/CourtFXLab.tsx` |
| ?? | 报告用真实截图 | `docs/release-images/court-2026-12-07/action-default.png` |
| ?? | 报告用真实截图 | `docs/release-images/court-2026-12-07/action-evidence-guide.png` |
| ?? | 报告用真实截图 | `docs/release-images/court-2026-12-07/action-mobile-scroll.png` |
| ?? | 报告用真实截图 | `docs/release-images/court-2026-12-07/pre-court.png` |
| M | 接口、引擎与类型 | `app/api/debate/route.ts` |
| M | 接口、引擎与类型 | `lib/debate-prompts.ts` |
| M | 接口、引擎与类型 | `lib/debate.ts` |
| M | 接口、引擎与类型 | `lib/game-input.ts` |
| M | 接口、引擎与类型 | `lib/game.ts` |
| M | 接口、引擎与类型 | `types.ts` |
| ?? | 测试与回归 | `tests/browser/court-fx-timing-check.mjs` |
| M | 测试与回归 | `tests/browser/court-live-integration-check.mjs` |
| ?? | 测试与回归 | `tests/browser/court-panel-final-check.mjs` |
| ?? | 测试与回归 | `tests/browser/court-panel-v32-check.mjs` |
| ?? | 测试与回归 | `tests/browser/court-panel-v32-editing-check.mjs` |
| ?? | 测试与回归 | `tests/browser/court-ui-v31-check.mjs` |
| ?? | 测试与回归 | `tests/browser/court-v31-flow-check.mjs` |
| M | 测试与回归 | `tests/browser/hall-v3-check.mjs` |
| ?? | 测试与回归 | `tests/browser/pre-court-check.mjs` |
| ?? | 测试与回归 | `tests/court-v31.test.mjs` |
| M | 测试与回归 | `tests/debate.test.mjs` |
| M | 测试与回归 | `tests/ui-v1-reference/state.ts` |
| ?? | 运行时美术资源 | `public/assets/ui/court-action-panel.png` |
| ?? | 运行时美术资源 | `public/assets/ui/pre-court-paper.png` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/ActionComposer.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/CaseViews.tsx` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/CourtFX.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/CourtStage.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/CourtView.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/EvidenceBook.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/EvidenceRoomView.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/EvidenceSource.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/InvestigationView.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/ReversalFeedback.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/ReviewViews.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/UISkeleton.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/archive-ui/ArchiveDialogue.tsx` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/archive-ui/archive-ui.module.css` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/court-action.module.css` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/court-fx.module.css` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/court-fx.ts` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/court-identity.ts` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/court-request-guard.ts` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/court-stage.module.css` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/live-context.ts` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/live-court-request.ts` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/live-court.ts` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/pre-court.module.css` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/state.ts` |
| ?? | 页面、共享组件与状态 | `features/ui-skeleton/use-court-submission.ts` |
| M | 页面、共享组件与状态 | `features/ui-skeleton/use-session.ts` |

明确不包含：个人.env、密钥、node_modules、.next、tsbuildinfo、完整outputs截图/JSON/日志、tmp工具、原始参考文档和外部素材目录、其他工作树的未提交内容。本报告内4张归档截图为显式选取的文档资源；运行时原图仅使用清单中的两张PNG。

## 11. 交付结论与剩余事项

当前本地版本已重新完成基础测试、构建、整合和庭前专项，可以先整理为本地检查点。仍有22个公共进展重叠文件需要在公共交付前审阅适配，合并后验证尚未执行；不能标为已完成公共集成或已push成功。特效视觉与时长、外部服务实测、真机输入和测试工具路径移植保留后续事项。
