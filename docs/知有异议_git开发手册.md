# 知有异议开发手册

Git 协作以 [Git 操作规范]为准。本文把规范中的分支流程对应到当前仓库

## 分支怎么用

| 分支 | 用途 |
| --- | --- |
| `main` | 当前远端默认分支。按团队安排集成，日常开发从 `dev` 派生。 |
| `dev` | 公共开发分支，接收已验证的工作。通过合并私有分支更新。 |
| `mydev` | 规范里的本地私有分支示例名。每项任务可以取易识别的名字，例如 `mydev-investigation`。开发、暂存、提交和解决冲突都在此完成。私有分支只保留在本地。 |

截至 2026-12-05，远端只有 `main`，当前本地 `dev` 已从 `origin/main` 建立。现在可执行下面的开工步骤，其中同步以 `origin/main` 为来源。完成后保留私有分支和本地提交，等团队建立远端 `dev` 再按交付流程操作。

新成员按规范配置 GitHub SSH key，并通过 `git remote -v` 核对远端。本地已有 HTTPS 克隆且需要推送时，按团队规范配置 SSH 后，可用 `git remote set-url origin git@github.com:TnAts417/Zhihu-yiyi.git` 切换。首次克隆且需要跳过录屏时，在父目录执行以下 PowerShell 命令。

```powershell
git clone --filter=blob:none --no-checkout git@github.com:TnAts417/Zhihu-yiyi.git
Set-Location Zhihu-yiyi
@('/*', '!/*.[mM][pP]4', '!/*.[mM][oO][vV]', '!/*.[wW][eE][bB][mM]') | git sparse-checkout set --no-cone --stdin
git branch -r
# 仅在远端尚无 dev 且本地也没有 dev 时执行
git switch --no-track -c dev origin/main
# 如果已有 origin/dev 且本地还没有 dev，改为 git switch --track origin/dev
```

## 开工与提交

先用 `git status --short --branch` 确认当前分支和待处理文件。在本地 `dev` 同步公共进度，再创建任务分支。以下命令以调查功能为例。

```powershell
git switch dev
git fetch origin
git merge --ff-only origin/main  # 远端 dev 建立后改用 origin/dev
git switch -c mydev-investigation
```

继续已有任务时，最后一步改为 `git switch mydev-investigation`，再执行 `git merge dev`。开发和验证完成后，检查差异并按路径暂存本次修改。

```powershell
git status --short --branch
git diff
git add -- components/Investigation.tsx
git diff --cached
git commit -m "调整调查证物展示"
```

暂存前检查文件范围，避免纳入密钥、依赖目录、构建产物、录屏或其他人的本地资料。当前 `.gitignore` 已覆盖 `.env.local`、`node_modules/` 和 `.next/`。

## 交付到公共开发分支

团队建立 `origin/dev` 后执行。先同步公共分支，再按规范做两次合并。每一步成功后再继续。

```powershell
git switch dev
git fetch origin
git merge --ff-only origin/dev
git switch mydev-investigation
git merge dev
```

如果有冲突，在私有分支查看 `git status`，修正冲突文件后用 `git add -- <路径>` 暂存，再执行 `git merge --continue`。需要放弃本次合并时，在私有分支执行 `git merge --abort`。结合变更范围重新验证后再交付。

```powershell
git switch dev
git merge --ff-only mydev-investigation
git push origin dev
```

推送时若远端出现新提交，保留本地工作。执行 `git fetch origin` 后回私有分支执行 `git merge origin/dev`，在该分支解决冲突并重新验证，再回 `dev` 快进合并和推送。推送成功后可用 `git branch -d mydev-investigation` 清理本地任务分支。

## 本地运行与验证

使用 Node.js 22 LTS 或更新版本及 pnpm。从项目根目录运行 `pnpm install` 和 `pnpm dev`，打开终端显示的地址，通常是 `http://localhost:3000`。生产构建用 `pnpm build`，构建后可用 `pnpm start` 本地预览。

默认可用演示模式体验首案。联调真实模型时，将 `.env.example` 复制为 `.env.local`，填写服务端变量 `LLM_API_KEY`、`LLM_MODEL` 和带版本路径的 `LLM_BASE_URL`，随后重启。当前调查使用演示证据。大模型联调和知乎搜索接入是两项独立工作。

| 改动位置 | 主要职责 |
| --- | --- |
| `app/page.tsx`、`components/` | 大厅、庭审、调查和场景交互 |
| `app/api/` | 案件、庭审、调查与判决书接口 |
| `lib/game.ts`、`lib/game-input.ts`、`types.ts` | 游戏状态、输入校验和共享类型 |
| `lib/case.ts`、`lib/locations.ts` | 首案及调查地点数据 |
| `lib/ai.ts`、`lib/debate.ts`、`lib/zhihu.ts` | 模型传输、庭审逻辑与调查适配 |

交付代码前运行 `pnpm build`，并按改动范围手动验证。涉及主流程时，走一遍选立场、庭审追问、调查并收录证物、回庭举证、主动结案和查看判决书。改动存档时额外检查刷新后能从大厅继续。改动真实模型时记录验证所用模式及接口结果。
