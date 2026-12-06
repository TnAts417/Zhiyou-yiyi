# 自选议题受理档案册与新案确认 V3.0

## 实施与素材

本轮在 `court-prototype-integration` 实施，保留已有及队友并行修改，未提交/推送。使用 Archive Serif SC、ArchiveAction、ArchiveTool、CourtOverlay 和现有纸质输入反馈；没有合并认知判决书业务或修改其翻页系统。

素材核查发现：实际 `D:/College/Zhihu/素材v2.0/09认知判决书.png` 是 **1672×941 RGB 单页纸面**，与指令描述的绿色双页册不同。经用户明确确认，改用本轮附带的 **判决书.png（1536×1024 RGBA、3:2）**，直接复用项目已有 `/assets/ui/case-document.webp`。没有重新生图或改色。新案确认直接使用结案文书既有衍生资源 `/assets/court-overlay/closing-document.webp`。

受理所整册按原始比例完整显示，左页范围约 x10%–46%、右页 x55%–90%、y12%–87%，页面和底图共享坐标。左页稳定呈现议题申请、个人情况和补充题意；右页采用固定标题、唯一正文阅读区、固定确认区。右页 450ms 淡入仅响应真实状态变化，支持减少动态偏好。输入框保留复制/粘贴/选择及内部长文编辑，关闭 resize。1280×720 下按尺寸调整字号与输入高度。

新案确认采用居中“开启新案”标题、纸面文字、暗朱红覆盖提示与两枚同体系按钮。提示准确说明：**最终受理确认后才替换存档**，进入受理所不会立即清除旧案。

## 代码核查结论

- `/api/intake` 先检查模型配置，再执行知乎检索和 AI 分析。原 Prompt、字段校验、来源编号映射和案件生成机制未改动。
- 真实 `IntakeResult` 包含 ready 与需要澄清/材料不足/不适合状态。界面按真实字段呈现案件背景、争点、个人情况摘要、待确认推断、双方观点和 conditions、调查方向、全部检索卡片/摘录/适用范围/读取范围及原文来源，保留观点与 cardIds 的关联。未虚构后端没有的摘要或进度。
- 原 `field()` 会立即清空分析结果。现改为保留结果及其提交快照；输入签名不一致时标记“议题内容已修改，请重新分析”，禁用确认；恢复原输入后重新有效。
- 原 AbortController 与同步 pending 引用继续用于取消/重复提交保护；编辑、返回、卸载都会取消当前请求。过期返回不会写回；失败保留输入与旧结果。后端已返回检索材料而分析失败时，也保留并展示最近一次实际材料。
- `newCase('intake')` 只切换受理状态，保留 game、draft、证物与进度；最终 `confirmIntake` 才执行原有新案初始化。`use-session.ts`、API、存档结构、LLM 与知乎凭据均未改动。

## 实际运行截图

[打开修改前后与三种桌面尺寸的真实截图](release-images/intake-v3/index.html)。包括旧受理页、默认等待、填写、实际请求进行中、实际配置失败、重试及新案确认。原始 PNG 在 `outputs/intake-v3`。修改前截图通过本轮保存的旧组件实际运行采集，采集后在 finally 中恢复最终源文件。

**没有用假成功结果填充图集。** 当前服务返回“请在服务端检查 LLM_API_KEY、LLM_MODEL 和 LLM_BASE_URL”，所以图集中没有声称真实完成的分析、真实知乎材料或新议题开庭画面。

## 验证结果与未完成项

- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/intake-v3-check.mjs`：1440×900、1920×1080、1280×720 三组实际运行检查通过，页面错误 0；验证真实等待/配置失败/重试、取消新案、进入与返回受理所、输入保留及旧案/草稿保护。等待截图只暂缓网络放行，没有虚构后端阶段或返回内容。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/browser/intake-v3-protocol-check.mjs`：隔离响应夹具验证取消与迟到响应、重复提交、旧分析失效和输入恢复启用，通过。此项仅证明前端协议处理；没有输出夹具成功截图，**不能当作真实检索与模型验收**。
- `pnpm test`：105/105 通过，日志 `outputs/intake-v3/tests.log`。
- `pnpm build`：通过，含 TypeScript 和路由输出；日志 `outputs/intake-v3/build.log`。
- `git diff --check`：无空白错误。

尚未验证：真实分析完成后的案件质量、真实双方观点与材料来源、超长真实分析阅读、真实成功结果修改后失效，以及真实自选议题确认后的开庭画面。它们需要先在运行服务中配置有效模型及检索服务后继续执行。前端保留了这些字段和操作，但不以代码存在代替实际验收。其他浏览器、真实手机和窄屏横向阅读体验未标记通过。

## 主要文件

- `features/ui-skeleton/TopicIntakeView.tsx`：双页展示、结果快照/失效/恢复、取消和完整材料保留。
- `features/ui-skeleton/intake-book.module.css`：素材、安全区、输入、滚动与状态动效。
- `features/ui-skeleton/NewCaseConfirm.tsx`：结案纸面风格的新案确认。
- `features/ui-skeleton/UISkeleton.tsx`：替换新案确认的展示组件，原回调保留。
- `tests/browser/intake-v3-check.mjs`、`intake-v3-protocol-check.mjs`：实际失败链路与隔离协议验证。

本轮未修改最终判决书、案件详情、庭审引擎、检索接口、AI Prompt 或全局字体文件。原有存档提示与错误机制继续保留。
