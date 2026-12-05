# 特殊演出系统

成员4范围：四张正式字效、可复用播放层、独立预览和现有 Court 的最小事件桥接。没有新增运行时依赖，没有修改共享类型、Game Store、AI Prompt 或 API。

## 启动与预览

在项目根目录执行：

```powershell
pnpm install --frozen-lockfile # 已有 node_modules 时可省略
pnpm dev
```

打开 <http://localhost:3000/dev/effects>。若端口被占用，以终端实际地址为准，例如 `pnpm dev --port 3003`。该路由只在 `NODE_ENV=development` 时可访问；`pnpm build` / `pnpm start` 的生产服务默认返回 404。无需环境变量或 API 密钥。

测试页提供四种直接预览、重播、跳过、取消/模拟暂停、恢复、0.5×/1×/1.5×、手动减少动态效果、系统减少动态效果识别、深浅背景及现有 Scene 切换、宽度/遮罩调试、资源状态与加载重试。所有调试参数仅存在于当前页内存。直接预览会生成新 ID；固定 ID 去重按钮在本页生命周期内只播放一次。接受/保留/搁置逆转、有效/无效异议、晚到响应均为明确标记的演示数据。

## 资源与视觉参数

原件复制自 `D:/College/Zhihu`，存放在 `public/assets/effects/`；URL 为 `/assets/effects/<kind>.png`。复制时保留原始 RGBA、尺寸及内容，无裁切、重绘、滤镜或着色。

| 类型 | 尺寸 | 时长 | 入场 / 停留 / 离场 | 舞台宽度 | 最大遮罩 |
| --- | --- | --- | --- | --- | --- |
| objection 异议 | 1536×1024 | 1050ms | 0–220 / 220–800 / 800–1050ms | 60% | 0.12 |
| press 追问 | 1536×1024 | 850ms | 0–200 / 200–650 / 650–850ms | 50% | 0.08 |
| present 举证 | 1536×1024 | 1100ms | 0–240 / 240–850 / 850–1100ms | 55% | 0.10 |
| reversal 认知逆转 | 1672×941 | 2200ms | 0–300 暗化 / 300–850 显现 / 850–1750 停留 / 1750–2200 淡出 | 75% | 0.35 |

异议轻微横移与 0.94→1 缩放，追问左移 16px→0，举证上移 20px→0，逆转缓慢显现。仅变换整张合成图片。减少动态效果使用 450ms 淡入/停留/淡出，无位移和缩放；用户设置与系统偏好任一个开启即生效。无音效、闪屏或震屏。窄屏适度放大，同时按容器高度限制图片尺寸，保持完整显示。

前三张包含范围较广的半透明柔光，Alpha 最大值为 254，逆转最大值为 255；有效图形与透明留白不同，因此分别配置宽度。没有将柔光误当作黑色背景去除。预览提供纯色背景核对原图边缘。

## 组件用法

```tsx
const effects = useGameEffects((eventId, reason) => {
  // 仅记录视觉完成；不要在这里推进轮次或提交业务结果。
})

// 只在已有控制器确认并提交新行动之后调用；同一行动复用稳定 ID。
effects.play({id: 'session:confirmed-action-id', kind: 'press'})

// 放在 position: relative 的现有场景容器内。
<GameEffectOverlay event={effects.event} onFinish={effects.finish}/>

// 暂停、离开适用阶段或结束探索时立即调用。
effects.cancel()
```

- `effect-config.ts`：资源、时序、尺寸、缓动与运动参数。
- `effect-controller.ts`：一次一条，最多 3 条等待；满队列拒绝新增普通事件。逆转立即取消当前和待播事件并优先播放。保留最多 512 个消费 ID，同页生命周期内不因取消或重渲染重放。
- `useGameEffects.ts`：React 订阅与卸载取消；不监听存档或历史。
- `effect-assets.ts`：预加载、5 秒超时、清理监听/定时器、成功缓存和失败重试。
- `GameEffectOverlay.tsx`：纯视觉层；Web Animations 完成回调与超时兜底，回调只生效一次。资源失败使用文字；不支持 Web Animations 时退化为有限时长的静态提示。
- `effect-adapter.ts`：使用局部函数适配现有 Game / Move / Reply，没有向公共状态新增字段。

所有装饰层不接收指针事件；只有跳过按钮可点击，支持 Tab / Enter。没有全局键盘监听，不吞输入或弹窗按键。Overlay 的 z-index=10，现有确认弹窗 z-index=30，暂停按钮仍在场景外可操作。

## 已接入的正式触发点

1. `Court.send()` 保留原有 `request.current === active` 校验。`applyMove` 结果提交后，才将有效追问、举证或 `Reply.sustained === true` 的异议映射为事件。失败、无效目标、未收录证物和已取消的旧响应不触发。追问/举证选择在响应成功提交之后播，避免将动画误当作请求成功。
2. 行动 ID 来自本地会话序号、提交前笔录长度和轮次；同一次已接纳行动重复通知不会再播。新开庭递增会话序号。刷新或继续存档没有消费历史的代码，因此不重放历史。
3. 现有逆转确认 UI 保留原辩题、发现、引用与三个决定。`decide()` 提交接受决定和新辩题后才播逆转；保留、搁置、候选出现均不触发。场景容器在接受时保持挂载。
4. 原有 `cancel()` 同时取消演出，覆盖暂停调查、返回大厅、结束探索和新开庭。卸载另有清理。动画完成不操作 Game、轮次、观点、API 或存档。
5. 用新 PNG 替代原来“异议成立”的红色 stamp；已有成就提示保持原逻辑。

## 检查方法

```powershell
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

仓库没有 lint 脚本，未新增 lint 体系。新增 Node 测试覆盖资源头、时序、有效事件映射、去重、队列上限、逆转打断、取消、跳过、旧完成回调与订阅清理。

可选浏览器验收脚本使用已有 Playwright 安装，不为应用新增依赖：

```powershell
# 先启动 pnpm dev；用本机 Playwright 模块路径及 Chrome/Chromium 路径替换参数
node tests/browser/effects-check.mjs --playwright <playwright模块路径> --browser <浏览器路径> --url http://127.0.0.1:3000 --court

# pnpm build 后另开 pnpm start --port 3002，再检查生产隔离
node tests/browser/effects-check.mjs --playwright <playwright模块路径> --browser <浏览器路径> --url http://127.0.0.1:3002 --production
```

临时浏览器配置、报告和截图写入被 Git 忽略的 `tmp/effects-browser/`。`--court` 在独立预览验收后，使用全新浏览器 Context 和拦截的演示响应检查实际 Court；不会访问真实远程 API，不触及日常浏览器存档。

### 本次实测结果（2026-12-05）

- `pnpm test`：9/9 通过，含原有 2 项及新增 7 项。
- `pnpm exec tsc --noEmit`、`pnpm build`、`git diff --check`：通过。
- PNG 与来源文件逐字节一致，已核对 Alpha、长宽比和透明边缘。
- 实际 Chrome：四种独立播放/结束、唯一完成回调、重播/跳过、去重、有界队列与逆转打断、暂停/晚到响应、手动/系统减少动态效果、图片 404 文字回退及重试通过。
- 1920×1080、1280×720、390×844，深浅背景均无图形裁切和页面横向滚动；已查看截图。正常预览无 API 请求、存档写入、页面运行错误或素材请求失败。
- 实际 Court + 拦截演示响应：异议成立/不成立、追问/举证提交、选卡不播放、接口失败、暂停取消/旧响应丢弃、接受逆转前后状态、刷新不重播及结束探索取消均通过。
- 生产服务实际浏览器请求 `/dev/effects` 返回 404。
- 初次检查遇到 C 盘空间不足的沙箱启动错误与构建目录 EPERM，按权限流程重试后完成。浏览器临时文件写在 D 盘项目内。已有开发服务运行于 3000，复用该服务，没有结束用户进程。

## 文件清单

| 文件 | 用途 |
| --- | --- |
| `components/effects/effect-config.ts` | 类型、素材路径、动画参数 |
| `components/effects/effect-controller.ts` | 队列、去重、跳过、取消 |
| `components/effects/effect-adapter.ts` | 现有行动与逆转决定的局部桥接 |
| `components/effects/effect-assets.ts` | 预加载、超时及重试 |
| `components/effects/useGameEffects.ts` | React 生命周期、系统减少动态效果 |
| `components/effects/GameEffectOverlay.tsx` | 通用演出层及失败回退 |
| `components/effects/game-effects.module.css` | 演出作用域样式 |
| `components/effects/EffectPreview.tsx` | 独立预览与业务模拟 |
| `components/effects/preview.module.css` | 预览作用域样式 |
| `app/dev/effects/page.tsx` | 开发路由及生产 404 |
| `components/Court.tsx` | 最小正式接入与取消桥接 |
| `public/assets/effects/{objection,press,present,reversal}.png` | 四张原始 RGBA 素材 |
| `tests/effects.test.mjs` | Node 测试 |
| `tests/browser/effects-check.mjs` | 独立预览/生产隔离浏览器验收 |
| `tests/browser/court-effects-check.mjs` | 实际 Court 的模拟响应验收 |
| `.gitignore` | 排除浏览器临时文件 |
| `docs/知有异议_特殊演出开发指令.md` | 用户指定开发指令原文 |
| `docs/superpowers/plans/2026-12-05-game-effects.md` | 实施计划与完成记录 |
| `docs/effects.md` | 使用、验证与联调说明 |

原先已存在的未跟踪 `AGENTS.md` 未修改。当前分支仍为 `feat/member4-effects`，没有提交、推送或合并。

## 后续联调与取舍

- 成员2若增加稳定 action/decision ID，直接传给适配器替换当前局部派生 ID；继续沿用请求有效性校验。当前 `Reply.sustained` 的明确语义已可接入，不映射泛化的 supported 状态。
- 成员1/3替换场景与角色时，保留定位容器和可操作的暂停按钮，并复测正式 PNG 场景组合。当前仓库只有 Scene / counsel.svg，预览据实复用，未擅自接入仓库外其他背景。
- 证物的出示结果保持现有证物档案和笔录。现有 Evidence 是 Court 内部函数，本任务未为 P1 接续证物卡演出而重构其他 UI；可后续在团队确认公共证物卡接口后接续展示已提交证物。
- 真正模型/知乎服务端到端联调不属于这次独立验收；浏览器 Court 测试使用明确模拟的响应。后续重点确认真实裁判字段与请求取消规则继续一致。
