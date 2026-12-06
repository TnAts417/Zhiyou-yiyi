# 知有异议 · 游戏 UI 素材清单

按[项目说明V1.3](知有异议_项目说明_V1.md)与[架构V1.3](../superpowers/specs/2026-12-05-zhiyou-final-architecture-design.md)整理。更新日期：2026年12月6日。本文件同时作为团队的**UI素材说明与后续素材需求清单**；本轮只修订本文，不改变产品规则。

本次实物依据为已下载的[成员4分支快照](../../../Zhiyou-yiyi-feat-member4-effects/README.md)，来源 `TnAts417/Zhiyou-yiyi` 的 `feat/member4-effects`，提交 `31464826bca062b4b1d4f64bbe1be99bd2a66af0`。归档114个文件已逐一校验；素材目录实际交付**29张PNG＋1个SVG，共30个图像文件**，其中29项PNG进入分支资源索引。7张空间背景、2张纸面、16张角色图、4张字效与1个旧占位SVG分别统计；分支来源清单中的44条候选不能全部算作已交付文件。独立音频文件为0。

已查看29张PNG，核验尺寸、真实透明像素与可见边界；29项索引的尺寸、Alpha及已声明边界与文件一致，本轮按SHA256复核文件未变化。与原本地目录相比，7个文件完全相同，另有10张既有表情的RGBA透明版，以及13张新增背景／纸面／字效。角色仍是律师、检察官、法官三个既有身份；源文件“正方／反方”不作为游戏立场或玩家／对手的自动绑定依据。作者及授权尚待确认，技术核验不代表许可已确认。

目标流程仍为“大门 → 卷宗确认 → 开门 → 案件大厅”，中央法庭、左侧调查、右侧证物管理室均经大厅进出，法庭保留轻量选证。MVP聚焦案件02「消失的三年」；自主议题属于P1最终核心入口。**文件已有、代码组件已有、正式页面接入和业务验收分别登记**，不能因分支有图或预览页就认定V1.3完整流程已经实现。

主要行动为回应、追问、异议，举证是行动内可选补充。逆转是有力论证促成对手受挫/让步的交锋突破；原换题机制改称“深化问题”。两套演出、声音和文案分别准备。

按[查证功能说明 V1.1](知有异议_查证功能说明_V1.1.md)，四类查证可复用现有背景与证据卡纸面。界面用现有组件或 CSS 占位呈现访谈与来源、目标论点与冲突分析、左右观点及条件差异、关键词与资料结果。四种卡片共用纸面，靠标题、来源、分析和限制区分内容。

## 先做什么

P0先完成可读的场景与反馈：大门双铭牌（自主议题标“后续开放”）、已有卷宗、“进入本案”一次确认、2—3秒可跳过开门、大厅三入口、本案手记、首次软引导、短切场与庭审基础反馈。**素材标P0表示体验必须有对应表现，允许CSS/SVG占位，不表示比赛前必须新画全部图片。**

先复用现有法庭、调查背景、人物、纸面与四张字效，补齐大门入场、卷宗、大厅三入口与本案手记、3件证物的基础表现。原“首轮9张图”仅为历史底稿，本次按实物与缺口分工，不重复制作已存在的背景或透明表情。证物室P0可复用档案馆底图，入口／手记／印章可用CSS/SVG；独立证物室美术与透明桌沿按构图需要放P1，不改变P0应有证物管理场景与清楚层次的要求。

P1再交付自主议题受理表现、现有表情的正式映射与播放、环境微交互、音效／音乐、复杂逆转与判决书演出。P0无声音也能完整游玩；接入任何音频须同时有可关闭控制，不以声效提示代替文字。

### 现有素材核验与复用登记

**路径约定：**下表“文件路径”均相对本说明所在项目根目录 `Zhihu-yiyi/`。前缀 `../Zhiyou-yiyi-feat-member4-effects/` 指相邻的已下载分支快照，尚未复制进当前项目；分支内网页URL为对应的 `/assets/…`。当前项目的旧 `features/ui-skeleton/assets.ts` 槽位与分支 `lib/visuals/assets-data.json` 索引是两套接入位置，不能混为已合并。

下面尺寸为已核验的实物尺寸；后续需求表中的“推荐规格”是目标规格。所有“已有”只说明实物和技术属性已确认，作者与授权仍需统一登记。

| 素材名称 | 所属场景 | 用途 | 数量 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B02 案件大厅背景 | 案件大厅 | 大厅空间底图 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/case-hall.png` | P0 | 中央门明确；左右为座椅／受理台，尚需两侧入口图层与门牌，不能视作三入口已完成 |
| B04 主法庭背景 | 法庭 | 庭审全景空间 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/courtroom.png` | P0 | 已绘席位与桌椅；人物站位和遮挡需适配，缺独立透明桌沿 |
| B06 调查资料板背景 | 调查取证 | 调查目标／线索展示底图 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/investigation-hall.png` | P0 | 实际为纸面资料板与工作灯；是调查内部画面，不是新的大厅枢纽 |
| B01 研究档案馆背景 | 调查取证 | 自由关键词检索与资料浏览 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/archive.png` | P1（P0可共用） | 书架与桌面，可作为证物室临时底图 |
| B08 证人访谈室背景 | 调查取证 | 单案例模拟访谈 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/witness-room.png` | P1（P0可共用） | 访谈桌、座椅、麦克风；前景界面常显「AI 模拟访谈」和来源 |
| B03 反例实验室背景 | 调查取证 | 目标论点、反例与冲突分析 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/counterexample.png` | P1（P0可共用） | 来源图名为「反例陈列馆」，复用该底图 |
| B05 观点交流所背景 | 调查取证 | 一对相反观点的 Versus 对照 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/forum.png` | P1（P0可共用） | 环形座席，前景留出左右观点、来源和比较分析区域 |
| B07 判决书纸面 | 判决书 | 结算文书的空白底板 | 1 | 1672×941，约16:9 | PNG | 不透明 | 静态；文字由界面覆盖 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/verdict-document.png` | P0 | 纸面而非物理房间；正文、观点变化与事件由界面绘制 |
| U01 证据卡纸面 | 调查／证物／法庭 | 证据卡、卷宗等空白纸面 | 1 | 1448×1086，4:3 | RGBA PNG | 含真实透明像素 | 空白纸面；内容由界面覆盖 | 已有（比例待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/ui/evidence-paper.png` | P0 | 与建议3:4卡片不同，可CSS适配或另导出竖版，不将整张纸面当作可点击界面 |
| C 刘看山检察官·常态 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1024×1536 | RGBA PNG | 含真实透明像素 | 常态 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/neutral.png` | P0 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·常态 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1024×1536 | RGBA PNG | 含真实透明像素 | 常态 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/neutral.png` | P0 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山法官·常态 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1024×1536 | RGBA PNG | 含真实透明像素 | 常态 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/judge/neutral.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山法官·平静聆听 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 512×1024 | RGBA PNG | 含真实透明像素 | 平静聆听 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/judge/listening.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山法官·敲槌 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 512×1024 | RGBA PNG | 含真实透明像素 | 敲槌 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/judge/gavel.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山法官·惊讶／震惊 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 512×1024 | RGBA PNG | 含真实透明像素 | 惊讶／震惊 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/judge/surprised.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山检察官·反击 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1122×1402 | RGBA PNG | 含真实透明像素 | 反击 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/counterattack.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山检察官·思考／沉思 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1122×1402 | RGBA PNG | 含真实透明像素 | 思考／沉思 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/thoughtful.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山检察官·认可 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1122×1402 | RGBA PNG | 含真实透明像素 | 认可 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/acknowledging.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山检察官·自信陈述 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1122×1402 | RGBA PNG | 含真实透明像素 | 自信陈述 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/confident.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山检察官·惊讶／震惊 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1122×1402 | RGBA PNG | 含真实透明像素 | 惊讶／震惊 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/surprised.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·失落 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1086×1448 | RGBA PNG | 含真实透明像素 | 失落 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/downcast.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·异议 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1086×1448 | RGBA PNG | 含真实透明像素 | 异议 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/objection.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·思考／沉思 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1086×1448 | RGBA PNG | 含真实透明像素 | 思考／沉思 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/thoughtful.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·自信陈述 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1086×1448 | RGBA PNG | 含真实透明像素 | 自信陈述 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/confident.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| C 刘看山律师·惊讶／震惊 | 法庭／角色对话 | 既有身份的常态或剧情差分 | 1 | 1086×1448 | RGBA PNG | 含真实透明像素 | 惊讶／震惊 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/surprised.png` | P1 | 保留原画布，按bounds校准底部中心与尺度；表情仅呈现已确认结果，不反推论证成立 |
| FX 异议字效 | 法庭 | 提出异议的短反馈 | 1 | 1536×1024 | RGBA PNG | 含真实透明像素 | 静态字效，动画由代码播放 | 已有（触发待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/objection.png` | P0素材复用／P1复杂演出 | 追问／举证不新增独立主要行动；图片可复用，不自动表示支持或异议成立 |
| FX 举证字效 | 法庭 | 原行动内正式附证的展示 | 1 | 1536×1024 | RGBA PNG | 含真实透明像素 | 静态字效，动画由代码播放 | 已有（触发待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/present.png` | P0素材复用／P1复杂演出 | 追问／举证不新增独立主要行动；图片可复用，不自动表示支持或异议成立 |
| FX 追问字效 | 法庭 | 强调被追问论点 | 1 | 1536×1024 | RGBA PNG | 含真实透明像素 | 静态字效，动画由代码播放 | 已有（触发待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/press.png` | P0素材复用／P1复杂演出 | 追问／举证不新增独立主要行动；图片可复用，不自动表示支持或异议成立 |
| FX 逆转字效 | 法庭 | 有据击破与对手实质让步的结果 | 1 | 1672×941 | RGBA PNG | 含真实透明像素 | 静态字效，动画由代码播放 | 已有（触发待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/reversal.png` | P0素材复用／P1复杂演出 | 分支旧触发仍绑定接受换题；V1.3必须改映射至独立逆转事件，逆转不改题 |
| SVG 旧counsel占位人物 | 法庭 | 旧页面兼容与临时占位 | 1 | 矢量，保持原viewBox | SVG | 矢量背景依文件 | 旧单版 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/counsel.svg` | P0兼容 | 与本地public/assets/counsel.svg逐字节相同；不计为第四个正式角色 |

原目录 `../素材/人物素材/` 保留3张基础形象和13张表情作为来源。3张常态、3张法官差分与分支成品哈希相同；另10张律师／检察官表情采用分支RGBA透明版，和原目录RGB版本不是同一文件，不重复计作新角色。旧SVG同样只计一份。具体中英文映射见[分支素材映射](../../../Zhiyou-yiyi-feat-member4-effects/docs/asset-manifest.md)与[资源索引](../../../Zhiyou-yiyi-feat-member4-effects/lib/visuals/assets-data.json)；来源清单里的参考图不等于归档中有对应文件。

查看缩略总览：[场景与纸面](../../../.codex-downloads/member4-asset-inspection/scenes.png)、[人物表情](../../../.codex-downloads/member4-asset-inspection/characters.png)、[四种字效](../../../.codex-downloads/member4-asset-inspection/effects.png)。缩略图仅用于核验，实际交付使用上表原文件。

### 现有代码UI与复用边界

| 资源组 | 已有内容 | 真实文件路径 | 还需适配 |
|---|---|---|---|
| 主题、按钮、图标、输入和弹窗 | GameTheme／GameButton／GameIcon／GameInput／GameTextarea／GameModal | `../Zhiyou-yiyi-feat-member4-effects/components/ui/index.ts`；`../Zhiyou-yiyi-feat-member4-effects/styles/game-tokens.css` | 已有通用组件；双入口铭牌、受理笺和门前完整流程尚需组装 |
| 对白与状态 | DialogueBox／SpeakerNameplate／StatusTag | `../Zhiyou-yiyi-feat-member4-effects/components/ui/DialogueBox.tsx`；`../Zhiyou-yiyi-feat-member4-effects/components/ui/StatusTag.tsx` | 可复用正文、角色身份、暂停等样式；草稿／待证等实际内容由会话提供 |
| 案件、立场、地点与证物卡 | CaseCard／StanceCard／LocationCard／EvidenceCard／EvidencePanel | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx` | 可复用选择／空状态；法庭轻量选证和管理室完整页面仍需适配 |
| 成就与判决书 | AchievementBadge／AchievementToast／VerdictDocument | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Achievements.tsx`；`../Zhiyou-yiyi-feat-member4-effects/components/ui/Documents.tsx` | 已有基础展示；观点前后对照、两类事件完整归档及分章演出未齐 |
| 场景组合与特殊演出 | SceneFrame／SceneBackground／CharacterSprite／GameEffectOverlay | `../Zhiyou-yiyi-feat-member4-effects/components/scenes/SceneFrame.tsx`；`../Zhiyou-yiyi-feat-member4-effects/components/effects/GameEffectOverlay.tsx` | 已有组合／预览基础；正式大门、大厅导航与状态接入不因此完成 |

**版本语义须对齐：**分支 `ReversalPreviewBlock` 仍显示“认知逆转候选／接受逆转”，`effectForDecision` 将接受换题作为逆转演出触发，另保留独立“举证”行动判断。V1.3应将换题候选称为深化问题，提供接受／保留／搁置；逆转仅由有据击破与实质让步触发，不改题；举证作为三行动内附件。可复用图片与展示框架，不能直接把旧业务触发当作已适配。依据为 `components/ui/Documents.tsx` 与 `components/effects/effect-adapter.ts`，本说明不修改这些代码。

**状态登记约定：**“已有”为找到实物或现成组件；“待调整”为需适配尺寸、构图、状态或触发；“缺失”为当前盘点范围未发现对应成品；“待核实”为缺乏尺寸、内容或授权证据。CSS/SVG元素可无独立图片，但必须注明是已有组件还是待制作方案。未找到的真实路径写“待核实”，建议文件名仅用于未来交付。

## P0：支撑首版体验的图片

保留原规格、构图与槽位字段；“推荐规格”是制作目标，实物尺寸以上表为准。“建议文件名”相对当前项目public/assets/ui/，不代表文件存在；实际复用路径以“文件路径”列为准。本表保留原需求位置，其中独立证物室成品图和透明桌沿为P1制作项；P0先保证空间、管理与遮挡表现可读。

### 原图片需求与现状补充

| 素材 | 数量 | 推荐规格 | 构图与交付要求 | 槽位 / 建议文件名 | 所属场景 | 用途 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 标题档案室背景 | 1 | 1920×1080，16:9 | 可复用档案馆或大厅作临时门前底图；正式大门仍缺，不重复制作两张标题底图 | `titleBackdrop` / `title-room.webp` | 大门 | 标题入口临时空间 | WebP | 不透明 | 静态 | 待调整（已有临时底图） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/archive.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/case-hall.png` | P0（可CSS占位） |
| 「消失的三年」案卷封面 | 1 | 1200×1500，4:5 | 底部约30%预留案名；不绘按钮、案名或逆转线索 | `caseCover` / `case-02-cover.webp` | 门前卷宗 | 案件02封面 | WebP | 不透明 | 默认／已确认由覆盖层表现 | 缺失 | 待核实（未找到实物） | P0（可CSS纸面） |
| 法庭主背景 | 1 | 1920×1080，16:9 | 现有1672×941全景，已有桌椅；先校准人物位置与遮挡，新制再考虑对席构图 | `courtroom` / `courtroom.webp` | 法庭 | 主舞台空间 | WebP | 不透明 | 静态 | 已有（构图待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/courtroom.png` | P0（可CSS占位） |
| 法庭近景桌沿 | 1 | 1920×1080同背景画布 | 缺独立透明层；现有背景已有桌椅，P0先用布局或遮罩处理，需要分层时按当前画布制作 | `courtroomForeground` / `courtroom-front.png` | 法庭 | 前景遮挡与层次 | PNG/WebP | 透明 | 静态 | 缺失（按构图决定） | 待核实（当前工作区未发现对应成品） | P1（P0先处理遮挡） |
| 对席律师「闻砚」常态 | 1个通用对席表现 | 1200×1600，3:4 | 保留旧槽位名；复用刘看山律师／检察官1024×1536透明常态，角色名及玩家／对手映射待确认 | `opponent` / 原建议`wenyan-idle.png` | 法庭 | 对手常态 | PNG/WebP | 透明 | 常态 | 已有（身份映射待确认） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/neutral.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/neutral.png` | P0 |
| 调查场景共用底图 | 1 | 1920×1080，16:9 | 已有调查资料板可共用，各查证地点也可使用对应背景 | `archive`、`witness`、`counterexample`、`forum` / `investigation-common.webp` | 调查取证 | 四类查证入口共用空间 | WebP | 不透明 | 静态 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/investigation-hall.png` | P0（可CSS占位） |
| 证物管理室背景 | 1，可复用调查底图 | 1920×1080，16:9 | 独立证物柜场景图仍缺，P0复用档案馆底图并覆盖管理UI；独立成品图后补 | `evidenceRoom` / `evidence-room.webp` | 证物管理室 | 证物柜空间 | WebP | 不透明 | 空柜／有记录由UI覆盖 | 缺专用图（可复用） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/archive.png`（临时）；专用图待核实 | P1（P0先复用） |
| 三件证物物件图 | 3 | 各512×512，1:1 | 时间账本、成长路径笔记、评价尺度卡，物件占70%—85%；不绘说明，不暗示必胜 | `evidenceTime` / `evidence-time.png`；`evidenceGrowth` / `evidence-growth.png`；`evidenceValues` / `evidence-values.png` | 证物／法庭 | 卡片物件缩略图 | PNG/WebP | 透明 | 默认／选中由UI覆盖 | 缺失 | 待核实（未找到实物） | P0（可SVG图形） |

有独立前景时按“主背景 → 人物 → 透明桌沿 → 对白／姓名牌 → 行动栏”组织；当前缺前景，应先确认人物与背景桌椅的遮挡，不硬叠第二套家具。对白、HUD、按钮与状态使用已有代码UI和CSS/SVG，保留动态文字。

### A. 大门与入口增补

| 素材名称 | 所属场景 | 用途 | 数量 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 大门背景 | 大门 | 神秘审判机关入口 | 1 | 1920×1080，16:9 | WebP | 不透明 | 静态 | 缺失 | 待核实（未找到实物） | P0（可CSS/SVG） | 中央门扉完整，门楣给标题／徽记；与标题档案室背景不重复必交 |
| 独立左右门扉 | 大门／开门 | 可分层开启 | 2层 | 同1920×1080画布 | 透明PNG/WebP或内联SVG | 透明 | 关闭／开启由变换实现 | 缺失 | 待核实（未找到实物） | P0（可CSS/SVG） | 两扇同画布，透光与门锁单独覆盖；不制作逐帧大图 |
| 标题与原创徽记 | 大门 | 品牌与确认后亮徽 | 标题1套＋徽记1枚 | 矢量；徽记建议512×512 | 界面文字／SVG | 透明 | 默认／亮起 | 已有基础标识（定稿待确认） | `../Zhiyou-yiyi-feat-member4-effects/components/Opening.tsx`（文字标题与Emblem SVG） | P0 | P0可沿用代码版；正式原创Logo／徽记成品为P1精修，非已交付图像 |
| 两个入口铭牌 | 大门 | 提出我的议题／选择已有案件 | 2 | 建议480×96可缩放 | CSS/内联SVG | 透明 | 默认／悬停／聚焦／按下；自主入口P0待开放 | 待调整 | 不适用（CSS/SVG内联，无独立素材文件） | P0 | 实时文字，触控及键盘等价，不把P1受理算完成 |
| 卷宗展开页面 | 门前 | 背景／两方立场与确认 | 1套 | 双页4:3；窄屏单列 | CSS/内联SVG | 纸面可不透明 | 展开／阅读／确认中／失败 | 待制作（卡片／纸面可复用） | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/ui/evidence-paper.png` | P0 | 现有组件不等于双页卷宗已完成；正文可滚动，进入本案一次确认 |
| 卷宗成立印章 | 门前确认 | 仅标记卷宗已确认 | 1枚 | 建议256×256 | CSS/内联SVG；可后换透明PNG | 透明 | 未盖／已确认 | 待调整 | 不适用（CSS/SVG内联，无独立素材文件） | P0 | 不表示异议成立、胜诉或证据有效 |
| 门锁／门缝光线 | 开门 | 解锁与光线推进 | 门锁1＋光效1套 | 同背景画布 | CSS渐变/内联SVG | 透明叠层 | 待确认暗／已确认亮／开启 | 待调整 | 不适用（CSS/SVG内联，无独立素材文件） | P0 | 总入场2—3秒，包含收合／盖印／亮徽／解锁／开门／推进，可跳过减动 |

### B. 案件大厅增补

| 素材名称 | 所属场景 | 用途 | 数量 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 案件大厅背景 | 大厅 | 三个地点的唯一导航空间 | 1 | 1920×1080，16:9 | WebP | 不透明 | 静态 | 已有（入口布局待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/case-hall.png` | P0（可CSS/SVG） | 实物1672×941，中央门明确，左右入口／门牌／手记仍需补，不算大厅交互已完成 |
| 三地点入口图层 | 大厅 | 中央法庭／左调查／右证物入口 | 3组 | 同1920×1080坐标；切图须标锚点 | 内联SVG或透明PNG/WebP | 透明 | 默认／悬停／聚焦／按下 | 待调整 | 不适用（CSS/SVG内联，无独立素材文件） | P0 | CSS/SVG优先；成品图可后补，不新增主要地点 |
| 三入口门牌与状态 | 大厅 | 首次开庭／继续庭审／待证／收录数 | 3 | 建议384×96可缩放 | CSS/内联SVG | 透明 | 默认／高亮／草稿／待证 | 待制作（可复用地点卡样式） | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx`（LocationCard基础） | P0 | 实时文字；未开庭收录后仍显示首次开庭 |
| 本案手记 | 大厅 | 案件／当前题／状态／焦点／待证／数量／草稿／最近变化 | 1套 | 展开约960×720，4:3 | CSS/内联SVG | 纸面／透明外框 | 收合／展开／空状态／有更新 | 待调整 | 不适用（CSS/SVG内联，无独立素材文件） | P0 | 内容派生现有业务记录；案前参考为阅读层，不新增AI |
| 空柜／首次玩法说明 | 调查／证物室 | 无搜索／无收录时说明用途 | 2组 | 建议600×360可缩放 | CSS/内联SVG | 透明 | 空／有记录／关闭说明 | 已有证物空列表基础；说明待补 | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx`（EvidencePanel基础） | P0 | 空柜与首次玩法说明仍需组合；进入不自动搜索、说明可关闭 |

### C. 游戏UI增补

| 素材名称 | 所属场景 | 用途 | 数量 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 对话框与姓名牌 | 法庭／调查 | 对白与角色身份 | 1套 | 基于1920×1080，底部约35% | CSS/内联SVG | 框外透明 | 对手／玩家／裁判／等待／失败 | 已有组件（待接正式状态） | `../Zhiyou-yiyi-feat-member4-effects/components/ui/DialogueBox.tsx` | P0 | DialogueBox／SpeakerNameplate可复用；打字机可显示全文，生成与播放状态分开 |
| 证据卡片与轻量选证框 | 法庭／调查／证物室 | 来源阅读、待附证与正式使用区分 | 卡框1套＋选证框1套 | 卡片建议420×560，3:4 | CSS/内联SVG | 纸面／外框透明 | 未收录／已收录／待附证／历史使用／分析中 | 已有卡片／纸面；轻量选证待组合 | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/ui/evidence-paper.png` | P0 | 1448×1086纸面是4:3，卡片推荐3:4需适配；正式选证／来源与使用状态由业务提供 |
| 卷宗卡片 | 门前／大厅 | 案件简介与案前参考入口 | 1套 | 建议480×600，4:5 | CSS/内联SVG | 纸面 | 默认／选中／已确认 | 已有CaseCard（卷宗流程待接） | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Cards.tsx` | P0 | 已有案件只展示案件02，文案不入背景 |
| 重要事件提示 | 法庭 | 异议起手／有据逆转／独立深化 | 3种语义样式 | 建议960×240，可缩放 | CSS/内联SVG | 透明 | 起手／结果／待玩家决定 | 已有四种字效／框架；语义待适配 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/objection.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/press.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/present.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/effects/reversal.png` | P0 | 异议起手、有据逆转、深化问题独立；缺深化专属表现时用静态纸面，旧换题触发须改 |
| 成就提示 | 法庭／判决书 | 既有四成就的轻量解锁 | 1套，4种文字／符号 | 建议360×96；图标64×64 | CSS/内联SVG | 透明 | 首次触发／已记录 | 已有展示组件（触发由业务提供） | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Achievements.tsx` | P0 | 依实际依据触发，不新增成就或排行榜，提示不阻塞 |
| 状态标识与操作反馈 | 全部场景 | 草稿、暂停、待证、分析、错误、聚焦／静音 | 1套 | 图标24/32/48；文字自适应 | CSS/内联SVG | 透明 | 默认／悬停／聚焦／按下／忙碌／失败 | 已有通用状态／按钮；专属状态待补 | `../Zhiyou-yiyi-feat-member4-effects/components/ui/StatusTag.tsx`；`../Zhiyou-yiyi-feat-member4-effects/components/ui/GameButton.tsx` | P0 | 草稿、待证、门前分析等仍需绑定实际状态；必要时补静音控制，不能仅靠颜色 |
| 场景切换效果 | 大门／大厅↔三地点 | 完整开门与普通短淡变 | 2类 | 全视口，无固定贴图 | CSS | 不适用 | 完整／跳过／减少动态效果 | 缺完整大门／大厅转场（通用CSS可复用） | 待核实（当前工作区未发现对应成品） | P0 | 普通过渡可CSS制作；完整开门2—3秒，切场0.3—0.6秒，可跳过／减动，无新增位图要求 |
| 观点对照与判决书纸面 | 法庭／结算 | 原新观点、实际理由与探索档案 | 对照1套＋档案1套 | 建议960×720可滚动；窄屏上下排列 | CSS/内联SVG | 纸面／透明边缘 | 生成中／失败／正式结果 | 已有纸面／判决书基础；观点对照待补 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/verdict-document.png`；`../Zhiyou-yiyi-feat-member4-effects/components/ui/Documents.tsx` | P0 | 纸面实物1672×941，正文可滚动；观点前后对照、独立逆转／深化记录待适配 |

## P1：最值得丰富的体验

保留原“建议数量／能带来什么／当前接入状态”字段，分别对应数量／用途／原接线记录；“当前状态／文件路径”才是本轮实物核验结果。声音与更多表情均是增强，P0仍须有文字反馈。

### D. 角色、剧情演出与 E. 声音／环境

| 素材 | 建议数量 | 能带来什么 | 当前接入状态 | 所属场景 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 闻砚思考、反驳立绘 | 2种表现 | 行动时姿态差异 | 分支索引已有；当前项目旧槽位待映射 | 法庭 | 律师1086×1448；检察官1122×1402 | PNG/WebP | 透明 | 思考／反驳 | 已有透明版（脚点待校准） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/thoughtful.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/objection.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/thoughtful.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/counterattack.png` | P1 | 按身份与已确认表现映射，不按正反方目录自动绑定；无需重复寻找常见表情 |
| 四个查证地点 | 4，按地点切换 | 自由检索／模拟访谈／反例分析／观点对照 | 已用于 UI V1 本地演示，供新版查证复用 | 调查取证 | 各1672×941；新制目标1920×1080 | WebP | 不透明 | 静态 | 已有 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/archive.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/witness-room.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/counterexample.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/forum.png` | P1 | 四类查证各复用一张现有背景 |
| 对手受挫/让步立绘 | 1—2种表现 | 已成立逆转的关键论点击破反馈 | 分支已有失落／认可透明版；结果映射待接 | 法庭 | 失落1086×1448；认可1122×1402 | PNG/WebP | 透明 | 受挫／实质让步 | 已有候选（语义／脚点待适配） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/downcast.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/acknowledging.png` | P1 | 仅用于真实受挫／让步反馈；表情本身不能判逆转，必要时再评估额外动作 |
| 深化问题背景 | 1 | 独立的新框架思考氛围 | 无专属深化背景；可复用文书纸面 | 法庭子流程 | 1920×1080 | WebP | 不透明 | 建议出现／等待决定 | 缺专属图（纸面可复用） | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/verdict-document.png`（候选）；专用图待核实 | P1 | 先用静态纸面，展示依据与三决定；不以逆转胜利字效代替深化 |
| 拍桌/异议起手音效 | 1—2 | 表示提出质疑或附材料 | 旧记待接音频；建议`audio/objection.ogg`、`audio/present.ogg` | 法庭 | 0.3—1.5秒 | WAV母版＋OGG/MP3 | 不适用 | 异议／举证 | 缺失 | 待核实（未找到实物） | P1 | 仅起手，不代表成立／逆转；举证音也不代表有效 |
| 证物收录、翻卷宗、确认音效 | 3 | 收录／翻阅／确认操作反馈 | 待后续接音频；建议`audio/collect.ogg`、`audio/page.ogg`、`audio/confirm.ogg` | 调查／卷宗／法庭 | 0.1—0.8秒 | WAV母版＋OGG/MP3 | 不适用 | 收录／翻页／确认 | 缺失 | 待核实（未找到实物） | P1 | 翻页与下方环境包共用一份，不重复制作；确认音可与盖章复用 |
| 庭审、调查循环音乐 | 2 | 交锋与调查的不同节奏 | 待音频与音量控制；建议`audio/court-loop.ogg`、`audio/investigation-loop.ogg` | 法庭／调查 | 45—90秒无缝循环 | WAV母版＋OGG/MP3 | 不适用 | 播放／暂停／静音 | 缺失 | 待核实（未找到实物） | P1 | 玩家主动开启，切场淡出不叠播 |
| 逆转突破提示音/短乐段 | 1 | 已确认逆转的受挫与让步 | 待接线；建议`audio/reversal-sting.ogg` | 法庭 | 1—3秒 | WAV母版＋OGG/MP3 | 不适用 | 成立后短音／静音 | 缺失 | 待核实（未找到实物） | P1 | 与异议起手明显区分；视觉0.8—1.2秒不等尾音锁操作 |
| 深化问题提示音 | 1 | 新问题建议出现 | 待音频；建议`audio/reframe-sting.ogg` | 法庭子流程 | 2—4秒 | WAV母版＋OGG/MP3 | 不适用 | 提出建议／静音 | 缺失 | 待核实（未找到实物） | P1 | 提示思考，不表示击败对手；等待决定时不循环催促 |
| 自主议题受理笺与附页 | 受理笺1＋情况附页1 | 议题与选填个人情况融入门前文书 | 仅有GameInput／GameTextarea通用基础 | 门前受理 | 主笺约960×720可滚动 | CSS/内联SVG | 纸面／透明边缘 | 输入／真实分析阶段／澄清／暂不能开庭／服务失败／ready | 缺完整受理样式／状态表现 | `../Zhiyou-yiyi-feat-member4-effects/components/ui/GameInput.tsx`（基础）；完整受理待核实 | P1 | 不新增必填问卷，不造百分比；最终卷宗复用P0双页与印章 |
| 案件墙／档案柜标签与灯光 | 1组 | 可选背景阅读与状态微交互 | 场景已有资料板、书架和灯具，尚无专属交互层 | 大厅 | 背景同画布；标签约320×180 | CSS/内联SVG或透明PNG | 叠层透明 | 默认／聚焦／阅读／关闭 | 背景已有；分层互动待制作 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/investigation-hall.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/backgrounds/archive.png` | P1 | 优先复用背景视觉；独立标签／热点层仅阅读已有信息，不新增隐藏证物或地点 |
| 开门、门锁、盖章、脚步音效 | 4 | 入场仪式与空间动作 | 新增需求，未接线 | 开门／大厅转场 | 开门1—2秒；其余0.1—0.8秒 | WAV母版＋OGG/MP3 | 不适用 | 开启／解锁／盖章／脚步／静音 | 缺失 | 待核实（未找到实物） | P1 | 翻页复用上方；盖章可复用确认音，脚步非每次必播 |
| 法庭与大厅／调查环境底噪 | 2，可共用 | 克制空间感 | 新增需求，未接线 | 法庭／大厅／调查 | 30—60秒无缝循环 | WAV母版＋OGG/MP3 | 不适用 | 循环／静音 | 缺失 | 待核实（未找到实物） | P1 | 轻量室内底噪，不遮对白；可与音乐二选一，不叠加成必需依赖 |
| 判决书分章／逆转镜头覆盖层 | 2组 | 档案分章和重点突破 | 已有四字效Overlay及判决书基础；旧语义待改 | 法庭／判决书 | 全视口自适应 | CSS/内联SVG | 叠层透明 | 播放／跳过／减少动态效果 | 已有基础；分章／复杂演出待补 | `../Zhiyou-yiyi-feat-member4-effects/components/effects/GameEffectOverlay.tsx`；`../Zhiyou-yiyi-feat-member4-effects/components/effects/effect-config.ts`；`../Zhiyou-yiyi-feat-member4-effects/components/ui/Documents.tsx` | P1 | 逆转字效可复用，触发不沿用接受换题；复杂镜头与分章仅P1 |

音频建议WAV母版（44.1/48kHz）和OGG或MP3网页版；短音效去除长空白，音乐与音效分轨，交付无缝循环点与响度说明。文件入目录不等于接线完成；玩家主动开启、可随时关闭，跳过／减少动态效果不重放事件，音频不阻塞普通操作。授权缺失时先保持无声，不新增音频API。

## P2：时间充裕后再做

延续原口型／眨眼、更多表情、额外视角、局部物件、标题音乐、精修纹样与可选字体方向，补全制作登记；不与P0基础状态、P1受挫姿态及基础环境音重复计算。

| 素材名称 | 所属场景 | 用途 | 数量 | 尺寸/比例 | 格式 | 背景要求 | 状态版本 | 当前状态 | 文件路径 | 优先级 | 备注 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 口型、眨眼帧 | 既有角色 | 可选说话／眨眼细节 | 每角色各2—3帧 | 同1200×1600画布／独立五官层 | PNG/WebP | 透明 | 口型／眨眼 | 缺失 | 待核实（未找到实物） | P2 | 旧无帧动画接线；先核实源图，不新增角色 |
| 更多惊讶、释然、拍桌动作 | 既有角色 | 非必要节奏变化 | 每种1—3张 | 同角色画布／脚点 | PNG/WebP | 透明 | 惊讶／释然／拍桌 | 惊讶已有；释然／拍桌缺失 | `../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/defense/surprised.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/prosecution/surprised.png`；`../Zhiyou-yiyi-feat-member4-effects/public/assets/characters/judge/surprised.png`；其余待核实 | P2 | 已存在的惊讶优先复用；基础受挫／让步候选属P1，不在此重复制作 |
| 额外法庭视角 | 法庭 | 可选短镜头 | 3 | 各1920×1080 | WebP | 不透明 | 我方席／裁判席／全景 | 缺失 | 待核实（未找到实物） | P2 | 沿用既有角色空间，不新增业务场景 |
| 调查局部／可点击物件 | 调查 | 背景信息微交互 | 首批4，可按需删减 | 各512×512；同场景光照 | PNG/WebP | 透明 | 档案／录音机／白板／咖啡桌 | 缺失 | 待核实（未找到实物） | P2 | 旧无热点系统；仅阅读已有信息，不引入解谜任务／新检索链 |
| 标题主题音乐／额外环境变化 | 大门／大厅 | 可选长主题与钟声等 | 主题1＋环境变化1 | 主题45—90秒；变化0.5—3秒 | WAV母版＋OGG/MP3 | 不适用 | 循环／事件／静音 | 缺失 | 待核实（未找到实物） | P2 | 基础法庭环境音已为P1；不与P1重复计数 |
| 原创徽章、章节印章、结案纹样 | 档案／判决书 | 可选美术精修 | 1套，含既有4成就变体 | SVG或256×256 | SVG/透明PNG | 透明 | 默认／解锁／归档 | 已有基础徽章组件；精修待补 | `../Zhiyou-yiyi-feat-member4-effects/components/ui/Achievements.tsx`（基础）；精修成品待核实 | P2 | P0已用CSS/SVG基础提示，此项只升级美术，不新增成就 |
| 中文显示字体 | 全部场景 | 仅在系统宋体不足时优化标题 | 1个获授权字族 | WOFF2；仅所需字重 | WOFF2 | 不适用 | 标题／正文，按需 | 缺失 | 待核实（未找到实物） | P2 | 交付网页授权说明；当前不增加字体依赖 |

## 构图示意与适配约定

以1920×1080为素材设计画布，宽屏是主要演示方向，运行时仍随视口自适应。窄屏会裁切背景两侧并重新布置人物和界面，因此不要把必须看到的信息画死在背景里。

```text
法庭主画面（示意）
┌──────────────────────────────────────────┐
│ 场景状态                       探索立场   │
│ 当前议题 / 左上低对比                     │
│                         ┌──────────┐     │
│                         │ 律师立绘 │     │
│                         │ 透明图层 │     │
│ ═══════════ 独立桌沿图层 ════════════════ │
│ ┌ 姓名牌 ─────────────────────────────┐ │
│ │ 对白区域                             │ │
│ └─────────────────────────────────────┘ │
│      回应          追问          异议     │
│ 所选行动内：陈述＋可选补证／去查证        │
└──────────────────────────────────────────┘
```

旧/ui骨架的对席构图为宽屏约43%、右侧放置，窄屏约91%；成员4分支另有场景组合配置，不能直接套用两套百分比。接入时按同一舞台校准位置、基线与对白安全区，角色图不混入桌子、姓名牌或对白。有独立前景时保持其在人像前，避免与背景桌椅重复。

1200×1600仅保留为新制角色的参考画布，不是现有素材实测规格，也不要求为符合该尺寸重画全部人物。当前常态为1024×1536、律师差分1086×1448、检察官差分1122×1402、法官差分512×1024；保留原文件，用索引bounds校准可见角色的底部中心与高度。法官差分留白明显更多，不能仅按整张图片高度等比例切换。若后续统一导出，应一次统一同角色画布／脚点，不按每个动作自动紧裁。

现有8张背景均为1672×941，约16:9，单张约1.86—2.28MB；可先用cover／contain适配，1920×1080是新制目标而非已有规格。图像原件合计41,590,044字节，约39.66MiB；网页导出可制作WebP等压缩副本，背景目标约500KB—1MB、角色约1MB以内，保留原件和透明边缘质量。这些是性能目标，不能把未导出的WebP记成已有文件。

## 前端如何替换

以下为保留的**后续实施说明，本轮不执行**。新增需求不自动创建槽位或导出文件。

1. 先确认采用的文件和角色映射，再由后续开发将分支素材按backgrounds／characters／effects／ui分类导入当前项目public/assets/；保留来源、哈希及母版，不把本机相邻目录路径当网页src。本轮只登记原路径，没有合并素材或代码。
2. 当前/ui骨架从features/ui-skeleton/assets.ts读取；成员4分支从lib/visuals/assets-data.json及lib/assets.ts读取。后续整合需确定一处权威入口并映射旧槽位，避免两套状态。下列路径仅是**导入当前项目并核实文件后**的接入示例：

```ts
courtroom: { src: '/assets/backgrounds/courtroom.png', label: '法庭主背景', hint: '1672×941', kind: 'scene' },
opponent: { src: '/assets/characters/prosecution/neutral.png', label: '对席角色候选', hint: '1024×1536透明立绘', kind: 'portrait' },
```

3. 若后续版本保留“菜单 → 场景预览与素材辅助 → 显示素材边界”，可用其核对槽位；本轮未运行项目验证。大门／大厅新素材须按架构V1.3分层接入，不能假定旧17槽位已覆盖。
4. 后续按V1.3核对大门、卷宗、开门、同一大厅、法庭／调查／证物室与事件构图；三地点往返经大厅，法庭轻量选证不切场。当前骨架中的预写结果只是演示，换题页只对应深化问题，不能作为真实判断已完成的依据。
5. 异议起手、逆转成立、深化问题三者使用不同触发与表现。受挫立绘和突破特效跟随正式逆转结果；深化背景和提示音跟随框架建议，不把同一套素材混用成两个机制。

素材交付时附上来源、作者、可用范围及是否允许修改；统一画风、光照和线条密度，采用Modern Courtroom × Japanese Visual Novel × Mystery Archive，保持深蓝／冷青灰空间、暖金与羊皮纸界面、木质和金属层次，朱红仅作印章／异议强调；避免SaaS卡片墙、过度玻璃拟态与无意义的循环动画。参考原作的镜头与操作层次，角色、背景、音乐和标识采用团队自己的素材。

## 缺口、复用与团队确认

### 后续寻找或制作顺序

此处集中列出仍缺少或仅有基础组件的交付项；具体尺寸、格式、状态和数量沿用前面的需求表。“寻找”包含团队原创制作、从既有源文件分层导出，或取得明确许可的资源，不要求全部外购或重新画图。

| 优先级 | 后续交付项 | 缺口与最小可行做法 |
|---|---|---|
| P0 | 大门入场整套 | 大门底图、独立左右门扉、门锁与门缝光线；先用CSS/SVG分层，完整开门2—3秒且可跳过，不以大厅图代替已完成的大门 |
| P0 | 两个入口与卷宗 | 两块铭牌的状态、案件02封面、展开文书、确认印章；复用按钮／CaseCard／StanceCard和纸面，补完整门前表现，进入本案不加二次确认 |
| P0 | 大厅三入口与本案手记 | 现有中央门大厅底图已齐；仍缺两侧入口层、三门牌、草稿／待证／收录等状态和手记外观，优先CSS/SVG |
| P0 | 空柜与首次说明 | 复用EvidencePanel空列表，补证物柜用途与调查玩法说明；软引导，不锁门、不自动搜索 |
| P0 | 三件证物物件 | 时间账本、成长路径笔记、评价尺度卡，各512×512透明图或SVG；现有证据纸面不是物件插画，不制作必胜提示 |
| P1 | 独立证物室美术 | 证物柜／卷宗架专用背景1张，建议1920×1080；P0先用已有archive.png配管理UI，原来源“08证物管理界面.png”未在归档交付，不计已有 |
| P1，按构图需要 | 透明桌沿／遮挡层 | 独立透明前景未交付；先检查现有法庭桌椅与人物遮挡，确需分层再按同场景画布制作，不强加第二套家具 |
| P1 | 正式品牌图与受理样式 | 原创Logo／徽记定稿、自主议题受理笺与情况附页；基础文字标题和Emblem SVG可先用，自主受理仍属P1 |
| P1 | 音效与音乐 | 当前独立音频为0；按上表补开门／门锁／盖章／翻页／脚步、收录／异议／举证、逆转／深化短音、环境与庭审／调查循环音乐；共用音不重复制作 |
| P1 | 深化、判决与环境增强 | 专属深化纸面／背景、判决书分章及结案装饰、案件墙／柜牌微交互；先复用现有两种纸面与背景，复杂逆转仅在正确事件触发后增强 |
| P2 | 可选精修 | 口型／眨眼、释然／拍桌等尚缺姿态、额外法庭视角与局部物件、精修徽章／纹样／可选字体；惊讶和常见表情已齐，优先复用 |

建议依次完成“大门 → 卷宗 → 大厅门牌与手记 → 三件证物基础表现”，再补专用证物室、音频及复杂演出。已有法庭／调查背景、16张透明角色、两种纸面与四张字效以复用为主。独立桌沿和证物室成品图放P1只调整美术制作顺序，P0的证物管理场景、法庭可读层次与核心交互仍须存在。

### 仍需团队确认的事项

- **美术与身份：**大门／大厅入口层构图、正式Logo与印章；“闻砚”旧槽位如何对应刘看山角色，身份与玩家／对手／立场分别映射；三个既有角色内复用，不新增人物。
- **显示适配：**人物bounds、脚点和法官差分尺度；全景法庭的桌椅遮挡；4:3证据纸面与竖卡比例；压缩副本的透明边缘和实际体积。
- **来源与授权：**每项补作者、原始来源、赛事／网页展示范围、是否允许修改及必要署名。分支路径、来源目录或manifest的“已核验可用”不代替授权记录。
- **交付验收：**成品按统一名称、真实路径、数量、尺寸、格式、透明背景、状态版本与优先级登记；交付可选分层母版和网页导出，音频附循环点／时长／音量信息。未交付的文件不填虚构路径。
- **规则与整合：**先修正旧“接受逆转换题”和独立举证的接入语义，再绑定演出；大厅唯一枢纽、三行动可选附证、逆转不改题、深化三决定不变。音频可关闭、动画可跳过／减动，素材与预览组件不代表业务功能已验收。



## 参考依据

既有设计参考包括[Capcom 在 PlayStation Blog 的官方介绍](https://blog.playstation.com/archive/2019/04/08/phoenix-wright-ace-attorney-trilogys-new-features-detailed-ahead-of-tomorrows-ps4-release/)中的宽屏呈现、调查反馈、Court Record 和角色反应，以及[任天堂官方电子手册](https://www.nintendo.com/eu/media/downloads/games_8/emanuals/nintendo_3ds_2/professor_layton_vs__pheonix_wright__ace_attorney/ElectronicManual_Nintendo3DS_ProfessorLaytonVsPheonixWrightAceAttorney_EN.pdf)中的调查／庭审切换。本次实物结论以已下载分支、资源索引和像素核验为准；新制规格与优先级为本项目制作建议。


## 2026-12-06 大门入场实装与跨版本合并记录

适用页面为 Zhihu-yiyi 的 /ui。以下记录更新前表中标题背景、门扇、门锁与入场音效的状态。路径相对 Zhihu-yiyi。

| 修改位置或资源 | 实际内容与合并说明 |
|---|---|
| public/assets/entrance/frame.webp | 从素材/大门/大门.png 导出，挖空原木门，保留石拱、壁灯和地面。 |
| public/assets/entrance/left.webp、right.webp | 分别来自左门.png、右门.png，收紧水平透明边缘。木质浮雕和天平为门扇固有装饰。 |
| public/assets/entrance/hall.jpg | 法庭大厅.png 的浏览器用图，作为门洞后景。 |
| features/ui-skeleton/EntranceView.tsx · EntranceView | 替换 gateCamera 内部图层。复用 Emblem、卷宗和两条入口回调。标题、提示与铭牌文字由 React 输出。 |
| features/ui-skeleton/entrance.module.css · stage、doorway、entryPlate、data-opening | 坐标以 1672×941 门框为准。门框透明孔、门扇位置与转轴须一起迁移。CSS 实现门缝、边缘投影、菱形锁、地面暖光、六粒浮尘、镜头推进。字体沿用项目 --serif 中文衬线和系统无衬线。 |
| features/ui-skeleton/useEntranceSound.ts · useEntranceSound | 新增 Web Audio 播放与取消调度。音频失败可静默完成。 |
| public/assets/entrance/ 下五个 WAV | entrance-ambience、lock-click、door-opening、transition-whoosh、hall-ambience 均为本次本地合成的 PCM 音效，已接入。大厅声为两秒入场余音。没有必需的外部录音或独立字体缺口。 |
| features/ui-skeleton/UISkeleton.tsx · confirmDossier、onEnterHub、soundControls | 确认仍由 prepare-mvp 处理。将计时结束与跳过接到同一受保护的表现层回调，同一标签页以 sessionStorage 记录完成。保留现有大厅 screenTransition。合并时连同音频 hook 一起迁移，保留目标版本的存档与案件处理。 |

**实际验证**　Edge 1440×900 完整入场及再次入场，1280×720 跳过，390×844 减少动态效果。三个尺寸均测试自主议题说明、卷宗、静音切换、键盘焦点和按钮反馈。浏览器记录双扇反向旋转、光晕增强、末段镜头放大，五段音效按预期调度。全部 WAV 被阻断时完整开门仍进入大厅。43 项 UI 状态测试通过，TypeScript 无错误。音效验证覆盖解码与调度，听感未经人工试听。

## 2026-12-06 大厅连续画面与实录音效修订

本节覆盖上一版入场素材记录。features/ui-skeleton/assets.ts 的 caseHall 改为与门后共用 public/assets/entrance/hall.jpg（来自素材/大门/法庭大厅.png）。CaseHubView.tsx 的三个地点保留可点击铭牌，取消遮挡建筑的占位门框。

public/assets/entrance 新增 key-turn.wav（门锁（钥匙）.flac，0.32 秒）与 heavy-wood-door.wav（开门（沉的木门）.wav，约 0.88 秒）。两段均截取自用户提供录音的起音处并淡出。useEntranceSound.ts 的 cues 与 start 仅在第 0.4、0.7 秒调度这两段。UISkeleton.tsx 的 onEnterHub 调用 sound.stop()。原五个合成 WAV 停用，跳过或直接进大厅均静音。跨版本请同步两个音频、共享大厅图、音效 hook 与调用方。
合并时同步 features/ui-skeleton/hub.module.css 中移除的三条 portalFrame 样式。实测完整开门只调度两段录音，减少动态效果时无音轨，跳过与缺音均可进入大厅。43 项 UI 测试通过。

## 2026-12-06 返回大门后再次开门

此项取代之前同标签页免重播的约定。features/ui-skeleton/UISkeleton.tsx 移除 seen 与 zhiyou-gate-seen 的读写。confirmDossier 和 resumeCase 均调用 startOpening，每次确认新案或继续存档时启动演出。confirmLock 与 performing 只保护当次入场，返回大门后可再次播放。减少动态效果和跳过继续生效。

## 入场字标、游戏徽记与双铭牌更新

素材目录中的古典金色字标、游戏图标、红色按钮边框、蓝色按钮边框分别导出为 public/assets/entrance/{wordmark,emblem,plate-red,plate-blue}.webp。EntranceView.tsx 的 gateTitle 显示徽记与中英文字标，两个 entryPlate 保留可访问的 HTML 标签和动作。entrance.module.css 的 gateTitle、gateEmblem、entryPlate 负责响应式排版与交互。UISkeleton.tsx 的游戏菜单品牌按钮同步使用新徽记。app/icon.png 为同源 64×64 透明标签页图标，使用 Next.js 文件约定。合并时同步上述四张 WebP、图标及三个组件/样式文件。
