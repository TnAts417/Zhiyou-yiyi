# 《知有异议》V3.1 庭审沉浸式界面精修报告

日期：2026-12-06（Asia/Shanghai）。分支：`feat/member4-court-polish`。

工作区：`C:/Users/徐晓楠/.codex/worktrees/member4-court-polish/Zhiyou-yiyi`。
生产预览：<http://localhost:3118/ui>；开发预览：<http://localhost:3017/ui>。

## 结果与实施范围

本轮是在 V3 基础上的增量精修。正式庭审从顶部导航下方一直延伸到页面底部，底图、人物、桌体共享一个世界层等比缩放与裁切；底部对白及行动叠加在透明到近黑的渐变上。桌面大面积左右纯色留白及独立灰蓝操作面板已移除，未使用模糊背景副本。

动态推拉通过统一配置暂停，保留原镜头接口、模式和代码。发言、追问、异议、举证、法官语义切换均不改变场景位置或缩放；窗口变化时的必要响应式适配保留。角色亮度、表情、现有字效、认知逆转与深化反馈仍保留。

顶部使用左右等宽的三列网格，轮次按整条导航栏几何中心定位；六个验收尺寸测得中心偏差均为0 CSS px。窄屏导航换为第二行，案件标题截断但仍可展开。地面常驻席位标签已移除，身份／立场保留在场景可访问名称及案件详情中；笔录计数迁入详情。发言类型合并到姓名旁，回看对白在有记录时继续可用。

## 改动文件

| 文件 | 本轮实际改动 |
| --- | --- |
| `features/ui-skeleton/CourtStage.tsx` | 统一镜头开关、移除地面标签、可访问身份映射、桌后局部遮挡 |
| `features/ui-skeleton/court-stage.module.css` | 共同世界层 cover、竖屏适配、固定机位、字效仅透明度演出 |
| `features/ui-skeleton/court-presentation.ts` | 动态镜头默认关闭、人物锚点微调及桌后遮挡计算 |
| `features/ui-skeleton/CourtView.tsx` | 沉浸对白、底部渐变叠层、精简计数／辅助信息、保留回看入口 |
| `features/ui-skeleton/court-layout.module.css` | 全屏布局、几何居中导航、轻量按钮、六尺寸与弹窗适配 |
| `features/ui-skeleton/UISkeleton.tsx` | 顶部左侧分组、轮次中央槽、案件详情承接立场和计数 |
| `features/ui-skeleton/components.tsx` | 新增可选 `immersive` 对白呈现参数，默认行为保持不变 |
| `tests/browser/court-v3-check.mjs` | 保留原业务断言，更新席位信息位置；截图耗时超过字效生命周期时兼容自然结束 |
| `tests/browser/court-v31-check.mjs` | 六尺寸共同坐标、固定镜头、居中、遮挡、可见交互及完整长文专项验收 |

`state.ts`、`storage.ts`、`fixtures.ts`、根路由旧 API Demo、业务类型和 API 契约没有修改。没有修改其他成员的判决书分支，没有新增项目依赖。Git 工作区仍包含上一轮 V3 的未提交改动，本报告仅列 V3.1 增量。

## 场景适配与遮挡参数

- 继续使用 V3 的1672×941坐标与同批素材；`court-assets.json` 和原始／派生图片未改动。21项原始来源的 SHA256 与映射记录一致。
- 桌面世界宽度取 `max(可用宽度, 可用高度 × 1672/941)`，整体居中裁切。背景、人物、全部桌体共用该变换，未独立对背景使用 cover。
- 390竖屏优先完整三席：世界层按宽度等比适配，纵向8%位置放置，空余地面向底部渐暗。未强行横向裁掉双方，也没有模糊副本。
- 底部渐变从透明逐渐过渡至约95%近黑；伪元素及外围容器不拦截鼠标，实际控件独立接收事件。文本区透明，长文在自身区域滚动。
- `courtPresentation.dynamicCamera = false`；原模式通过 `data-dynamic-camera=true` 统一受控。所有正式提交和语义切换下，实际 camera transform 均为 `none`，world 矩形保持不变。

| 人物 | 头部锚点 X / Y | 可见全身标定高度 | 遮挡 |
| --- | --- | --- | --- |
| 律师 | 242 / 278 | 440 | 桌沿以下 y500 后限制左边界x76；统一在y600截去下半身 |
| 检察官 | 1370 / 278 | 440 | 桌沿以下 y500 后限制右边界x1605；统一在y600截去下半身 |
| 法官 | 836 / 228 | 260 | 法官桌前景＋原有容器下部25%安全裁切 |

双方容器内收以保住1440×1000下“自信／反击”等帧的头部、举手边界。法官较V3略缩小、下移，减轻对天平的遮挡，仍保留视觉坐姿。生产截图复查发现检察官脚尖从桌体斜角外露后，已收紧 y600 以下遮挡并加入六尺寸断言；未改人物原始外观。

16帧均通过真实共享运行组件检查。另用实际图片 Alpha 验证1440×1000下头部／抬手可见边界，未因表情改变角色容器或机位。

## 实际执行的验证

| 检查 | 结果 |
| --- | --- |
| `npm run test:ui` | 43/43通过 |
| `node --experimental-strip-types --test tests/court-presentation.test.mjs` | 3/3通过 |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过，Next16.5.0 webpack生产构建 |
| `git diff --check` | 通过 |
| V3.1开发Chrome专项 | 7组通过：六尺寸＋16帧；页面异常0 |
| V3.1生产Chrome专项 | 6组通过；页面异常0 |
| 沿用V3开发业务Chrome回归 | 13组通过；页面异常0 |
| 沿用V3生产业务Chrome回归 | 12组通过；页面异常0；开发校准台404 |
| 原始资源哈希及受保护业务文件 | 21项来源哈希未变；reducer／存档／旧Demo差异为空 |
| 独立lint | 项目未配置，未执行 |

六尺寸为1920×1080、1864×922、1440×1000、1280×800、390×844、844×390。每种尺寸都实际检查常规庭审、异议、正式举证、长文本、发言编辑器、结案确认及窗口缩放；验证按钮完整位于视口、无水平溢出、共同世界坐标、轮次居中、渐变不拦截点击、下半身遮挡及固定机位。

原业务回归继续覆盖首次开庭、双方立场、三行动、选证与正式提交分离、调查收录、草稿暂停恢复、笔录、取消／重复提交、逆转确认、独立深化、刷新不重演、原有自主题存档、结案和判决。未删除有效业务断言。

```powershell
npm run test:ui
node --experimental-strip-types --test tests/court-presentation.test.mjs
npx tsc --noEmit
npm run build
git diff --check
node tests/browser/court-v31-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3017
node tests/browser/court-v31-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3118 --production
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3017
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3118 --production
```

浏览器采用隔离测试存档，不改用户浏览器存档，不发起远端请求。工具安装位置沿用V3临时目录。结果与几何测量保存在 `outputs/court-v31/{development,production}/browser-report.json`，业务回归结果位于 `outputs/court-v31/regression/`。

## 截图交付

- [V3与V3.1同尺寸对照](../outputs/court-v31/before-after-1864.jpg)
- [全部16帧运行校准拼图](../outputs/court-v31/portraits-16-review.jpg)
- 用户原始截图及真实修改前基线：`outputs/court-v31/before/`。

| 视口 | 常规庭审 | 异议 | 举证 | 长文 | 编辑器 | 结案确认 |
| --- | --- | --- | --- | --- | --- | --- |
| 1920×1080 | [截图](../outputs/court-v31/production/court-1920x1080.png) | [截图](../outputs/court-v31/production/objection-1920x1080.png) | [截图](../outputs/court-v31/production/evidence-1920x1080.png) | [截图](../outputs/court-v31/production/long-text-1920x1080.png) | [截图](../outputs/court-v31/production/editor-1920x1080.png) | [截图](../outputs/court-v31/production/closing-1920x1080.png) |
| 1864×922 | [截图](../outputs/court-v31/production/court-1864x922.png) | [截图](../outputs/court-v31/production/objection-1864x922.png) | [截图](../outputs/court-v31/production/evidence-1864x922.png) | [截图](../outputs/court-v31/production/long-text-1864x922.png) | [截图](../outputs/court-v31/production/editor-1864x922.png) | [截图](../outputs/court-v31/production/closing-1864x922.png) |
| 1440×1000 | [截图](../outputs/court-v31/production/court-1440x1000.png) | [截图](../outputs/court-v31/production/objection-1440x1000.png) | [截图](../outputs/court-v31/production/evidence-1440x1000.png) | [截图](../outputs/court-v31/production/long-text-1440x1000.png) | [截图](../outputs/court-v31/production/editor-1440x1000.png) | [截图](../outputs/court-v31/production/closing-1440x1000.png) |
| 1280×800 | [截图](../outputs/court-v31/production/court-1280x800.png) | [截图](../outputs/court-v31/production/objection-1280x800.png) | [截图](../outputs/court-v31/production/evidence-1280x800.png) | [截图](../outputs/court-v31/production/long-text-1280x800.png) | [截图](../outputs/court-v31/production/editor-1280x800.png) | [截图](../outputs/court-v31/production/closing-1280x800.png) |
| 390×844 | [截图](../outputs/court-v31/production/court-390x844.png) | [截图](../outputs/court-v31/production/objection-390x844.png) | [截图](../outputs/court-v31/production/evidence-390x844.png) | [截图](../outputs/court-v31/production/long-text-390x844.png) | [截图](../outputs/court-v31/production/editor-390x844.png) | [截图](../outputs/court-v31/production/closing-390x844.png) |
| 844×390 | [截图](../outputs/court-v31/production/court-844x390.png) | [截图](../outputs/court-v31/production/objection-844x390.png) | [截图](../outputs/court-v31/production/evidence-844x390.png) | [截图](../outputs/court-v31/production/long-text-844x390.png) | [截图](../outputs/court-v31/production/editor-844x390.png) | [截图](../outputs/court-v31/production/closing-844x390.png) |

## 剩余问题与建议

本轮指定尺寸与已有流程没有发现阻塞问题。竖屏优先完整三席，人物相对较小，下方以渐暗衔接文本；极矮横屏的证物卡采用紧凑滚动，需要滚动查看完整范围说明。桌面高屏会裁掉两侧部分无关建筑及桌体外缘，头部、表情、抬手与关键桌沿已检查保留。

沿用V3的独立法官桌与母版之间仍有书灯／面板细节差异，本轮未改美术。远端AI、知乎接口、音效和自主议题新建按本轮要求保持范围外；不虚构相关结果。

后续若进一步优化手机体验，可单独定义竖屏角色介绍／阅读构图；本轮固定共同场景与现有业务已经保留，不引入额外镜头事件。

修改保留在当前工作区，未提交、推送或部署；3118端口保留最新生产预览。
