# 视觉系统接入手册

本轮交付阶段03—06：素材工程化、公共 UI Gallery、场景组合工作台及团队接入基础。组件只展示 props 并回调用户意图，不推进庭审、收录证据、解锁成就或生成判决书。正式法庭、调查和结算页面没有在本轮重写。

## 本地运行

在项目根目录执行 `pnpm dev`，依赖不存在时先按 README 执行 `pnpm install --frozen-lockfile`。

- [公共 UI Gallery](http://localhost:3000/dev/ui)：组件状态、中文内容、输入法、弹窗、证物与文书预览。
- [场景工作台](http://localhost:3000/dev/scenes)：背景、人物、UI、原有演出和布局调参。
- [已有特殊演出测试](http://localhost:3000/dev/effects)：原有功能保留，增加两页导航。

三个路由都在服务端检查 `NODE_ENV`，生产默认返回 404。没有添加默认公开的部署开关，不调用 LLM 或知乎 API。

## 资产索引与身份

完整中英文映射、尺寸、透明度、版本取舍见 [asset-manifest.md](asset-manifest.md)，逐文件 SHA256 见 [asset-manifest.json](asset-manifest.json)。

资源入口：`lib/assets.ts`，静态数据：`lib/visuals/assets-data.json`。

```tsx
import {assetIndex, characterAsset, backgrounds, characterAssets} from '../lib/assets'

assetIndex.courtroom.src // /assets/backgrounds/courtroom.png
characterAsset('defense', 'thoughtful') // defense-thoughtful，使用已补充透明差分
characterAsset('judge', 'surprised') // judge-surprised
```

运行时仅包含仓库 URL。资源没有使用外部本机路径，也没有运行时读取原素材目录。

- 背景：`case-hall`、`courtroom`、`investigation-hall`、`archive`、`witness-room`、`counterexample`、`forum`、`verdict-document`。最后一个是文书纸面，并非物理房间。
- 人物共16项：律师 neutral/confident/thoughtful/downcast/objection/surprised；检察官 neutral/counterattack/thoughtful/acknowledging/confident/surprised；法官 neutral/listening/gavel/surprised。ID为 identity-variant，例如 `defense-objection`。
- UI 纸面：`evidence-paper`。公共证据卡本体仍是 CSS + DOM，不用完整 UI 截图模拟交互。
- 原有四字效路径不变；播放继续使用 `components/effects`，不通过新的索引重写演出逻辑。

`defense` / `prosecution` / `judge` 表示角色身份，独立于正/反方和玩家/对手。不能根据“正方表情”等源目录名决定业务立场。法官默认图由用户明确选定重点目录版本。

重点目录的16个人物候选现均有运行时对应资源：原有6张加上用户补充的10张RGBA透明表情。源目录的黑/白背景RGB保留为溯源记录；运行时使用 public 中的透明版。资源索引总数29项。尺寸、Alpha和bounds从当前PNG重新核对，不直接采用可能过期的 outputs 导入清单。渲染通过bounds修正底部中心锚点，不裁切或改写PNG；未提供的表情仍回退neutral。

## 主题与公共组件

入口：`components/ui/index.ts`。样式：`components/ui/ui.module.css`。tokens：`styles/game-tokens.css`，仅作用于 `.game-theme`，不覆盖队友页面。

```tsx
import {GameTheme, GamePanel, GameButton, GameInput, DialogueBox} from '../components/ui'

<GameTheme>
  <GamePanel title="当前论点" actions={<GameButton onClick={onInspect}>查看依据</GameButton>}>
    <p>{claimText}</p>
  </GamePanel>
  <GameInput label="检索条件" value={query} onChange={e => setQuery(e.target.value)} onSubmitValue={onSearch}/>
  <DialogueBox speaker={speakerName} identity="prosecution" text={dialogue} typewriter onContinue={onContinue}/>
</GameTheme>
```

主要 tokens：surface `#252a31`、panel `#343d48`、border `#8d7f65`、brass `#b19b73`、paper `#e2d9c8`、text `#ece7dd`、muted `#c0c1bd`；角色色与四种动作色分别管理。字体使用本地中文系统字体，不依赖外链。

统一间距 4/8/12/16/24px，轻量边框与 3px 圆角，静态角标装饰，160ms 过渡。场景层级背景0、人物1—9、UI10/11、演出20，原生 dialog 进入浏览器 top layer。主题尊重系统减少动态效果。

| 组件 | 实际 props 与职责 |
| --- | --- |
| GameButton | 原生 button props；variant=primary/secondary/quiet/action、selected、loading；loading 自动 disabled |
| GameIcon | name=press/objection/present/investigate/back/continue/close/book、size；复用现有 Emblem SVG，图标按钮需 aria-label |
| GamePanel | title、children、actions、className |
| GameModal | open、title、children、onClose、onConfirm?、closeable?；原生模态焦点约束、Esc 和关闭后焦点恢复 |
| GameInput | 原生 input props、label、error?、onSubmitValue?；输入法组合期间 Enter 不提交 |
| GameTextarea | 原生 textarea props、label、error?、onSubmitValue?；普通 Enter 换行，Ctrl/⌘+Enter 在非组合状态提交 |
| SpeakerNameplate | name?、identity?；无姓名不渲染，长姓名可换行 |
| DialogueBox | text、speaker?、identity?、variant=speaker/none/system、typewriter?、onContinue?；长文内部滚动、空文本提示、显示全文 |
| StatusTag | children、tone=neutral/demo/active/paused/error，状态使用文字表达 |
| CaseCard / StanceCard / LocationCard | title、description、assetId?、selected?、onSelect?、children? |
| EvidenceCard | evidence、onSelect?、selected?；EvidenceView 类型从同一入口导出 |
| EvidencePanel | evidence[]、onSelect?(id)，空列表提示，长列表滚动 |
| AchievementBadge | name（四种真实名称）、reason?、unlocked?；不自行解锁 |
| AchievementToast | open、name、reason、onDismiss、durationMs?；轻量通知，清理计时器 |
| ReversalPreviewBlock | oldTopic、proposal（既有 Proposal）、onDecide?(decision)；只回调三个决定 |
| VerdictDocument | verdict（既有 Verdict）、title?；长文档、空分组与动态中文 |

EvidenceView 沿用当前 Card 的 id/title/summary/type/source/relevance/url/author，并允许纯展示字段 date/readScope/collected。没有修改公共 Card。只有调用方提供的 HTTP(S) 来源链接会展示；无链接不伪造链接，source=demo 始终标为演示，未提供读取范围时明确说明。

## 场景组件与配置

入口：`components/scenes/SceneFrame.tsx`、`SceneBackground.tsx`、`CharacterSprite.tsx`。

默认布局与 Zod 校验：`lib/visuals/scene-config.ts`。

```tsx
import {GameTheme, DialogueBox} from '../components/ui'
import {SceneFrame} from '../components/scenes/SceneFrame'
import {sceneDefaults} from '../lib/visuals/scene-config'
import GameEffectOverlay from '../components/effects/GameEffectOverlay'
import {useGameEffects} from '../components/effects/useGameEffects'

const effects = useGameEffects()

<GameTheme>
  <SceneFrame
    config={sceneDefaults.courtroom}
    dialogue={<DialogueBox text={text} speaker={name} identity="defense"/>}
    effects={<GameEffectOverlay event={effects.event} onFinish={effects.finish}/>}
  >
    {/* 需要的顶部信息、按钮、证据卡；业务控制器仍在外部 */}
  </SceneFrame>
</GameTheme>
```

SceneFrame 是 16:9 定位上下文，接收 config、children（UI 槽）、dialogue、effects、guides。无需放置人物的房间默认 sprites 为空；法庭、档案馆、访谈室、交流所有各自布局。

SceneBackground 接收 assetId、fit、focalXPercent、focalYPercent；失败回退纯色与文字。

CharacterSprite 接收 placement，可选 identity/emotion；显式 placement.assetId 可直接预览每张已导入立绘，identity/emotion 则通过 characterAsset 解析。加载失败先回退同身份 neutral，再显示占位。图片保持比例，底部中心锚点；flipX 默认关闭。

SpritePlacement：id、assetId、visible、xPercent、bottomPercent、heightPercent、flipX、zIndex。位置以整个舞台百分比为单位，人物高度以可见边界校正后的高度计算。角色图层限定1—9，不覆盖公共 UI。

SceneVisualConfig：id、backgroundAssetId、fit、focalXPercent、focalYPercent、sprites、dialogue（widthPercent/bottomPercent/xPercent）。沿用 archive/witness/counterexample/forum 地点 ID，没有修改现有 locations 定义。

没有独立前景素材时，不创建假路径，不重复叠加背景中已有桌椅。必要的前景槽可在素材和遮挡方案确认后补入；本轮不自动绘制前景。

## 工作台调参与正式应用

`/dev/scenes` 左侧预览、右侧调参；小视口参数转到下方。

- 背景适配与焦点、角色组合/透明差分、独立位置/基线/高度/翻转/图层、对话框布局实时更新。
- 可开关姓名牌、对话框、顶部信息、操作栏、证物卡、状态；支持长/短/空中文。
- 1920/1600/1280 设计基准适配16:9容器，另有缩放与安全区；真实小窗口另做验收。
- 字效按钮生成本地预览 ID，沿用既有 useGameEffects / GameEffectOverlay。支持速度、重播、跳过、清除及减少动态效果；场景切换取消当前与队列。
- “静态检查”取消演出，保持布局可检查；不是业务暂停或新动画编辑器。

草稿键：`zhiyouyiyi.dev.scene-presets.v1`，正式页面不读取。切换场景保留每场景内存草稿；“保存场景预设”保存全部布局，刷新恢复。UI开关与演示文本是当前工作台状态，不伪装成正式游戏设置。

导入导出格式：

```json
{
  "schemaVersion": 1,
  "scenes": [
    {
      "id": "archive",
      "backgroundAssetId": "archive",
      "fit": "cover",
      "focalXPercent": 50,
      "focalYPercent": 50,
      "sprites": [],
      "dialogue": {"widthPercent": 90, "bottomPercent": 3, "xPercent": 50}
    }
  ]
}
```

允许单场景或最多8个场景，最多3个人物槽；校验版本、已知场景、资源类别、槽/场景 ID 唯一、有限数值范围与未知字段，最大100KB。无效导入不改变当前草稿。损坏存储回退默认；保存失败可继续在内存编辑并导出；剪贴板不可用时显示 JSON 手动复制。

正式应用：调参 → 导出 JSON → 用户确认 → Codex 用 parseScenePresets 校验 → 将确认值更新至 sceneDefaults → 检查/浏览器复测。没有网页写源文件 API，也不自动将调试值写回默认值。

## 团队接入边界

### 成员1：法庭

在约定接入时用 SceneFrame 替换视觉容器，将现有 dialogue / emotion / speaker 映射到公共组件，按钮回调继续调用现有控制器。原有有效请求检查、异议成立判断、追问/举证提交和接受逆转触发保持不变；暂停或离开阶段调用现有 effects.cancel()。本轮没有替换 Court 的正式布局。

### 成员3：调查与证物

用地点 ID 选择 sceneDefaults 或背景，LocationCard 只回调选择；GameInput 支持组合输入，提交回到原搜索函数。EvidenceCard/Panel 接收业务提供的材料，保留 source/readScope/url，不自动检索、收录或举证。

### 成员2：AI 与状态

当前 Reply.emotion 的 neutral/confident/thoughtful/surprised 均可解析对应的律师/检察官透明差分，额外姿势可按实际variant直接指定；未提供的表情回退默认。角色 identity、玩家/对手和正/反方需由控制器明确映射，不根据素材文件名猜测。继续使用现有 Reply.sustained 与新提交的有效行动触发演出。未来若提供稳定行动/决定 ID，直接接现有适配器；无需新增视觉 GameState。

待确认：正式角色命名/identity映射、真实资料读取范围字段、动作姿势与emotion的映射、法官差分实际触发语义、独立前景资源。当前三页为开发预览，不代表首页、逆转确认、成就档案与判决书正式业务已完整接入。

## 检查与限制

常规：`pnpm test`、`pnpm exec tsc --noEmit`、`pnpm build`、`git diff --check`。仓库未配置 lint 脚本，未引入新工具链。

浏览器脚本（使用已有 Playwright，不新增项目依赖）：

```powershell
node tests/browser/visuals-check.mjs --playwright <本机Playwright模块路径> --browser <Chrome路径> --url http://127.0.0.1:3000
# 生产服务启动后使用同脚本加 --production，检查三个开发页404
```

截图与报告仅写入 Git 忽略的 `tmp/visual-check/browser/`。原有 `tests/browser/effects-check.mjs --court` 保留，继续检查演出及最小Court桥接。素材扫描工具只读源目录，导入工具遇到同名不同哈希会拒绝覆盖。

已知美术限制：缺独立前景、席位、Logo和纹理；原背景已画家具，人物遮挡与尺度最终须团队确认，用户导出的草稿不能自动变成正式方案。10张透明版已由用户补充并接入；本次只更新索引和元数据，没有改动图像。个别耳缘/符号的细亮边仍需在正式场景尺寸下人工复核。

## 本轮验收记录（2026-12-05）

### 测试、类型与构建

- `pnpm test`：15/15 通过（原有9项 + 新增6项）。
- `pnpm exec tsc --noEmit`：通过。
- `pnpm build`：通过，三个开发路由均有生产保护。
- `git diff --check`：通过。
- 44张源图片 SHA256 与最初盘点全部一致；15张新增资源与母版逐字节一致；四张已有字效未改动。
- 项目未配置 lint 脚本，未运行或声称通过不存在的 lint。

### UI Gallery 浏览器验收

真实 Chrome 检查通过：主要操作、loading 不触发、中文输入法组合 Enter 不提交/结束后可提交、短/长/空对话及显示全文、弹窗 Tab 焦点循环/Esc/关闭恢复焦点、成就提示、来源链接与缺失状态、390px 窄屏无页面横向溢出。

### 场景工作台浏览器验收

真实 Chrome 检查通过：实时参数、各场景独立草稿、保存/刷新恢复、复制当前配置/下载全部配置、有效导入/无效原子拒绝/恢复默认、正式存档不被读写、所有8种背景和6张透明人物、原有四字效/跳过/重播、场景切换取消旧演出、减少动态效果、长中文及纯场景模式。视口覆盖1920×1080、1600×900、1280×720、390×844，舞台保持16:9。

正常路径没有新增页面运行错误、失败素材请求或 API 请求。有效304缓存响应不作为资源失败。

异常路径单独注入：背景及人物404时显示占位；图片在 React hydration 之前已经失败也会被挂载状态检查捕获；损坏JSON与禁用localStorage仍能使用默认配置和内存调参。

截图目录：`tmp/visual-check/browser/`，包含 `ui-gallery-1600.png`、`ui-gallery-390.png`、`scene-stage-1920.png`、`scene-stage-1600.png`、`scene-stage-1280.png`、`scene-stage-390.png`、三张法官差分与默认图、`image-fallback.png`。已实际查看场景与窄屏截图，修正了窄舞台对话区域占用及纸色背景链接对比度。完整机器结果见同目录 `report.json`。

### 生产隔离与原有演出回归

- 本地生产服务通过实际浏览器请求确认 `/dev/ui`、`/dev/scenes`、`/dev/effects` 均返回404；报告 `report-production.json`。
- 原有 `effects-check.mjs --court` 全部通过，包括四字效、去重/打断/清理、图片回退、系统/手动减少动态效果、存档隔离，以及实际Court使用模拟响应的有效异议、举证/追问、失败/旧响应、暂停、逆转确认、刷新及结束探索检查。
- 浏览器第一次在沙箱内被 `ERR_NETWORK_ACCESS_DENIED` 阻止访问本机服务，按权限流程在沙箱外完成验收。没有调用远程模型或知乎 API。

## 本轮文件与 Git 范围

- 新资源：`public/assets/backgrounds/`（8）、`characters/`（6）、`ui/evidence-paper.png`（1）。
- 新资源和布局模块：`lib/assets.ts`、`lib/visuals/assets-data.json`、`lib/visuals/scene-config.ts`。
- 新公共组件：`components/ui/`（主题、按钮、图标、输入、对话、面板/弹窗、状态、卡片、证物、成就与文书），`styles/game-tokens.css`。
- 新场景组件：`components/scenes/SceneFrame.tsx`、`SceneBackground.tsx`、`CharacterSprite.tsx`、`scene.module.css`。
- 新开发页：`app/dev/ui/page.tsx`、`app/dev/scenes/page.tsx`；主体与控件在 `components/dev/`。
- 已有页面最小修改：`components/effects/EffectPreview.tsx` 只增加视觉开发页导航，没有修改动画配置、队列、Overlay 或正式触发逻辑。
- 新工具和测试：`tools/inspect-visual-assets.py`、`tools/import-visual-assets.py`、`tests/visuals.test.mjs`、`tests/browser/visuals-check.mjs`。
- 文档：本文件、asset-manifest.md/json、两份用户开发文档副本及 `docs/superpowers/plans/2026-12-05-visual-system.md`。
- `.gitignore` 增加 `/tmp/visual-check/`，浏览器和联系图产物不进入提交。

当前仍在 `feat/member4-effects`。原先未提交的特殊演出代码和Court差异被保留；本轮没有修改Court/Investigation/Opening业务代码、共享类型、Game Store、API或Prompt。原先未跟踪的AGENTS.md保持原状。未提交、推送、切换或合并分支，也未自动stash。建议用户审阅后按素材/公共组件/工作台与文档分组处理，避免把上一轮未提交改动误当作本轮新增业务修改。

## 补充透明表情索引更新

用户随后将10张透明表情放入项目资源目录，并要求接入运行时。现已更新 assets-data.json：29项资源，其中16项人物；律师与检察官各6项（默认+5张表情），法官4项。已有菜单按 characterAssets 动态生成，无需复制一套表情列表，也没有修改正式业务或特殊演出。

尺寸、真实Alpha范围、可见边界和目标SHA256均从当前PNG重新读取。outputs/character-expressions/assets-import.json 的部分边界与当前文件不同，仅用于核对命名，未直接复制过期边界。源目录RGB的sha256/alpha保留在manifest，当前透明版另记targetSha256/runtimeMetadata；重新运行导入工具会保留已补充的透明版索引，不会回退为缺失。

本次检查：`pnpm test` 16/16、`pnpm exec tsc --noEmit`、`pnpm build`、`git diff --check`通过。定向浏览器验收 `visuals-check.mjs --expressions-only` 逐张切换十种表情，验证每个身份6个选项、图片比例、底部基线、无素材失败/运行错误/API请求/存档写入；报告为 `tmp/visual-check/browser/report-expressions.json`。已查看律师异议的真实场景截图。源目录44张图片哈希保持不变；本次没有重绘、去背或改写PNG，仍未提交或切换分支。

## 本地阶段版本

阶段标识：`member4-visual-foundation-v1`，对应本地功能分支 `feat/member4-effects` 的视觉基础交付。标签用于定位这一版代码、29项运行资源、测试和文档；具体提交哈希以 `git rev-parse member4-visual-foundation-v1^{commit}` 为准。前文“未提交”等描述是开发过程中各次验收的历史状态。

保存前按 Git 开发手册重新运行16项测试、类型检查、生产构建与暂存区检查，并用本地模型演示模式实际走通：选择立场→庭审追问→暂停调查/检索/收录→回庭举证→主动结案→查看判决书→刷新恢复。未调用远程模型或知乎服务。浏览器回归使用针对业务提示的定位，避免误匹配 Next.js 开发编译状态。

提交范围包含正式源码、运行素材、测试及必要文档；不包含 AGENTS.md、outputs/、静态临时表情预览HTML、截图、依赖、构建目录或环境文件。这些被排除的现有文件保持原状。本地标签不等于远程备份；后续按团队 Git 开发手册，在公共 origin/dev 条件具备后同步、合并和交付。当前私有功能分支不自动推送，不自动创建PR、切换或合并分支。
