# Agent 开发规范

开发或执行 Git 操作前先阅读 [团队 Git 开发手册](docs/知有异议_git开发手册.md)。文档中带日期的分支状态是历史记录，操作前核对实际分支与工作区状态。

此工作区使用本地任务分支 `court-prototype-integration`；此前的远端交付分支是 `origin/mydev-court-prototype-integration`。公共原型引用为 `origin/dev/prototype`，2026-12-07 本轮同步目标为 `c198662`；后续先获取并核对实际最新引用。继续按团队规范先把公共进展合入任务分支、处理冲突并验证，再交付公共分支；未经当前任务授权不要推送公共分支。

保留正式引擎、API 和 `useSession` / `LiveContext` 会话逻辑；旧演示分支中的浏览器脚本仅用于历史对照。当前整合回归入口是 `tests/browser/court-live-integration-check.mjs`。

修改 Next.js 接口前查阅安装版本的 `node_modules/next/dist/docs/`。凭证只放受控的服务端环境，不写入源码、命令参数或日志。
