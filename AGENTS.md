# Agent 开发规范

开发或执行 Git 操作前先阅读 [团队 Git 开发手册](docs/知有异议_git开发手册.md)。文档中带日期的分支状态是历史记录，操作前核对实际分支与工作区状态。

此工作区是本地任务分支 `mydev-court-prototype-integration`，以 `dev/prototype` 为基线迁移 V3.2 法庭视觉增量。后续同步按团队规范先把公共进展合入任务分支、处理冲突并验证，再交付公共分支；未经当前任务授权不要推送公共分支。

保留正式引擎、API 和 `useSession` / `LiveContext` 会话逻辑；旧演示分支中的浏览器脚本仅用于历史对照。当前整合回归入口是 `tests/browser/court-live-integration-check.mjs`。

修改 Next.js 接口前查阅安装版本的 `node_modules/next/dist/docs/`。凭证只放受控的服务端环境，不写入源码、命令参数或日志。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
