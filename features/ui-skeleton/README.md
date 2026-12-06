# UI V1 游戏舞台

`/ui` 使用 Next.js、React、TypeScript 和 CSS Modules。示例案件、调查结果和预写片段在浏览器本地运行。

- `UISkeleton.tsx` 负责场景渲染、门前恢复提示和本地保存。开门演出使用组件展示状态，卷宗确认和大厅导航由 reducer 处理。
- `state.ts` 保存案件、庭审、草稿、证物和场景工作区。三处主要地点均经大厅往返。收录、待附证和正式使用分别记录。
- `storage.ts` 在读取时校验存档，并将 V0 格式迁移到 V2。存档键沿用 `zhiyou-ui-session-v1`。
- `fixtures.ts` 保存地点配置、搜索引导与显式预写片段。编辑载入的片段后恢复为自由输入。
- `assets.ts` 是唯一的 UI 素材注册入口。匹配的原始文件位于 `public/assets/`，缺失素材沿用 CSS 或 SVG 表现。角色姿态按透明可见边界对齐。

运行 `pnpm test:ui` 可验证场景导航、三行动、选证、两类事件与存档。[完整开发与接入报告](../../docs/product/UI_V1_实现与素材接入报告.md)
