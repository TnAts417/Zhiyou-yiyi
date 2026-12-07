
<p align="center">
  <a href="https://zhiyou-yiyi-361146-4-1552715406.sh.run.tcloudbase.com/">
    <img src="./showcase/entrance.jpg" alt="《知有异议》游戏大门" width="100%">
  </a>
</p>

<h1 align="center">知有异议</h1>

<p align="center">
  <strong>Beyond the Verdict</strong>
</p>

<p align="center">
  <strong>知识没有终审，思考仍可上诉。</strong>
</p>

<p align="center">
  一款基于知乎知识生态与大语言模型的沉浸式庭审辩论游戏。
</p>

<p align="center">
  <img alt="知乎黑客松" src="https://img.shields.io/badge/知乎黑客松-参赛作品-424E58">
  <img alt="AI Powered" src="https://img.shields.io/badge/AI-Powered-654744">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-303438?logo=nextdotjs">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-574539?logo=typescript&logoColor=white">
  <img alt="Soft Noir" src="https://img.shields.io/badge/Art-Soft%20Noir-715F45">
</p>

<p align="center">
  <a href="https://zhiyou-yiyi-361146-4-1552715406.sh.run.tcloudbase.com/">
    <img src="https://img.shields.io/badge/进入法庭-PLAY%20NOW-715F45?style=for-the-badge&logo=gamepad&logoColor=white" alt="立即在线体验《知有异议》">
  </a>
</p>

<p align="center">
  无需安装，打开浏览器，即可开启属于你的第一场庭审。
</p>

<p align="center">
  <a href="./docs/知有异议_知乎黑客松产品说明计划书.md">产品说明计划书</a> ·
  <a href="#gameplay">核心玩法</a> ·
  <a href="#investigation">调查取证</a> ·
  <a href="#art-direction">美术设计</a> ·
  <a href="#under-the-hood">技术架构</a> ·
  <a href="#quick-start">本地部署</a> ·
  <a href="#creators">创作团队</a>
</p>

---

## 把一个问题带上法庭 · About the Game

如果一个尚无定论的问题可以成为一桩案件，如果知乎上的真实经历、专业知识与不同观点可以成为庭审中的证物，你会如何捍卫自己的判断？

在《知有异议》中，你将亲自走上法庭，选择立场，与持有相反观点的 AI 律师展开交锋。

每一次追问都可能揭开新的矛盾，每一次调查都可能带来改变局面的证据。一次精彩的反驳能够促成逆转，而一个意料之外的发现，也可能让整场讨论走向更值得探索的问题。

你可以翻开《消失的三年》，比较读研与工作的机会和代价，也可以把自己真正关心的问题带上法庭。

庭审结束后，一份属于你的**认知判决书**将记录观点演进、调查所得与尚未解决的问题。

<p align="center">
  <img src="./showcase/court.jpg" alt="《消失的三年》实际庭审画面" width="100%">
  <br>
  <sub>《消失的三年》—— 游戏实际庭审画面</sub>
</p>

## 从阅读走向参与 · Our Philosophy

**从阅读式知识消费走向参与式知识探索。**

知乎汇聚了多元观点、真实经历和专业知识。面对彼此冲突却各有依据的回答，我们感兴趣的是阅读之后的那一步：哪些理由也适用于自己？

我们选择庭审作为游戏结构，因为它让观点冲突产生了明确的行动机会。

交锋产生悬念，悬念推动调查，调查所得又影响下一轮交锋。玩家可以通过证据与逻辑改变对手的判断，也可以在探索中重新认识自己的立场。

> 有时，一场庭审最精彩的时刻是对手终于让步；有时，是玩家发现了一个比最初的辩题更值得探索的问题。

我们希望创造的，不只是一场关于谁更有道理的辩论，而是一种让玩家主动发现知识、检验观点并享受思考过程的游戏体验。

---

<a id="gameplay"></a>

## 核心玩法 · Gameplay

```mermaid
flowchart TD
    A["预设案件 / 自主开案"] --> B["理解议题 · 选择立场"]
    B --> C["庭审交锋"]
    C -->|暂停庭审 · 经大厅| D["调查取证 · 收录证物"]
    D -->|携带证物 · 经大厅回庭| C
    C -->|可能发生| E["逆转 · 观点修正 · 问题深化"]
    E --> C
    C --> F["结案 · 认知判决书"]

    classDef entrance fill:#424E58,stroke:#A48E69,color:#DFD0B4,stroke-width:1.5px
    classDef court fill:#654744,stroke:#C5AD87,color:#F0E4CC,stroke-width:2px
    classDef investigation fill:#45565F,stroke:#A48E69,color:#DFD0B4,stroke-width:2px
    classDef progress fill:#574539,stroke:#A48E69,color:#DFD0B4,stroke-width:1.5px
    classDef verdict fill:#303438,stroke:#C5AD87,color:#DFD0B4,stroke-width:2px

    class A,B entrance
    class C court
    class D investigation
    class E progress
    class F verdict
```

### 不止于辩论

| 核心体验 | 你可以做什么 |
| --- | --- |
| **自主开案** | 将自己关心的问题带入法庭，补充个人背景，理解双方观点并选择立场。 |
| **动态 AI 庭审** | 与拥有明确立场的 AI 律师交锋，自由回应、追问或提出异议。 |
| **开放调查** | 从知乎寻找知识依据、真实案例、反例与不同观点，亲自决定如何使用证据。 |
| **逆转时刻** | 通过逻辑异议或真实举证击中关键论点，促使对席作出实质性让步。 |
| **问题深化** | 在交锋中发现意料之外的争点，由你决定是否开启新的辩题。 |
| **观点演进** | 自主修正、撤回或搁置观点，让重新认识问题也成为游戏的收获。 |
| **认知判决书** | 回看自己的判断如何变化、证物从何而来，以及还有哪些值得继续探索的问题。 |

逆转与问题深化并非预设的剧情节点，而是由玩家的论证、调查所得与实际交锋共同推动的动态进展。

---

<a id="investigation"></a>

## 四大调查场所 · Investigation

当庭审遇到一个值得追究的问题，你可以暂时离席，在知乎丰富的知识内容中寻找线索。

不同的调查场所，对应不同的探索方式。

| 研究档案馆 | 反例实验室 |
| :---: | :---: |
| <img src="./showcase/archive.jpg" alt="研究档案馆" width="100%"> | <img src="./showcase/counterexample.jpg" alt="反例实验室" width="100%"> |
| 寻找支撑或检验观点的专业知识、研究与真实资料。 | 发现能够挑战既有论点的反例，探索观点成立的边界。 |
| **观点交流所** | **证人访谈室** |
| <img src="./showcase/forum.jpg" alt="观点交流所" width="100%"> | <img src="./showcase/witness.jpg" alt="证人访谈室" width="100%"> |
| 对照不同立场及其依据，理解分歧产生的原因。 | 与基于知乎真实案例的 **AI 模拟证人**交流，深入理解案例并收录有原文支持的证言。 |

调查所得可以收录至证物管理室。你可以回看搜索记录、整理证据，再带着新的发现返回法庭，决定何时举证、如何论证。

## 让知识参与游戏进程 · Powered by Knowledge

知乎不是一个单纯的外部检索接口，而是支撑《知有异议》核心探索体验的重要内容生态。

| 知乎知识生态 | 游戏中的交互方式 |
| --- | --- |
| 多元观点 | 庭审立场与观点交锋 |
| 真实个人经历 | 反例调查与证人访谈 |
| 专业知识 | 研究调查与论证依据 |
| 同一议题下的分歧 | 观点比较与问题深化 |
| 原始回答与文章 | 证物来源、原文追溯与回读 |

玩家在庭审中发现问题，在知乎中寻找知识，再将真实材料带回庭审。

收录的证物保留来源与原文入口，认知判决书也能够回溯举证时的论点与材料，使每一次知识发现都有迹可循。

**知乎上的每一种观点、每一段真实经历，都可能成为一场庭审中改变局面的关键线索。**

我们希望让玩家在游戏之外，依然保有继续阅读与思考的动力。

---

<a id="art-direction"></a>

## 为知识探索构建一个悬疑世界 · Art Direction

<p align="center">
  <strong>Soft Noir · Stylized 2.5D Painterly Rendering · Muted Vintage</strong>
</p>

### 柔暗悬疑：为思辨建立戏剧张力

《知有异议》采用 **Soft Noir（柔暗悬疑）** 美术风格，结合风格化 2.5D 手绘渲染与克制的电影动画环境美术。

低饱和色彩、复古木质空间、暖色局部光源与富有层次的光影，共同构成统一的游戏世界。

这里需要寻找的并非传统意义上的犯罪真相，而是隐藏在不同观点背后的事实、条件与认知分歧。

<p align="center">
  <img src="./public/assets/court-v3/background.webp" width="100%" alt="柔暗悬疑风格的法庭环境美术">
  <br>
  <sub>Soft Noir — 法庭环境美术设计</sub>
</p>

### 刘看山：从知乎品牌形象到庭审角色

我们将知乎用户熟悉的刘看山形象融入庭审世界，通过律师服饰、角色立绘、表情与动作设计，赋予其鲜明的游戏身份。

<p align="center">
  <img src="./public/assets/court-v3/defense-thoughtful.webp" width="30%" alt="刘看山律师思考立绘">
  <img src="./public/assets/court-v3/defense-objection.webp" width="30%" alt="刘看山律师异议立绘">
  <img src="./public/assets/court-v3/prosecution-acknowledging.webp" width="30%" alt="刘看山对席认可立绘">
</p>

<p align="center">
  <sub>思考 · 异议 · 认可</sub>
</p>

刘看山以律师、对席与法官的角色进入庭审。服饰、表情和动作让坚持、质疑与认可都能在画面中被看见。

角色不只是对话的视觉载体，也是庭审进展的重要反馈，使原本抽象的 AI 交锋拥有更直观的戏剧张力与情感表现。

### 在交锋与调查之间建立体验节奏

法庭承担观点交锋的紧张感，调查场所则提供相对沉静、自主的探索空间。

庭审中的法槌、异议动效与角色反应强化交锋节奏。进入调查后，玩家可以从容翻看卷宗、检索材料、整理证物，再带着新的发现返回法庭。

这种在对峙与探索之间交替的节奏，使知识检索成为沉浸式游戏体验的一部分。

我们希望美术、角色、空间与交互共同服务于同一个目标：**让思考不仅具有价值，也成为一种值得享受的游戏体验。**

---

## 两桩庭审 · Case Showcase

不同的议题、证据与论证方式，会带来不同的庭审进展。

### 《第五日悬案》—— 一场由逻辑推动的逆转

围绕团队出勤安排展开交锋时，玩家通过提出错峰排班的方案，挑战了个人出勤天数与团队持续响应之间的推论。

对席随后收窄原有主张，游戏呈现逆转反馈。

玩家改变局面的力量，来自对问题本身的理解与论证。

### 《九十分钟之外》—— 一份证物带来的新问题

面对混合办公是否适合职场新人的争议，玩家将知乎上关于企业为新人安排导师固定答疑的案例带回法庭。

随着交锋继续，讨论从混合办公安排深化为一个更具体的问题：固定答疑能否替代现场即时反馈？

玩家选择接受问题深化，开启下一阶段的庭审。最初的议题、证物与讨论过程则被保留在认知判决书中。

> 以上案例来自真实知乎搜索与正式模型驱动的自动试玩，分别呈现了通过论证改变当前局势，以及在探索中发现更值得讨论的问题。

[阅读完整产品说明计划书 →](./docs/知有异议_知乎黑客松产品说明计划书.md)

<p align="center">
  <a href="https://zhiyou-yiyi-361146-4-1552715406.sh.run.tcloudbase.com/">
    <img src="https://img.shields.io/badge/开启你的案件-START%20YOUR%20CASE-654744?style=for-the-badge" alt="开启你的案件">
  </a>
</p>

---

<a id="under-the-hood"></a>

## 技术架构 · Under the Hood

**技术设计的核心是在大语言模型的开放式表达与游戏规则的结构化约束之间建立平衡。**

```mermaid
flowchart TD
    A["浏览器 · React 游戏界面"]
    C["本地会话与草稿"]
    
    subgraph Server["Next.js 服务端"]
        B["服务端 API"]
        I["庭审引擎与上下文组织"]
        J["调查工作流"]
        K["结构化输出校验"]
        F["来源快照与签名回执"]
    end
    
    D["OpenAI 兼容模型"]
    E["知乎开放平台"]
    G["证物卡与举证记录"]
    H["认知判决书回溯"]

    A <--> B
    A <--> C
    B --> I
    B --> J
    I <--> D
    I --> K
    K --> B
    J <--> D
    J <--> E
    J --> F
    F --> B
    B --> G
    G --> H

    classDef frontend fill:#424E58,stroke:#A48E69,color:#DFD0B4,stroke-width:1.5px
    classDef engine fill:#574539,stroke:#A48E69,color:#DFD0B4,stroke-width:1.5px
    classDef external fill:#45565F,stroke:#A48E69,color:#DFD0B4,stroke-width:1.5px
    classDef evidence fill:#654744,stroke:#C5AD87,color:#F0E4CC,stroke-width:1.5px

    class A,C frontend
    class B,I,J,K,F engine
    class D,E external
    class G,H evidence
```

### 核心技术设计

- **动态庭审引擎**：为裁判和 AI 律师组织当前争议、玩家原话、目标论点及已附证物，通过 Zod 校验模型输出，并由庭审状态管理机制应用裁定、观点变更和深化决定。

- **长程上下文管理**：优先保留当前争点、待答问题、玩家行动和举证材料，根据相关性与上下文预算引入近期交锋和历史引用。

- **可追溯证据机制**：调查时签署来源快照，附证和结案时核验来源。举证记录保留当时的论点版本、证物与玩家说明。

- **会话状态与恢复**：将庭审进度、草稿和选证保存在当前浏览器，支持暂停调查、回庭继续及会话恢复，并拦截过期响应。

### 技术栈 · Tech Stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-303438?style=for-the-badge&logo=nextdotjs" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19-424E58?style=for-the-badge&logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.9-574539?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Zod-4-715F45?style=for-the-badge&logo=zod&logoColor=white" alt="Zod">
  <img src="https://img.shields.io/badge/pnpm-Package%20Manager-654744?style=for-the-badge&logo=pnpm&logoColor=white" alt="pnpm">
</p>

| 模块 | 技术方案 |
| --- | --- |
| 前端界面 | React 19、Next.js 16 |
| 服务端 | Next.js API |
| 开发语言 | TypeScript 5.9 |
| 模型输出校验 | Zod 4 |
| AI 能力 | OpenAI 兼容 Chat Completions |
| 知识检索 | 知乎开放平台 |
| 会话持久化 | 浏览器本地存档 |
| 依赖管理 | pnpm |

正式展示版位于 `main` 分支。

更多研发文档可参阅 [`dev/prototype/docs`](https://github.com/TnAts417/Zhiyou-yiyi/tree/dev/prototype/docs)。

---

<a id="quick-start"></a>

## 快速开始 · Quick Start

### 在线体验

无需安装依赖或配置本地环境，直接进入正式发布的游戏页面：

**[进入《知有异议》在线法庭 →](https://zhiyou-yiyi-361146-4-1552715406.sh.run.tcloudbase.com/)**

### 本地部署

环境要求：

- Node.js 22.15 或更新版本
- pnpm

克隆项目并启动：

```bash
git clone https://github.com/TnAts417/Zhiyou-yiyi.git

cd Zhiyou-yiyi

pnpm install --frozen-lockfile

pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)，进入本地游戏。

无 API 凭据时，可以通过预设案件《消失的三年》体验演示交锋与调查。

要使用正式大语言模型、真实知乎检索和自主议题，请将 `.env.example` 复制为 `.env.local`，填写相应环境变量后重新启动服务。

```bash
cp .env.example .env.local
```

### 环境变量 · Configuration

<details>
<summary><strong>展开环境变量配置说明</strong></summary>

<br>

| 环境变量 | 用途 |
| --- | --- |
| `LLM_API_KEY` | 模型服务密钥。 |
| `LLM_MODEL` | 支持 OpenAI 兼容 Chat Completions JSON 输出的模型。 |
| `LLM_BASE_URL` | 模型服务基址，包含版本路径。留空时使用 OpenAI 官方地址。 |
| `ZHIHU_ACCESS_SECRET` | 知乎开放平台凭据，用于真实检索。 |
| `SOURCE_RECEIPT_SECRET` | 独立的服务端随机密钥，用于签发和核验证物来源。 |

请参考仓库中的 [`.env.example`](./.env.example) 完成配置。

请勿将真实 API 密钥、知乎开放平台凭据或 `.env.local` 提交至公开仓库。

</details>

### 项目结构 · Project Structure

<details>
<summary><strong>展开项目目录结构</strong></summary>

<br>

```text
Zhiyou-yiyi/
├── app/           # 游戏入口与服务端 API
├── components/    # 可复用界面与证人访谈组件
├── features/      # 正式游戏场景、会话与存档
├── lib/           # 庭审引擎、模型调用、知乎检索与证物核验
├── public/        # 游戏图像、字体与声音
├── showcase/      # README 游戏实机截图
├── docs/          # 产品说明与研发文档
├── tests/         # 引擎、界面与浏览器测试
├── types.ts       # TypeScript 类型定义
├── .env.example   # 环境变量配置示例
├── package.json   # 项目依赖与开发脚本
└── README.md      # 项目主页
```

</details>

### 开发与项目检查 · Development

<details>
<summary><strong>展开开发与测试命令</strong></summary>

<br>

```bash
# 运行项目测试
pnpm test

# 运行 UI 测试
pnpm test:ui

# TypeScript 类型检查
pnpm exec tsc --noEmit

# 生产环境构建
pnpm build

# 启动生产环境预览
pnpm start
```

</details>

---

## 下一步 · Roadmap

我们希望《知有异议》能够从一次完整的庭审体验，逐渐成长为一个开放的知识探索游戏世界。

| 未来方向 | 我们的愿景 |
| --- | --- |
| **更丰富的庭审世界** | 拓展自由案件类型、AI 角色表达与长程庭审体验，让同一个问题拥有不同的探索路径。 |
| **个人认知档案馆** | 将不同庭审留下的证物、观点与未决问题持续积累，在获得新知识后重新审视过去的判断。 |
| **与知乎共同生长的游戏生态** | 探索热门议题案件化、社区主题案件、玩家自创案件与知识探索成果分享。 |

我们希望游戏不仅是知识阅读之后的一种娱乐形式，也能够成为人们接触新观点、理解真实经验与主动探索未知问题的另一种入口。

---

<a id="creators"></a>

## 致四位创造者 · Meet the Creators

<p align="center">
  <strong>Four creators. One world. Endless questions.</strong>
</p>

<table align="center">
  <tr>
    <td align="center" width="25%">
      <h1>🐆</h1>
      <strong>豹儿</strong>
      <br>
      <sub>Game Director</sub>
      <br><br>
      总策划
      <br><br>
      <sub>让想象成为游戏。</sub>
    </td>
    <td align="center" width="25%">
      <h1>🍫</h1>
      <strong>巧克力巴菲</strong>
      <br>
      <sub>Art Designer</sub>
      <br><br>
      美工设计
      <br><br>
      <sub>让世界拥有自己的色彩。</sub>
    </td>
    <td align="center" width="25%">
      <h1>🐈‍⬛</h1>
      <strong>黑猫</strong>
      <br>
      <sub>Data Integration Designer</sub>
      <br><br>
      数据接入设计
      <br><br>
      <sub>让真实知识走进法庭。</sub>
    </td>
    <td align="center" width="25%">
      <h1>🐱</h1>
      <strong>咪儿</strong>
      <br>
      <sub>Backend & Engine Engineer</sub>
      <br><br>
      后端引擎工程师
      <br><br>
      <sub>让每一场交锋真正发生。</sub>
    </td>
  </tr>
</table>

<p align="center">
  感谢每一次深夜讨论，每一次推翻重来，每一个被认真打磨的细节。
</p>

<p align="center">
  从最初的创意，到一个真正可以走进去的游戏世界，<br>
  《知有异议》凝聚了四位创造者共同的想象力与努力。
</p>

<p align="center">
  <em>Made with curiosity by four creators.</em>
</p>

---

## 版权与致谢 · Acknowledgements

《知有异议》是知乎黑客松参赛作品。

感谢知乎开放平台与社区创作者，为这场知识探索提供丰富的内容基础。

刘看山形象、知乎内容及其他相关素材的权利归各自权利人所有，使用与传播须遵循相关授权及平台规则。

本仓库目前未附统一开源许可证。代码、美术、音乐及其他素材的授权以其各自权利说明为准，公开展示不代表授予任意使用、商用或二次分发的权限。

---

<p align="center">
  <strong>BEYOND THE VERDICT</strong>
</p>

<h2 align="center">知识没有终审，思考仍可上诉。</h2>

<p align="center">
  卷宗可以合上，但探索不会因此结束。
</p>

<p align="center">
  <a href="https://zhiyou-yiyi-361146-4-1552715406.sh.run.tcloudbase.com/">
    <img src="https://img.shields.io/badge/推开大门-ENTER%20THE%20COURT-715F45?style=for-the-badge" alt="进入《知有异议》">
  </a>
</p>

<p align="center">
  <sub>知有异议 · Beyond the Verdict · 2026</sub>
</p>

