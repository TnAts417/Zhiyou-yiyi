# 知有异议最终架构方案

版本：V1.2　日期：2026年12月5日。状态：按最新产品规则修订的架构方案；当前 UI 修改暂停，本轮未改业务代码，不代表新规则已实现。

依据：工作区《知有异议_项目说明_V1.md》正文 V1.2、初版源码 b7f468e、知乎黑客松 S3 官方资料。用户已确认公网访问、多位体验者各自单人游玩，以及 CloudBase 全栈托管、密钥云端配置。

## 1. 架构结论与交付范围

采用 **Next.js 模块化单体 + 明确的游戏状态机 + 受约束的 AI 工作流 + 可追溯的知乎证据层 + CloudBase 云托管**。

保留 React、TypeScript、Zod、App Router 和现有 CSS/SVG。将页面中的状态更新独立成领域规则，将案件内容移出通用流程。前端保存已确认游戏状态；服务端持有密钥、调用外部服务并验证结果；模型返回分析、发言和候选，由状态机决定是否提交。

| 阶段 | 交付内容 | 案件入口 |
|---|---|---|
| 比赛 P0 | 「消失的三年」完整单案：真实交锋、暂停调查、知乎证物、三行动内可选附证与搜索引导、观点更新、逆转突破、可选深化问题、判决书 | 预置 CaseDefinition |
| 最终产品 P1 | 自由议题输入、必要澄清、检索分析、开庭判断、动态案件生成 | 生成同结构 CaseDefinition，玩家确认后进入同一庭审 |

P0 必须为自由议题预留契约与边界，不能把未完成入口计入比赛交付。两阶段均不要求多 Agent 框架。比赛版本不做账号、云端游戏数据库、排行榜、支付、向量数据库、知识图谱或完整语音交互。

V1.2 业务约定：回应、追问、异议是三种主要行动；证据是行动内的可选附件，并提供搜索引导。逆转记录一次有依据的交锋突破，不改题；深化问题才使用 reframeProposal 和玩家三种决定。当前已暂停UI修改；以下契约均为后续对齐目标。首版工程强度仍以 README 的轻量实现约定为准，本修订不增加防御机制。

## 2. 官方部署核查与选择

### 2.1 核查结论

| 依据 | 已知能力或限制 | 对本项目的影响 |
|---|---|---|
| [S3 官网](https://hackathon-s3.event.zhihu.com/)及[官方技术指南](https://rcnmkynuc7as.feishu.cn/wiki/WrJswoU8EiFbkzkzSuWcl9iDnom) | 常规项目推荐 CloudBase；前端加 Node 后端、无数据库写入的项目可使用 AI Works | 两条路线均可评估 |
| 技术指南第4节与官方部署助手 1.2.2 | AI Works 目前限制业务运行时环境变量，指南提供将配置放入部署源码的处理方式 | 现有 LLM_API_KEY 等不能直接沿用；本次不采用这条路线 |
| [CloudBase Next.js 部署指引](https://docs.cloudbase.net/recipes/deploy-nextjs-to-cloudbase-run) | 支持容器运行 Next.js 全栈，并在运行时配置服务端变量 | 一个服务承载界面和 API，密钥不进源码包 |
| [CloudBase Next 框架说明](https://docs.cloudbase.net/run/develop/languages-frameworks/next) | 已有工程可通过 Dockerfile 部署 | 保留当前仓库，以构建和云端冒烟验证兼容性 |

本次从[官方版本接口](https://openapi.zhihu.com/aiworks/publish_config/skill)取得部署助手 1.2.2 文档包，核对了公告大小和 SHA-256；仅阅读，未安装或执行脚本。AI Works 交付协议的限制不能外推为 CloudBase 平台能力限制。

CloudBase 部分教程仍以 Next.js 14/15 为例；本仓库为 Next.js 16 系列。实施时验证实际版本与容器产物，不直接为匹配示例降级框架。

### 2.2 方案比较

| 方案 | 优点 | 成本与约束 | 决定 |
|---|---|---|---|
| CloudBase 云托管整体运行 Next.js | 复用工程、运行时密钥、同源访问，符合官方推荐方向 | 需要可用云环境及容器访问配置 | **采用，用户已确认** |
| AI Works 源码托管 | 可使用知乎的构建、托管及项目发布链路 | 当前协议涉及 npm 转换、特定启动约定和业务配置固化，配置会进入部署源码包 | 保留备选 |
| 云主机自行配置服务 | 环境控制充分 | 发布、运维及故障处理占用比赛时间 | 当前不采用 |

AI Works 源码托管与赛事作品提报分开考虑。CloudBase 生成公网体验链接后，按实际提报页面填写作品链接与说明，不为展示额外复制后端。

官网提交窗口为北京时间 **2026年12月5日10:00至12月7日10:00，共48小时**。原项目说明的“三天”跨三个日期，排期不能按三个完整工作日计算；部署验证应前置。

## 3. 初版复用与改造清单

| 现有代码 | 可复用内容 | 必须改造的部分 |
|---|---|---|
| components/Opening.tsx、Scene.tsx、CSS/SVG | 大厅、立场选择、法庭资产、表情 | 公开文案按案件数据渲染，首案换为「消失的三年」 |
| components/Court.tsx | 庭审、档案、旧换题机制与结算原型 | 后续拆出控制器和视图；三行动内附证；逆转结果与深化问题确认分开；本轮不修改UI |
| lib/game.ts | begin、applyMove、decide 纯函数雏形 | 明确事件、阶段和版本；取消每次提交自动 round+1 |
| types.ts、lib/game-input.ts | Game 与 Zod 校验基础 | 稳定 ID、双方论点、版本、争议单元、证据使用、请求契约 |
| lib/case.ts | 案件配置雏形 | 公开案件与私有策略分离；预置与生成案件使用同一结构 |
| lib/debate.ts | 模型裁判、对手、演示与事件过滤 | 编程关键词和固定职业换题逻辑（现归类深化问题）移出通用流程；增加支持程度与依据 |
| lib/zhihu.ts | SearchProvider、地点和模拟卡 | 真实/演示适配器分开，增加可追溯来源与实际读取范围 |
| lib/ai.ts | 服务端模型请求、JSON 解析、超时 | 传递取消信号，补上下文预算、契约校验和显式模式 |
| app/api/case、debate、investigate、verdict | 入口职责已基本分开 | 路由保持轻量，业务下沉到应用服务 |

生成中暂停、请求版本隔离、双方稳定论点 ID、独立举证记录与自由议题生成均属于待实现能力。

## 4. 总体架构与职责

```mermaid
flowchart TB
  U[玩家浏览器] --> UI[React 视图与会话控制器]
  UI --> D[游戏领域规则与状态机]
  D <--> L[本地存档与草稿]
  UI --> API[Next.js Route Handlers]
  subgraph CB[CloudBase 云托管 同一 Next.js 服务]
    API --> C[庭审服务]
    API --> I[调查服务]
    API --> V[结算服务]
    API --> T[自由议题服务 P1]
    C --> G[结果与引用验证]
    I --> G
    V --> G
    T --> G
    C --> M[模型适配器]
    I --> M
    V --> M
    T --> M
    I --> Z[知乎适配器]
    T --> Z
    K[服务端配置] --> M
    K --> Z
  end
  M --> LM[大语言模型 API]
  Z --> ZH[知乎公开内容 API]
  API --> UI
```

| 模块 | 主要职责 | 依赖边界 |
|---|---|---|
| 展示层 | 渲染、收集选择、播放可跳过的演出 | 控制器、公开契约 |
| 会话控制器 | 发行动、暂停取消、接收结果、保存 | 领域规则、请求客户端、存储适配器 |
| 领域层 | 校验事件与迁移，生成确定的已确认状态 | 共享类型和纯函数，不调用外部 API |
| 案件层 | 背景、立场、开场方向、调查策略 | 公开定义与服务端策略分离 |
| 应用服务层 | 编排庭审、调查、结算、开庭判断 | 契约、上下文构造、供应商适配器 |
| 适配层 | HTTP、鉴权、超时、外部字段映射 | 服务端配置，不处理游戏阶段 |

前端不直接调用模型或知乎。服务端不信任浏览器自行填写的来源字段。公开 CaseDefinition 不含开发用深化问题候选或私有提示词；逆转依据实际交锋，不公开预设必胜台词。

## 5. 数据模型与共享契约

TypeScript 与 Zod 按领域共同定义契约。ID 独立生成，不依赖轮次；显示文本不作为外键。

| 实体 | 关键内容 |
|---|---|
| CaseDefinition | caseId、caseVersion、origin=seed/generated、title、background、initialTopic、positions、investigationHints |
| CasePolicy | 服务端专用的开场方向、角色规则、深化问题候选方向与稳定 candidateKey，不随公开案件返回；不设固定轮数必胜逆转 |
| Session | schemaVersion、sessionId、revision、epoch、caseSnapshot、lifecycle、currentTopicId、currentIssueId、玩家立场、记录索引 |
| Topic | topicId、parentTopicId、question、建立依据；仅接受深化问题时创建新节点，逆转不改 Topic |
| Issue | issueId、topicId、number、主要论点引用、pendingQuestion、status；一个 Issue 对应一轮主要交锋 |
| Message | messageId、actionId、topicId、issueId、speaker、原始文本、引用；已确认消息不覆盖 |
| Claim / ClaimRevision | claimId、owner=user/opponent、topicId、原消息及逐字定位、revisionId、text、status、理由；双方均建档 |
| SourceSnapshot | snapshotId、provider、ContentID、ContentType、原文标题与URL、作者、接口时间、fetchedAt、实际文本、readScope、contentHash、来源回执 |
| EvidenceCard | evidenceId、snapshotId、展示标题、摘要、材料类型、相关性、局限、可定位摘录 |
| EvidenceCollection | evidenceId、收录时间、玩家笔记、当前可选状态；取消收录不删除历史引用 |
| CourtTurn | actionId、actionType=respond/press/object、目标论点、text、可选 evidenceAttachment；举证不进入 actionType 枚举 |
| EvidenceUse | useId、原行动 actionId 与 actionType、目标 claimId 与 revisionId、证据片段、玩家说明、裁判反馈；附证不生成独立行动 |
| EvidenceSearchGuide | 原行动、目标论点、草稿、待证问题、可编辑关键词、地点建议；嵌入原有调查规划，不另起外部服务 |
| Assessment | supportLevel、reason、targetRefs、basisRefs、论点变更建议、对手具体让步；一般得到支持不等于已形成逆转 |
| ReversalEvent（逆转事件） | eventId、actionId、topicId、issueId、被击破的 targetClaimId、basisRefs、reason、对手受挫/让步内容；不携带新辩题 |
| ReframeProposal / Decision（深化问题） | candidateKey、原辩题、新框架、实际依据、新立场选项、接受/保留/搁置决定；英文 reframe 仅指深化问题 |
| Achievement | 类型、理由、依据消息/观点变更/证据使用 ID |
| ResumeSnapshot | 原 Topic、Issue、活动与目标论点、待回答问题、原行动类型、草稿、可选附证与说明、未完成行动 |
| ActionIntent / RequestAttempt | 逻辑行动 ID、不可变输入指纹；网络尝试另含 attemptId、dispatchRevision、epoch、作用域与状态 |
| Verdict | 冻结快照版本、摘要、理由、共识、分歧、条件化结论、证据使用、观点变更、reversals逆转列表、reframes深化问题及玩家决定、成就、未决问题 |

观点状态为有效、撤回、搁置或被修订；裁判支持程度为得到支持、部分支持、尚不支持、暂无法判断、无需裁定。依据不足不会自动把玩家观点变成已撤回。

## 6. 状态机、暂停与一致性

### 6.1 三类状态分开管理

生命周期为 preparing → active → closing → closed。视图为大厅、案件确认、庭审、调查、深化问题确认、判决书；逆转是庭审中的结果事件或覆盖演出；网络状态独立，不能用一个 busy 布尔值控制所有动作。

已确认状态保存实际消息、观点、证据使用和决定。草稿、调查工作区、选证独立保存。AbortController、Promise、定时器只在内存存在，不序列化。

```mermaid
stateDiagram-v2
  [*] --> 案件确认
  案件确认 --> 庭审: 选立场并完成开场
  庭审 --> 调查: 暂停并保存快照
  调查 --> 庭审: 恢复同一交锋
  庭审 --> 逆转反馈: 已提交行动实质击破对手论点
  逆转反馈 --> 庭审: 同题继续或跳过演出
  庭审 --> 深化问题确认: 原题框架需要深化
  逆转反馈 --> 深化问题确认: 同次结果另有深化建议
  深化问题确认 --> 庭审: 保留或搁置
  深化问题确认 --> 新题开场: 接受深化并选择立场
  新题开场 --> 庭审: 开场成功
  新题开场 --> 调查: 暂停待完成开场
  调查 --> 新题开场: 恢复待开场操作
  庭审 --> 结算生成: 确认结束
  调查 --> 结算生成: 确认结束
  深化问题确认 --> 结算生成: 确认结束
  结算生成 --> 结算生成: 失败重试
  结算生成 --> 判决书: 完整结果通过校验
```

### 6.2 轮次规则

首条对手主要论点建立 Issue 1。回应、追问、异议三行动及其中的可选附证、观点变更与调查均可停留在同一 Issue；附证与原行动共用一次提交，不额外计行动或轮次。玩家点击“进入下一争议”，下一主要论点成功生成后，才关闭旧 Issue、建立下一 Issue 并加一。

接受深化问题先保存玩家决定和新 Topic，再生成新题开场；开场成功时建立新 Issue 并加一。失败则保留决定，显示“新辩题待开场”供重试。模型只能建议下一争议，不替玩家推进。3—5轮是体验建议，不是逆转、深化问题或结案倒计时。逆转本身不新建 Topic、不自动增轮、不强制结案。

### 6.3 暂停生效顺序

1. 立即提交 PAUSE_COURT，保存恢复快照，增加 revision 与 epoch，进入调查视图。
2. 使庭审当前 attempt 失效，再用 AbortController 尽力取消请求。
3. 保留未完成行动 ID、行动类型、目标、草稿、选证及关联说明，半个模型结果不写入正式笔录。
4. 调查只更新结果与收录，不改发言、待回答问题或轮数。
5. 返回恢复原 Topic、Issue、原行动类型、草稿、目标和可选附证，不自动发送行动。

active 生命周期内生成下一争议或新题开场时，同样允许暂停；尚无新 Issue 时保存待开场 Topic 和 opening 行动，返回后等待玩家重试。尚未正式开庭的案件准备页不强加调查。

外部服务可能仍完成调用，因此暂停保证来自提交门禁。[AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort)用于取消网络操作，不能代替业务状态校验。

### 6.4 提交与重试

庭审和结算结果必须同时匹配 sessionId、当前 actionId/attemptId、dispatchRevision、epoch 和允许的阶段，并确认该行动未提交、引用均有效，才能一次性写入整组结果。

调查另按 investigationRequestId、queryVersion、暂停 epoch、原 Topic/Issue 校验；收录旧卡不应让另一条有效查询无故失效。换词或离开调查后，旧搜索不能覆盖新结果。

原样重试沿用 actionId，建立新的 attemptId，并携带重试时的 dispatchRevision。改变文本、目标、选证或庭审语义上下文时新建行动。服务端缓存逻辑结果，不缓存旧网络尝试的提交信封。

一次行动生成的消息与事件使用稳定标识，按 actionId 归组去重。acknowledge_change 只追加对已保存观点变更的 AI 反馈，不再次追加玩家原始变更，避免本地命令与网络回应重复入账。

例：行动 A 从41/8版本发出；暂停变为42/9；收录和恢复变为44/10。旧响应始终不提交。原样重试 A 使用新 attempt 和44/10，校验成功后只入账一次，并继续当前 Issue。

服务端有界、短期 ActionRegistry 合并相同行动与输入指纹。缓存失效、进程重启后可能重新调用模型。保证同一存档的一次行动最多提交一次，不承诺外部计费调用在所有故障下严格一次。

### 6.5 观点变更、结案与恢复

玩家修正、撤回、搁置自己的观点是本地明确命令，立即保存原版本、变更和实际理由，不需要对手许可。理由可为空；不编造动机，不自动授予自省成就。后续 AI 反馈失败不撤销已确认变更。

确认结束先使未完成庭审请求失效，冻结快照并进入 closing。判决书失败仍可重试，不偷偷恢复交锋。

存档按 schemaVersion 保存案件快照；原方案基线为2。后续实现新事件结构时再按实际契约处理版本，当前不改存档代码。旧reframe记录只表示深化问题，不能回填成逆转成功。旧编程案存档不自动转为「消失的三年」，保留旧键并明确版本差异。读取先校验；未完成请求恢复为待重试。写入失败保留内存状态并提示无法保证刷新恢复。

本地记录按 sessionId 分隔，草稿独立保存；同一会话多标签页检测版本冲突，禁止旧整包覆盖。首版提供同一浏览器环境的恢复，不提供跨设备同步。[localStorage 说明](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)。

## 7. AI 与证据工作流

### 7.1 庭审

输入与引用验证 → 当前争议上下文 → 模型 → 结构、逐字引用与边界校验 → 可提交结果。

默认一次结构化调用返回 assessment、opponentReply、claimProposals、achievementProposals、reversalEvent（可空）和 reframeProposal（深化问题候选，可空）。两个事件字段独立，不共用同一个 isReversal 布尔值。裁判与对手在结构和展示上分开，减少两次串行等待；这不等于两个独立模型相互审查。验收若发现角色互相迎合或裁判质量不足，再在相同服务契约内部拆成两次调用。

简短澄清可不展示冗长裁判说明。主张提取须定位真实发言；问句或含糊表达不能强行补成完整立场。对手被指出漏洞后可以收窄或撤回；已撤回主张在新条件下重提须说明条件差异。

上下文包括当前 Topic/Issue、双方有效论点、相关撤回与修正、近期交锋、待回答问题、实际选用或此前使用的证据、已处理候选。早期对话可压缩成带引用摘要，但原始记录不删除，旧题观点不自动变成新题结论。

### 7.2 暂停调查

统一流程：原行动/目标/草稿与可选补证引导 → 暂停上下文与调查目标 → 地点策略与查询 → 知乎搜索 → 去重、来源标准化 → 实际文本整理 → 目标3—5张卡 → 玩家决定收录。结果不足时按实际数量展示。

四地点仅改变策略：研究档案馆偏概念与研究线索，证人访谈室偏真实经历，反例实验室偏边界和反例，观点交流所偏多元评价标准。不能只搜有利材料。

快速模式自动选策略和词；自主模式选择地点、补充目标；深度模式优先采用可修改的关键词。三种模式共享适配器与契约。默认一次搜索，扩展由明确需要或玩家继续调查触发，不隐藏地无限多跳。

知乎官方技能的 [HTTP API 资料入口](https://developer.zhihu.com/docs?key=zhihu_cli)已说明公开搜索、Bearer 与秒级时间戳约定，字段包括 ContentID、ContentType、Title、ContentText、Url、AuthorName、EditTime。实际接入按响应映射：ContentText 按摘要处理，EditTime 不擅自认作首次发表时间，来源URL保留原始溯源参数。

服务端对 SourceSnapshot 规范字段和内容摘要签名，举证时验证回执，从原始文本构造输入，不信任客户端改写的摘要或来源模式。回执证明经过适配器接收，不证明材料主张属实。签名密钥放云端服务配置。

模型只输出 snapshotId、摘要、类别、相关性、局限和可定位摘录；原文标题、作者、URL及来源模式由适配器填充。摘录必须存在于实际文本。readScope 区分 search_excerpt、partial_body、full_body、demo；搜索摘要与用户打开网页均不能标作系统已读全文。

成功空列表与授权、限流、超时等失败分开。真实搜索失败不切虚构卡。整理失败时可展示已取得的原始来源与摘要并说明未完成整理，不制造替代卡片。

### 7.3 行动内举证、逆转与深化问题

#### 行动和证据的关系

回应 respond、追问 press、异议 object 是唯一三种玩家主要行动。evidenceAttachment 是可选字段，P0优先单卡；不再设置独立 present_evidence 行动。玩家的自述或假设例子可以直接写进文本，不伪装成系统检索的外部来源。

一次提交同时携带 actionType、目标、text 以及可选 evidenceAttachment（evidenceId、与目标的关联说明）。说明可以来自同一份陈述，不要求重复填表。EvidenceUse归属于原actionId，不能因附证额外发送一次庭审请求或增加一轮。收录、选中和打开来源均不生成EvidenceUse。

需要补证时，结合原行动、目标论点和草稿展示待证问题、可编辑检索方向/关键词与推荐地点，提供“选已有证物”及“去查证”。去查证复用PAUSE_COURT和调查服务；返回恢复原行动与草稿，不自动提交。引导不承诺存在有利材料，可先由已有上下文组织，必要时随调查规划同次生成，不新增多Agent或外部API。

#### 逆转：ReversalEvent

实际提交的有力回应或异议，或带有强证据的行动，实质击破对手的当前关键论点，并促使对手明显收窄、撤回或承认关键漏洞时，可以产生 reversalEvent。无外部材料的严密推理也能触发；带证据追问若实际形成同等击破，适用同一标准。普通部分支持、礼貌赞同、问句澄清、按键或收录不等于逆转。

模型返回可空事件建议，包含触发actionId、目标claimId、理由、真实发言/已正式使用证据引用及对手具体让步。服务端完成已有的结构与引用校验后，随该次行动一次提交分析、对手发言、论点更新和逆转事件；对手台词须呈现相应受挫或让步。首版使用这些语义依据，不引入胜率分数、复杂阈值或固定轮数判定。

前端播放逆转反馈，可跳过；事件仍保存在本场记录。它不创建Topic、不改玩家立场、不弹“接受/保留/搁置”、不自动结案。同一actionId的结果不能重复记录同一事件。

#### 深化问题（暂定名）：ReframeProposal / Decision

当实际交锋揭示原题的前提、定义、适用范围或评价尺度不足时，独立返回 reframeProposal，附原题、新问题、依据及立场选项。它可由玩家或对手的讨论形成，但不以逆转成功为前提，也不因为有逆转就必然产生。

P0在私有配置准备一条带candidateKey的深化方向，实际依据充分才提出。接受深化创建新Topic，旧论点保留原归属；保留或搁置不改题。保存玩家决定，避免相同候选反复弹出。旧代码中reframe语义统一归入深化问题，不能据其旧中文名称生成ReversalEvent。

两个事件可同时返回，也可只返回其中之一或都为空。同时发生时先展示逆转的击破/让步，再征询是否接受深化；拒绝深化不会抹掉已发生的逆转。需要改题的决定始终来自玩家。

#### 成就

四类成就保持各自的行为依据：求证者需要真实来源与正式使用，自省者需要本人观点变更和理由。逆转、深化问题、收录或打开来源不自动授予全部成就。

### 7.4 自由议题 P1

议题输入 → 必要的检索词规划 → 真实知乎材料 → 开庭判断与案件草案 → 玩家确认题意与立场 → 同一庭审引擎。

三种业务结果为 ready、needs_clarification、insufficient_material。网络、授权及额度问题是 service_error，不能冒充“不适合讨论”。ready 返回 CaseDefinition 与来源依据；需澄清则提出具体问题后重新评估；材料不足则说明缺口、允许改题或补充搜索。

不要求双方材料数量相等，不为明确事实强造对立，不擅自替换用户想讨论的问题。动态案件不预设结局；首轮参考材料不自动计作玩家正式举证。

### 7.5 结算

判决书从冻结的已确认记录生成：真实发言、原行动内的 EvidenceUse、观点版本、逆转事件、深化问题及玩家决定与成就。逆转记录击破和对手让步；深化问题记录题目变化及决定，两者分别展示。系统按引用补全原文入口，模型不自由生成链接。共识需双方明确表述；没有共识、逆转、深化问题或最终观点时分别按实际呈现。

长场次按 Issue 组织输入，达到预算时优先保留引用与关键变化，必要时分段归纳再汇总。原始记录保留，输出通过 Zod 与引用校验后才成为正式结果。

## 8. 内部接口与模式

| 接口 | 输入重点 | 输出重点 | 阶段 |
|---|---|---|---|
| GET /api/case?id=… | 案件 ID | 不含私有策略的 CaseDefinition | P0沿用 |
| POST /api/debate | operation保留opening/respond/next_issue/acknowledge_change；玩家行动的actionType仅respond/press/object，附可选evidenceAttachment、行动标识、快照和目标 | 经校验的分析、发言、主张、reversalEvent、独立reframeProposal与提交结果 | P0待扩展 |
| POST /api/investigate | 暂停上下文、原行动类型、目标论点、草稿、待证问题、地点、模式、可编辑关键词、请求ID | 搜索引导、实际查询、来源快照、卡片、读取范围与错误 | P0待扩展 |
| POST /api/verdict | 冻结版本、整场记录、可选最终观点 | 判决书与引用 | P0扩展 |
| GET /api/capabilities | 无密钥内容 | 模型与证据分别的 real/demo/unavailable 模式 | P0新增 |
| GET /api/health | 无 | 健康与非敏感版本信息，不调用计费服务 | P0新增 |
| POST /api/topics/prepare | 议题、澄清回答、已取得材料 | 开庭判断与公开案件草案 | P1新增 |

统一 requestId、schemaVersion。错误含 code、面向玩家的 message、retryable，区分 INVALID_INPUT、INVALID_REFERENCE、CONFIG_MISSING、UPSTREAM_AUTH、RATE_LIMITED、UPSTREAM_TIMEOUT、INVALID_MODEL_OUTPUT、SERVER_BUSY。失效响应由本地门禁丢弃，不能覆盖当前界面的错误或状态。

模型与证据模式独立：真实模型加演示证据分别标明。缺配置可以明确进入演示；真实模式运行失败不静默降级。演示与真实适配器遵守同一契约。

## 9. 目标工程组织

按模块逐步迁移，避免先做全仓搬家。

```text
app/
  page.tsx
  api/{case,debate,investigate,verdict,capabilities,health}/route.ts
  api/topics/prepare/route.ts                     # P1
components/
  court/                                         # 三行动、可选附证、双方论点、笔录及逆转反馈
  investigation/                                 # 地点、查询、结果与档案
  case-entry/                                    # 大厅与案件确认
  reframe/                                       # 深化问题候选与三种决定
  verdict/
  Scene.tsx                                      # 复用资产
features/session/
  GameProvider.tsx                               # Context与reducer连接
  useGameController.ts                           # 行动和生命周期
  request-controller.ts                          # 取消、失效、重试
  storage.ts
lib/contracts/                                   # case/session/court/evidence/verdict
lib/domain/                                      # 纯状态、观点、引用、轮次和成就
lib/cases/                                       # 公开目录与预置案件
lib/server/
  services/{court,investigation,verdict,intake}.ts
  providers/{llm,zhihu,demo}.ts
  cases/                                         # 私有策略
  prompts/
  context.ts
  validate-result.ts
  action-registry.ts
  source-receipt.ts
  config.ts
tests/{domain,contracts,e2e}/
public/assets/
```

服务端目录建立 server-only 边界；共享契约与领域层不导入密钥、私有策略或供应商客户端。原 lib/game.ts、ai.ts、debate.ts、zhihu.ts 可在迁移期间充当薄适配入口，调用迁移结束后删除旧实现，避免两套规则并存。

## 10. CloudBase 公网部署

采用 **CloudBase 云托管容器服务整体运行 Next.js**。不将带 Route Handlers 的工程静态导出，不另建 Python/Express 后端。

| 项目 | 设计决定 |
|---|---|
| 构建 | 保留 pnpm 锁文件，固定包管理器版本、冻结安装；本地与镜像使用一致 Node 22 主版本 |
| 产物 | standalone，镜像带上所需 .next/static、public，执行生成的 server.js |
| 监听 | 容器与云服务端口一致，建议3000，监听0.0.0.0；不混用 AI Works HTTP函数的9000协议 |
| 配置 | LLM_API_KEY、LLM_BASE_URL、LLM_MODEL、ZHIHU_ACCESS_SECRET、SOURCE_RECEIPT_SECRET 仅服务端读取；生产在云端运行时配置 |
| 密钥边界 | 不进入 NEXT_PUBLIC_*、构建参数、Git、源码提交包或前端响应；.env.local只作本地配置 |
| 数据 | 游戏存档在浏览器，不依赖容器磁盘保存会话，不写本地游戏数据库 |
| 网络 | 默认完整JSON响应与加载阶段提示，验证后提交；首版不依赖WebSocket或半截JSON流推进 |
| 实例 | 首版先验证单应用实例服务多位玩家；有界缓存按会话与行动隔离，只作优化 |
| 扩展 | 增加实例前复核共享限流与幂等；按需替换 ActionRegistry，不能把进程缓存当跨实例保证 |
| 保护 | 请求体与上下文长度限制、上游超时、匿名客户端限频、全局并发上限；超限可重试，不影响轮数 |
| 观测 | requestId、用途、模式、耗时、错误码；不默认记录完整玩家文本、Token或密钥 |
| 发布 | 先验证外网、运行时配置与真实调用，再做完整试玩；保留上一稳定版本供回退 |

缓存丢失只能影响速度和可能的重复外部调用，不能造成游戏状态丢失。目标云环境实际验证请求时间限制、模型超时和外部服务连通性。CloudBase 是部署基础设施，不额外增加一类核心业务内容API。

## 11. 四人分工与实施顺序

| 负责人 | 主责范围 | 交付 |
|---|---|---|
| 成员1 | components/court、公开首案内容、全局视觉 | 法庭、目标论点交互、双方内容与视觉标准 |
| 成员2 | session/court契约、domain、features/session、庭审服务与模型适配 | 状态契约、暂停轮次、庭审结果和认知提交 |
| 成员3 | evidence契约、知乎适配、调查服务、调查界面、来源回执 | 真实查询、证物与EvidenceUse契约、调查异常 |
| 成员4 | case-entry、reframe（深化问题）、verdict、逆转演出、部署文件和联调 | 大厅、判决书、两类独立事件展示、可用公网链接 |

成员2维护共享会话契约，成员3维护来源契约，两者先对齐目标论点和引用格式。跨模块字段统一评审，合并负责人由团队指定，不假设成员背景。

| 顺序 | 完成标准 |
|---|---|
| 1 工程与契约，同时验证部署 | Next.js在CloudBase启动；状态与来源契约明确；双方可进入新案；密钥及外网可用 |
| 2 端到端闭环 | 演示适配器串起三行动、补证引导、暂停、调查、收录、恢复原行动、按需附证、观点变更与结算，晚到响应不能提交 |
| 3 真实服务替换 | 自由回应与真实证据影响交锋；支持范围、失败与空结果准确呈现 |
| 4 认知机制与验收 | 有据逆转突破、深化问题三种决定、两事件独立性、四成就、刷新与多用户隔离通过试玩 |
| 5 截止前冻结与提报 | 稳定线上版本、计划书和演示材料完成，预留提报及故障处理时间 |

每阶段整合成可运行版本。P1自由议题在P0稳定后按独立入口实施；语音、复杂动画、多卡对照、分享图片和云端历史排在完整闭环之后。

## 12. 需求覆盖与验收

| 原说明验收项 | 架构保证 | 验证方法 |
|---|---|---|
| 1 双方开场 | 案件契约、opening与私有策略隔离 | 正反两条流程，首屏无候选泄露 |
| 2 三行动与自由交锋 | respond/press/object及各自的可选附证 | 三行动均可带证或不带证；无第四个举证行动，旧撤回主张不复活 |
| 3 随时暂停 | 独立控制器与快照 | 开场、追问、举证后暂停，轮数不变 |
| 4 生成中暂停与去重 | epoch、attempt、revision、已提交行动 | 延迟与倒序响应，只入账一次 |
| 5 四地点三模式 | 同一调查服务与策略 | 契约测试和切换试玩 |
| 6 来源与读取范围 | SourceSnapshot、回执与引用校验 | 摘要、缺作者、无正文、演示及篡改样例 |
| 7 不收录返回、收录不举证 | 工作区、Collection与EvidenceUse分离 | 空手返回、重复搜索、收录后普通回应 |
| 8 原位置与草稿 | ResumeSnapshot与独立草稿 | 暂停、刷新、返回核对目标和文本 |
| 9 行动内附证与搜索引导 | 目标、说明、EvidenceUse共用原actionId、调查规划 | 待证问题/关键词/地点可改，调查往返恢复原行动，附证不重复提交，五类分析按实际支持程度 |
| 10 观点历史 | 本人命令与不可变版本 | 空理由、修正、撤回、搁置 |
| 11 深化问题与决定 | ReframeProposal、candidateKey、Topic树 | 接受才改题；保留/搁置不改题，抑制同一候选重复弹出 |
| 12 无事件也结案 | 冻结快照与两类独立事件记录 | 无证物、无共识、无逆转/深化问题、坚持原立场 |
| 13 刷新与异常 | 存档、请求恢复、稳定错误码 | 超时、授权、限流、空结果及刷新中断 |
| 14 真实与演示 | capabilities和独立模式 | 真实模型加演示证据、缺配置、运行失败 |
| 15 逆转突破 | ReversalEvent绑定实际行动、被击破论点与对手让步 | 无卡强论证/带证强论证可触发；普通澄清、按异议或收录不触发；题目不变 |
| 16 两事件独立 | reversalEvent与reframeProposal独立字段 | 仅逆转、仅深化、都有、都无四种情况；同时满足先反馈逆转再征询深化 |
| 公网多位单人体验 | 同源部署与sessionId隔离 | 独立浏览器同时游玩不串会话 |
| P1自由议题 | 三态判断、同一案件契约 | 清晰、过宽、资料不足和服务错误分别验证 |

领域测试覆盖状态不变量；契约测试覆盖结构、来源与引用；浏览器端到端测试覆盖玩家主链路。固定语义样例与真实试玩共同验证模型效果，不以关键词命中代替语义验收。

## 13. 已决事项与联调条件

已决：单仓库、CloudBase云托管、云端密钥、本地存档、P0单案/P1自由议题、模型不直接修改状态、来源从适配器继承、暂停有版本门禁、无独立Agent平台、三行动可选附证、逆转与深化问题独立。

实际联调确认：团队云环境和资源配置、模型结构化输出与耗时、知乎搜索授权与实际响应、云端到两类API的网络、最终公网体验入口。都有明确验证路径，架构阶段无需读取密钥或创建云资源。

本次仅修订相关文档，未修改UI或业务代码、读取实际密钥、创建云资源或提交作品。当前原型旧四行动和旧换题“逆转”仍待后续按V1.2改造。实施以团队评审后的契约和验收标准为准。
