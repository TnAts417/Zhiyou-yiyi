# UI 与场景整合 Implementation Plan

**Goal:** 工程化素材、公共 Soft Noir 组件、/dev/ui 与 /dev/scenes，保留既有特殊演出。

**Architecture:** 静态资源索引 + 与业务独立的场景配置/校验；命名空间 tokens、React/CSS Modules 公共组件；开发路由使用相同组件并复用已有演出 hook/Overlay。

**Tech Stack:** 当前 Next.js 16、React 19、TypeScript、Zod、Node tests，不增加运行时依赖。

**Spec:** `docs/知有异议_UI与场景整合_Codex开发指令_更新版.md`（阶段03—06，原件只读复制）。

## Global Constraints

- 当前 feat/member4-effects 分支，不提交、切分支、推送、合并或 stash。
- 保留所有已有演出工作；不修改业务类型、Store、API 和队友页面。
- 源素材只读；英文复制，哈希防覆盖，歧义版本待确认。
- 调试存储与正式存档隔离；生产开发页 404。

## Review Focus

- 嵌套人物目录路径去重与 SHA256 重复检测、版本冲突不自动覆盖。
- 角色与正/反方解耦；缺表情/图片失败有明确回退。
- 弹窗焦点、Esc/恢复焦点、输入法 Enter、长中文和来源缺失。
- 数值范围、资源 ID、配置版本及存储异常的校验，非法导入原子拒绝。
- 场景切换取消旧演出，真实小视口、层级与生产路由隔离。

## Tasks

- [x] 素材只读扫描、联系图核验、映射/复制/索引及盘点报告。
- [x] lib/visuals 场景配置与校验，资源回退组件及 SceneFrame。
- [x] components/ui 公共组件与隔离 tokens，完整 /dev/ui Gallery。
- [x] /dev/scenes 布局调参、独立草稿/导入导出、复用四种演出。
- [x] docs/visual-system.md 接入文档、Node/浏览器测试、原有效果回归及生产隔离验收。

验证：pnpm test、pnpm exec tsc --noEmit、pnpm build、git diff --check 和真实浏览器。
