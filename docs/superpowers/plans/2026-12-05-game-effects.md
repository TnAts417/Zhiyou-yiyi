# 特殊演出系统 Implementation Plan

> 本次按用户要求直接在当前分支实施，不提交、不推送、不切换分支。

**Goal:** 用四张正式 PNG 实现独立可测、可复用且不影响业务状态的特殊演出。

**Architecture:** 配置与有界队列为独立 TypeScript 模块；React Overlay 负责资源加载、动画与无障碍；局部事件适配器只消费 Court 已提交的有效行动。开发页复用 Scene，不调用 API、不读写存档。

**Tech Stack:** 现有 Next.js 16 / React 19 / TypeScript / CSS Modules / Node test。

**Spec:** `docs/知有异议_特殊演出开发指令.md`（原件来自 `D:/College/Zhihu`）。

## Global Constraints

- 保留四张原始 PNG，不重绘、滤镜、裁切或拉伸。
- 时长 1050 / 850 / 1100 / 2200ms，逆转最大遮罩 0.35。
- 不修改共享 Game 类型、Store、API、AI 判定或轮次规则。
- 只有新提交的有效事件可播放；逆转仅玩家接受后触发。
- 生产默认不公开开发页；预览不污染正式存档。

## Review Focus

- 重复 ID、快速点击与 StrictMode 不重复完成；队列最多 3 个等待项。
- 暂停、退出及卸载清空动画、资源监听与队列；旧响应不触发演出。
- 素材失败/超时显示文本且可结束、跳过，资源恢复可以重试。
- 系统或手动减少动态效果使用淡入淡出，不移动、不缩放。
- 1920、1280 及窄屏完整显示，跳过按钮键盘可用，生产页 404。

## Tasks

- [x] 1. 复制指令与 PNG；建立 `components/effects/effect-config.ts` 资源/时序配置。
- [x] 2. 在 `effect-controller.ts` 和 `effect-adapter.ts` 实现局部队列、去重与有效事件映射；`tests/effects.test.mjs` 验证去重、打断、取消、回调与业务映射。
- [x] 3. `useGameEffects.ts` 接 React 生命周期；`GameEffectOverlay.tsx` 与 CSS Module 实现预加载、四种动画、失败文本、跳过、速度与减少动态效果。
- [x] 4. `EffectPreview.tsx` 和 `app/dev/effects/page.tsx` 实现背景切换、四种直放、重播、速度、取消、业务模拟、去重与晚到响应测试。
- [x] 5. `components/Court.tsx` 只在现有状态提交后桥接事件、场景内挂 Overlay，暂停与退出立即清理。
- [x] 6. 执行 Node 测试、tsc、生产 build，实际浏览器检查独立页与四张素材、异常控制、尺寸和生产 404；记录联调说明于 `docs/effects.md`。

验证命令：`pnpm test`、`pnpm exec tsc --noEmit`、`pnpm build`、本地浏览器自动验收（沿用宿主 Playwright，不增加项目依赖）。
