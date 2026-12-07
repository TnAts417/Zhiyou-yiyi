<p align="center">
  <img src="./showcase/entrance.jpg" alt="《知有异议》游戏大门" width="100%">
</p>

<h1 align="center">知有异议</h1>
<p align="center"><strong>Beyond the Verdict</strong></p>
<p align="center"><strong>知识没有终审，思考仍可上诉。</strong></p>
<p align="center">一款基于知乎知识生态与大语言模型的沉浸式庭审辩论游戏。</p>

<p align="center">
  <img alt="知乎黑客松" src="https://img.shields.io/badge/知乎黑客松-参赛作品-424E58">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-303438">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-574539">
  <img alt="Soft Noir" src="https://img.shields.io/badge/Art-Soft%20Noir-715F45">
</p>

<p align="center">
  <a href="#quick-start">本地试玩</a> ·
  <a href="./docs/知有异议_知乎黑客松产品说明计划书.md">产品说明计划书</a> ·
  <a href="#gameplay">核心玩法</a> ·
  <a href="#under-the-hood">技术架构</a>
</p>

## 把一个问题带上法庭 · About the Game

如果一个尚无定论的问题可以成为一桩案件，如果知乎上的真实经历、专业知识与不同观点可以成为庭审中的证物，你会如何捍卫自己的判断？

在《知有异议》中，你将选择立场，与持有相反观点的 AI 律师展开交锋。每一次追问都可能揭开新的矛盾，每一次调查都可能带来改变局面的证据。你可以翻开《消失的三年》，比较读研和工作的机会与代价，也可以把真正关心的问题带上法庭。

![《消失的三年》实际庭审画面](./showcase/court.jpg)

## 从阅读走向参与 · Our Philosophy

**从阅读式知识消费走向参与式知识探索。** 知乎汇聚了多元观点、真实经历和专业知识。面对彼此冲突却各有依据的回答，我们想追问阅读之后的那一步：哪些理由也适用于自己？

庭审中的观点冲突产生悬念，悬念推动调查，调查所得又影响下一轮交锋。玩家可以修正自己的判断，也可以在交锋中发现一个更值得探索的问题。

<a id="gameplay"></a>

## 核心玩法 · Gameplay

~~~mermaid
flowchart TD
    A["预设案件 / 自主开案"] --> B["理解议题 · 选择立场"]
    B --> C["庭审交锋"]
    C -->|经大厅| D["调查取证 · 收录证物"]
    D -->|经大厅回庭| C
    C -->|可能发生| E["逆转 · 修正观点 · 问题深化"]
    E --> C
    C --> F["结案 · 认知判决书"]
~~~

| 体验 | 你可以做什么 |
| --- | --- |
| **自主开案** | 带着自己的问题和个人情况开庭，确认议题后选择立场。 |
| **动态 AI 庭审** | 回应、追问或提出异议，也可以附上一件证物支持本次陈述。 |
| **开放调查** | 找依据、试反例、比较同一议题下的不同立场，或向 AI 模拟证人提问。 |
| **逆转时刻** | 通过逻辑异议或举证促使对席在当前争议中作出实质让步。 |
| **问题深化** | 围绕交锋中出现的新争点，由你决定是否进入下一道辩题。 |
| **认知判决书** | 回看观点如何变化、证物从何而来，以及双方还有哪些分歧。 |

## 四大调查场所 · Investigation

| 研究档案馆 | 反例实验室 |
| :---: | :---: |
| ![研究档案馆](./showcase/archive.jpg) | ![反例实验室](./showcase/counterexample.jpg) |
| 检索可以支撑或检验观点的研究与资料。 | 查找挑战现有论点的案例，辨认它的适用边界。 |
| **观点交流所** | **证人访谈室** |
| ![观点交流所](./showcase/forum.jpg) | ![证人访谈室](./showcase/witness.jpg) |
| 对照相互分歧的观点与各自依据。 | 与基于知乎真实案例的 **AI 模拟证人**交流，收录有原文支持的证言。 |

知乎上的多元观点提供对席可以据以展开的立场，个人经历成为访谈与反例调查的线索，专业知识则为研究和论证提供依据。玩家可以把收录的材料带回法庭，从认知判决书重读当时的论点、举证说明和知乎原文。

## 柔暗悬疑 · Art Direction

风格化 2.5D 手绘场景以低饱和复古空间、暖色局部光源和层叠光影组织画面。庭审中的法槌、异议动效与角色反应强化交锋的节奏。进入调查后，玩家可以从容翻看卷宗、检索和整理证物。

<p align="center">
  <img src="./public/assets/court-v3/background.webp" width="100%" alt="法庭环境美术原图">
</p>

<p align="center">
  <img src="./public/assets/court-v3/defense-thoughtful.webp" width="24%" alt="刘看山律师思考立绘">
  <img src="./public/assets/court-v3/defense-objection.webp" width="24%" alt="刘看山律师异议立绘">
  <img src="./public/assets/court-v3/prosecution-acknowledging.webp" width="24%" alt="刘看山对席认可立绘">
</p>

刘看山以律师、对席与法官的角色进入庭审。服饰、表情和动作让坚持、质疑与认可都能在画面中被看见。

## 两桩庭审 · Case Showcase

| 案件 | 交锋如何改变了讨论 |
| --- | --- |
| **《第五日悬案》** | 玩家用错峰排班挑战个人出勤天数与团队持续响应之间的推论，促使对席收窄原有主张。 |
| **《九十分钟之外》** | 玩家把知乎的固定带教答疑案例带回法庭，争点从混合办公安排深化为固定答疑能否替代现场即时反馈。 |

以上案例来自真实知乎搜索与正式模型驱动的自动试玩。 [阅读完整产品说明](./docs/知有异议_知乎黑客松产品说明计划书.md)

<a id="under-the-hood"></a>

## 技术架构 · Under the Hood

**技术设计的核心是在大语言模型的开放式表达与游戏规则的结构化约束之间建立平衡。**

~~~mermaid
flowchart LR
    A["浏览器 · React 游戏界面"] --> B["Next.js 服务端 API"]
    A --> C["本地会话与草稿"]
    B --> D["OpenAI 兼容模型"]
    B --> E["知乎开放平台"]
    E --> F["来源快照与签名回执"]
    F --> G["证物卡与举证记录"]
    G --> H["认知判决书回溯"]
~~~

- **庭审引擎**为裁判和对席组织当前争议、玩家原话、目标论点及已附证物，再以 Zod 校验模型输出。游戏状态更新负责应用裁定、观点变更和深化决定。
- **证物追溯**在调查时签署来源快照，附证和结案时核验来源。举证记录保留当时的论点版本、材料与玩家说明。
- **会话恢复**将庭审进度、草稿和选证保存在当前浏览器，支持离开场景后回庭继续，并拦截过期响应。

技术栈采用 Next.js 16、React 19、TypeScript 5.9、Zod 4 与 pnpm。展示版位于 `main`，研发文档保留在 [`dev/prototype`](https://github.com/TnAts417/Zhiyou-yiyi/tree/dev/prototype/docs)。

<a id="quick-start"></a>

## 快速开始 · Quick Start

需要 Node.js 22.15 或更新版本及 pnpm。

~~~sh
git clone https://github.com/TnAts417/Zhiyou-yiyi.git
cd Zhiyou-yiyi
pnpm install --frozen-lockfile
pnpm dev
~~~

打开 [localhost:3000](http://localhost:3000)。无凭据时可用《消失的三年》体验演示交锋与调查。要使用正式模型、真实知乎检索和自主议题，将 [`.env.example`](./.env.example) 复制为 `.env.local`，填好相应变量后重启。

<details>
<summary>环境变量与开发命令</summary>

| 环境变量 | 用途 |
| --- | --- |
| `LLM_API_KEY` | 模型服务密钥。 |
| `LLM_MODEL` | 支持 OpenAI 兼容 Chat Completions JSON 输出的模型。 |
| `LLM_BASE_URL` | 模型服务基址，包含版本路径。留空时使用 OpenAI 官方地址。 |
| `ZHIHU_ACCESS_SECRET` | 知乎开放平台凭据，用于真实检索。 |
| `SOURCE_RECEIPT_SECRET` | 独立的服务端随机密钥，用于签发和核验证物来源。 |

~~~sh
pnpm test
pnpm test:ui
pnpm exec tsc --noEmit
pnpm build
pnpm start
~~~

~~~text
app/         游戏入口与服务端 API
components/  可复用界面与证人访谈组件
features/    正式游戏场景、会话与存档
lib/         庭审引擎、模型调用、知乎检索与证物核验
public/      游戏图像、字体与声音
showcase/    README 游戏实机截图
docs/        产品说明与研发文档
tests/       引擎、界面与浏览器测试
~~~

</details>

## 下一步 · Roadmap

我们希望继续探索更丰富的庭审角色与案件、可以积累个人观点和证物的认知档案馆，以及由知乎社区议题发起的探索体验。

## 创作团队 · Meet the Creators

| 豹儿 | 巧克力巴菲 | 黑猫 | 咪儿 |
| :---: | :---: | :---: | :---: |
| 总策划 | 美工设计 | 数据接入设计 | 后端引擎工程师 |

感谢四位创作者把一次次讨论变成可玩的庭审。Made with curiosity by four creators.

《知有异议》是知乎黑客松参赛作品。感谢知乎开放平台与社区创作者。刘看山形象和知乎内容的使用遵循相关权利与平台规则。仓库目前未附统一开源许可证，代码与各类素材的授权以其各自权利说明为准。

---

<p align="center"><strong>知识没有终审，思考仍可上诉。</strong></p>
<p align="center">卷宗可以合上，但探索不会因此结束。</p>
