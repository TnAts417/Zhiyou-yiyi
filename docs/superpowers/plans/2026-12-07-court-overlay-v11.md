# Court Overlay V1.1 实施计划

以用户本轮正文为完整规范；在现有 court-prototype-integration 工作区直接实施，不提交或推送。

1. 记录初始 Git 状态、现有页面运行截图和素材元数据；核对既有共享字体、ArchiveAction、ArchiveIcon、会话存档和结案规则。
2. 新建仅供三个辅助界面使用的 CourtOverlay 原生 dialog 壳及样式，统一标题、关闭、Esc、焦点、独立正文滚动、淡入淡出；桌面完整保留素材比例，窄屏使用保角的九宫格材质适配。
3. EvidenceBook 保留原生 line 顺序，按相邻真实 topic/round 分段；使用 courtIdentity 对齐角色，显示真实证物、目标观点、庭前想法与全部我方观点，保留观点管理。
4. CourtView 只替换结案界面；保留 closeCase / verdict 请求，选填 final、冻结归档与重试规则；主操作归档、次操作返回、暗朱红认输。
5. UISkeleton 游戏菜单接正式封皮，复用纵向 ArchiveAction；useSession 增加显式保存结果，写入成功才返回大门，失败留在菜单；新案替换风险在新案入口正确呈现。
6. tests/browser/court-overlay-v11-check.mjs 覆盖空/单轮/长记录、观点与证物、空/长最后想法、归档/认输/取消/错误重试、保存失败/成功/恢复、键盘与多分辨率。截图中的测试夹具明确注明，绝不写入正式游戏数据。
7. 运行 pnpm test、tsc、pnpm build、现有正式会话整合回归和新增浏览器验收，检查截图并记录实际结果，生成 docs/court-overlay-v11-report.md、资源清单及前后截图。

视觉约束：沿用 Archive Serif SC、深灰蓝 #293842、暗朱红 #713b38、旧黄铜 #b99a60、文书深褐墨色；桌面笔录横向羊皮纸、结案 3:2 文书、菜单约 4:5 封皮。背景仅提供装帧，所有内容与状态由 React 渲染。禁止修改最终判决书背景、庭审舞台与特殊演出。

重点复核：退出动画中重复操作、Esc 与焦点回到入口、浏览器存储失败、归档失败后重试不重复冻结、证物快照未因资源更新丢失、窄屏标题与按钮不被长正文挤出。
