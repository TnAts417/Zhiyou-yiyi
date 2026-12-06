# 知有异议 · V0 UI 框架说明

日期：2026年12月6日  
用途：记录当前已实现的UI结构、文件职责和数据关系，作为后续修改与丰富体验的基础。

本文的 **V0 指当前UI实现基线**，对应现有V1.2本地骨架。项目说明和架构说明中的V1.3“大门入场＋大厅分流”尚未实现。本文记录现状，不将后续设计当作已经存在的功能。

项目位置：`D:\ChatGPT\黑客松\Zhihu-yiyi`。下文文件链接均相对于本文位置，便于在仓库中阅读。

## 1. 整体结构

当前UI使用Next.js、React、TypeScript、CSS Modules和SVG构建。所有游戏视图位于 **`/ui` 一个网址内**，通过状态切换显示内容。

| 部分 | 负责什么 |
|---|---|
| 页面入口 | 将UI模块挂载到`/ui` |
| 游戏外框 | 顶部信息栏、当前视图、菜单、笔录和本地保存 |
| 场景视图 | 议题准备、法庭、调查、证物室等具体界面 |
| 状态与数据 | 当前案件、草稿、证物、搜索历史及事件记录 |
| 展示基础 | 场景分层、角色占位、对白、弹窗、样式和素材槽 |

```mermaid
flowchart TD
    P["/ui 页面入口"] --> U["UISkeleton：游戏外框"]
    U --> V["8 个场景视图"]
    V --> C["场景 / 对白 / 弹窗 / 素材槽"]
    V -->|"玩家操作 dispatch"| R["state.ts：状态更新"]
    R -->|"新的 state"| U
    U <--> S["storage.ts：本地存档"]
    F["fixtures.ts：示例与引导"] --> V
    A["assets.ts：素材配置"] --> C
    CSS["CSS Modules：布局与动效"] --> V
```

## 2. 入口与核心文件

UI主要代码集中在`features/ui-skeleton/`。

| 文件 | 当前职责 |
|---|---|
| [app/ui/page.tsx](../../app/ui/page.tsx) | `/ui`路由入口，加载UI根组件；设置页面标题与描述 |
| [UISkeleton.tsx](../../features/ui-skeleton/UISkeleton.tsx) | UI总入口：创建状态、切换场景、显示顶部栏、菜单与笔录，加载和保存本场进度 |
| [state.ts](../../features/ui-skeleton/state.ts) | 定义数据类型、初始状态、操作事件和reducer；也保存当前MVP案件与模拟证物数据 |
| [fixtures.ts](../../features/ui-skeleton/fixtures.ts) | 场景名称、四个调查地点、五段预写交锋、成就占位及搜索引导 |
| [storage.ts](../../features/ui-skeleton/storage.ts) | 本场状态序列化与读取校验 |
| [components.tsx](../../features/ui-skeleton/components.tsx) | 共用的场景、素材槽、角色占位、对白和弹窗 |
| [ui-skeleton.module.css](../../features/ui-skeleton/ui-skeleton.module.css) | 游戏外框、所有场景布局、颜色、响应式适配与动效 |
| [assets.ts](../../features/ui-skeleton/assets.ts) | 正式素材的配置入口，定义素材名称、路径、类型与规格 |

旧Demo仍由[app/page.tsx](../../app/page.tsx)加载原来的`components/Court.tsx`。当前`/ui`使用自己的状态和组件体系，尚未调用仓库现有的业务API。

全局布局由[app/layout.tsx](../../app/layout.tsx)提供，并引入[app/globals.css](../../app/globals.css)。新UI的主要布局与视觉由自身的CSS Module管理。

## 3. 当前八个视图

| 状态标识 | 视图与文件 | 当前内容 |
|---|---|---|
| `lobby` | [CaseViews.tsx](../../features/ui-skeleton/CaseViews.tsx)中的`LobbyView` | 标题画面、自主议题按钮、「消失的三年」案卷、继续本场 |
| `intake` | [TopicIntakeView.tsx](../../features/ui-skeleton/TopicIntakeView.tsx) | 议题、个人情况、澄清、开庭状态预览、可编辑双方观点 |
| `stance` | `CaseViews.tsx`中的`StanceView` | 阅读背景、选择探索立场、填写初始想法 |
| `court` | [CourtView.tsx](../../features/ui-skeleton/CourtView.tsx) | 法庭背景、对手角色、议题、对白、三行动、调查和结案入口 |
| `investigation` | [InvestigationView.tsx](../../features/ui-skeleton/InvestigationView.tsx) | 四地点、调查目标与关键词、模拟结果、主动收录 |
| `evidence-room` | [EvidenceRoomView.tsx](../../features/ui-skeleton/EvidenceRoomView.tsx) | 本次选证、已收集证物、搜索历史和历史使用 |
| `deepening` | [ReviewViews.tsx](../../features/ui-skeleton/ReviewViews.tsx)中的`DeepeningView` | 新问题及依据、接受／保留／搁置 |
| `verdict` | `ReviewViews.tsx`中的`VerdictView` | 议题与立场、本场发现占位、探索记录三章 |

**当前`lobby`是标题入口，尚不是V1.3方案中拥有三个地点入口的案件大厅。**

### 3.1 当前实际路径

- 自主议题：标题入口 → 议题及情况填写 → 观点确认 → 立场选择 → 法庭。
- 展示案件：标题入口 →「消失的三年」立场选择 → 法庭。
- 法庭可直接进入调查或证物室。
- 调查及相关窗口也可直接进入证物室。
- 证物室退出时，通过`room.from`返回法庭或调查。
- 逆转在法庭内以弹窗呈现；深化问题目前使用独立视图。

这些切换由根组件根据`state.screen`进行条件渲染，网址保持`/ui`。

## 4. 法庭内部的组件关系

法庭的主要界面由`CourtView`组织，具体操作交给以下组件：

| 文件 | 职责 |
|---|---|
| [ActionComposer.tsx](../../features/ui-skeleton/ActionComposer.tsx) | 回应／追问／异议的陈述窗口，包含草稿、可选附件和常显取证引导 |
| [DemoScenes.tsx](../../features/ui-skeleton/DemoScenes.tsx) | 选择并载入MVP的预写交锋片段 |
| [ReversalFeedback.tsx](../../features/ui-skeleton/ReversalFeedback.tsx) | 展示被击破论点、突破依据和对手让步 |
| [EvidenceBook.tsx](../../features/ui-skeleton/EvidenceBook.tsx) | 当前负责案情与庭审笔录，包含个人情况和陈述历史 |

`EvidenceBook`的文件名沿用了早期命名，完整证物管理现在由`EvidenceRoomView`承担。笔录弹窗由UI根组件打开。

三种主要行动共用一个陈述组件，区别主要体现在问题提示和搜索方向。证据作为当前行动的附件，随陈述一次提交。

## 5. 状态如何驱动界面

根组件使用`useReducer`保存本场状态，再把`state`和`dispatch`传给各视图。当前没有额外的全局状态库。

一次典型交互为：

**玩家输入陈述 → 发送`draft`事件 → reducer更新`state.draft` → 陈述窗口重新显示内容。**

视图接收的共用属性由`ViewProps`定义，包含本场状态和事件派发函数。

### 5.1 主要状态分组

| 状态组 | 关键字段 | 用途 |
|---|---|---|
| 场景 | `screen` | 决定当前显示哪个视图 |
| 当前案件 | `activeCase` | 保存题目、背景、两方立场、个人情况和开场目标 |
| 议题准备 | `intake` | 保存输入、澄清、预览结果及双方观点草稿 |
| 当前行动 | `action`、`target`、`draft`、`composing` | 保存正在准备的陈述 |
| 证物 | `evidenceCards`、`collectedIds`、`selectedEvidenceId` | 区分所有卡片、主动收录和当前附件 |
| 搜索 | `searchHistory`、`research` | 保存查询记录、当前关键词、地点、结果窗口与选中材料 |
| 庭审记录 | `messages`、`reply`、`courtSpeaker` | 保存陈述、预写回应和当前查看哪一方对白 |
| 认知事件 | `reversals`、`pendingDeepening`、`deepeningRecords` | 分别保存逆转和深化问题 |
| 管理室 | `room.from`、`room.tab` | 保存当前管理分区及退出目的地 |
| 结案 | `initialThought`、`finalThought` | 保存玩家前后填写的看法 |

证物遵循这条关系：

**搜索得到 → 玩家收录 → 选择为附件 → 随行动提交。**

四步分别保存。搜索、收录和选中均不会自动提交，历史使用从实际提交的陈述记录派生。

### 5.2 共享状态与局部状态

根组件使用`key={state.screen}`切换场景，因此旧视图会卸载。放在视图内部`useState`中的数据，重新进入时可能重置。

目前管理室的阅读卡片、判决书当前章节等仍有局部状态；必须跨场景保留的内容，应放入本场共享状态。

已放入共享状态的内容包括草稿、最新选证、当前调查窗口及结果选择，以及正在回看哪一方对白。角色提示动效、演示片段窗口开关等短暂显示状态保留在组件内。

## 6. 画面、素材和动效

### 6.1 共用展示组件

| 组件 | 用途 |
|---|---|
| `Scene` | 铺设背景素材、暗角及场景子层 |
| `AssetSlot` | 有素材路径时显示图片，路径为空时显示代码占位 |
| `CharacterSketch` | 原创SVG律师占位，支持受挫表情差异 |
| `Dialogue` | 姓名牌、对白、打字机效果，点击可显示全文 |
| `GameDialog` | 基于原生`dialog`的窗口，支持关闭与Esc |
| `PreviewTag` | 标记模拟材料、预写片段和流程预览 |

### 6.2 场景层次与布局

法庭从后到前的层次为：

**背景 → 角色 → 桌沿前景 → 议题与对白 → 行动栏 → 弹窗。**

整个UI使用固定视口游戏外框。桌面端主要通过分层定位表现舞台；较窄屏幕调整排列，长文本和证物详情在面板内部滚动。

主要样式入口包括：

- `.root`：整体视口、配色变量与基础控件。
- `.gameHud`：顶部信息栏。
- `.gameViewport`：游戏内容区域。
- `.screenTransition`：当前场景的入场效果。
- `.scene`：背景与场景分层。
- `.courtCharacter`、`.courtForeground`、`.courtBottom`：法庭人物、桌沿与对白操作区。
- `.intakeScreen`、`.roomScreen`：议题准备与证物室外框。
- `.roomBody`：证物室内部内容布局。

### 6.3 素材槽位

现有17个图像槽位：

| 类别 | 数量 | 内容 |
|---|---:|---|
| 背景 | 8 | 标题、法庭、四调查地点、证物室、深化问题 |
| 角色 | 4 | 常态、思考、反驳、受挫 |
| 证物 | 3 | 时间账本、成长路径、评价尺度 |
| 封面 | 1 | 「消失的三年」 |
| 前景 | 1 | 法庭桌沿 |

这些槽位的`src`当前全部为`null`。正式文件可放入[public/assets/ui](../../public/assets/ui)，再配置素材路径。

背景与前景主要使用16:9画布，角色使用3:4透明画布，封面使用4:5。各角色姿态应保持相同画布、缩放与脚点。具体交付规格和后续素材建议见[UI素材清单](UI素材清单.md)；其中新增的大门／大厅素材建议不代表已经接入当前槽位。

### 6.4 当前动效

现有动效包括场景淡入与轻微缩放、窗口入场、对白打字机、异议起手、逆转文字和深化问题装饰。已设置减少动态效果规则。

**大门开合、镜头入门和大厅门牌引导尚未实现。** 音频播放、角色口型及额外镜头也尚未接入。

## 7. 本地数据与演示范围

### 7.1 本场保存

当前本场状态保存在浏览器`localStorage`，键名为：

```text
zhiyou-ui-session-v1
```

页面加载时读取并校验，后续共享状态变化时保存。新场次会替换当前场次，没有跨设备同步或云端历史。存档结构校验集中在读取边界，由现有Zod依赖完成。

### 7.2 数据实际放在哪里

- MVP案件和模拟证物原始定义在`state.ts`中的`mvpCase`、`mvpEvidence`。
- 场景名称、调查地点、预写交锋和搜索引导在`fixtures.ts`中。
- 自主议题的结构卡片由`confirm-intake`分支创建。
- 搜索记录在`searchHistory`中按次追加。
- 历史证物使用从已提交的`messages`派生。

修改案件内容时，应先区分这些位置，避免只修改示例配置的别名而漏掉实际数据来源。

### 7.3 当前演示边界

自主议题的五种开庭结果由玩家明确选择预览；调查结果也是模拟成功、空结果或失败。自由陈述只写入笔录。

逆转和深化结果来自主动载入的预写片段，尚未接入真实AI判断与知乎检索。修改片段的陈述、行动或附件后，会取消预写结果标记，恢复自由输入。

自选议题使用本题、个人情况及结构卡片，不提供读研专属的预写交锋结果。当前搜索关键词不会实际筛选来源材料。

## 8. 在此基础上修改时，主要涉及哪里

| 想丰富的内容 | 主要修改位置 |
|---|---|
| 页面构图、按钮位置、字号、颜色 | 对应视图组件和CSS Module |
| 场景跳转、入口顺序、暂停与返回 | `UISkeleton.tsx`、状态事件及reducer |
| 案件背景、双方立场、证物内容 | `state.ts`中的MVP数据、自主案件生成分支及`fixtures.ts` |
| 角色、背景和证物图片 | `assets.ts`与素材目录 |
| 对白、弹窗等共用体验 | `components.tsx` |
| 新增需要刷新恢复的字段 | 状态类型、初始值及`storage.ts`校验一起调整 |
| 三行动、附证、逆转与深化行为 | 状态逻辑及对应交互组件 |

行为验证已有[ui-skeleton.test.mjs](../../tests/ui-skeleton.test.mjs)，覆盖三行动、证物状态、场景往返、存档以及两类事件的独立性。

常用命令在项目根目录执行：

```sh
pnpm dev
pnpm test:ui
pnpm exec tsc --noEmit --incremental false
pnpm build
```

本文整理过程仅核对文件，没有重新执行构建或测试。

## 9. 与V1.3目标方案的关系

| 内容 | 当前V0实现基线 | V1.3目标 |
|---|---|---|
| 入口 | 标题画面、自主议题按钮与MVP案卷 | 大门双入口、门前受理与卷宗确认 |
| 入场 | 切换到立场准备，再进法庭 | 卷宗确认后开门，先进入案件大厅 |
| 案件大厅 | 尚无独立三入口大厅 | 法庭、调查取证、证物室三个主要地点入口 |
| 立场选择 | 确认议题或选择展示案后进入立场视图 | 首次从大厅选择法庭时再选立场 |
| 场景互通 | 法庭、调查与管理室仍直接互通 | 三地点之间统一经大厅切换 |
| 行动内选证 | 打开独立管理室选择附件 | 法庭保留轻量选证，整理与历史另去管理室 |
| 案前来源 | 自主预览生成的准备记录进入同一搜索历史展示 | 案前参考与庭审取证历史分区 |
| 转场与引导 | 通用场景入场动效 | 可跳过开门、短切场、首次与按目标变化的大厅引导 |

后续落实V1.3时，主要是在现有基础上增加大门入口和案件大厅，重组导航及立场选择时机，继续复用庭审、搜证、证物和认知事件组件。

目标规则以[项目说明](知有异议_项目说明_V1.md)和[架构说明](../superpowers/specs/2026-12-05-zhiyou-final-architecture-design.md)为准。本说明用于理解当前代码，后续实现变化时应同步更新。
