# 《知有异议》V3.2 庭审 UI 美术设计重构报告

日期：2026-12-06（Asia/Shanghai）。分支：`feat/member4-court-polish`。

工作区：`C:/Users/徐晓楠/.codex/worktrees/member4-court-polish/Zhiyou-yiyi`。
生产预览：<http://localhost:3118/ui>。开发预览：<http://localhost:3017/ui>。

## 实施结果

在V3.1的完整场景、人物锚点、三桌遮挡和固定机位上，新增一套原创档案式UI：半透明切角对话板、重叠纸质姓名牌、真实身份／立场、独立发言签、板内工具区，以及四种行动铭牌。对话与行动共宽，普通操作灰蓝、异议暗朱红、证物炭灰与旧金；图标、字体、数量标记和交互状态统一。

顶部保留原功能和几何中心轮次，新增纸质轮次签、原创导航图标与细旧金分隔。底部保留整体渐变并抬高安全区：1920×1080下实测36.1px，桌面其余验收尺寸26.7–33.4px。没有虚构快捷键、行动编号或业务结果。

参考p1的对话／行动组合、标签叠层和视觉动线；p2–p4只提取档案与图文排版方法。未将任何参考图片作为背景或实际UI资源，未复制其角色、布局或图标。没有生图，没有修改法庭和人物原始美术。

## 本轮代码与资源增量

| 文件 | 实际变更 |
| --- | --- |
| `features/ui-skeleton/archive-ui/ArchiveIcon.tsx` | 10种原创语义SVG图标 |
| `features/ui-skeleton/archive-ui/ArchiveAction.tsx` | 行动铭牌、数量标记、档案工具按钮 |
| `features/ui-skeleton/archive-ui/ArchiveDialogue.tsx` | 姓名牌、立场、发言签、对话板与内部工具区，复用原打字机 |
| `features/ui-skeleton/archive-ui/archive-ui.module.css` | 设计变量、本地字体、轮廓／材质、完整交互状态和响应式 |
| `features/ui-skeleton/archive-ui/index.ts` | 可复用组件与主题入口 |
| `features/ui-skeleton/CourtView.tsx` | 接入组件；保留原状态与事件回调；按实际UI高度避让证物卡 |
| `features/ui-skeleton/UISkeleton.tsx` | 只在庭审应用主题、导航原创图标与轮次签 |
| `features/ui-skeleton/court-layout.module.css` | 共同宽度、安全距、顶部排版、证物避让和多尺寸细化 |
| `features/ui-skeleton/court-stage.module.css` | 仅利用共同世界层已有裁切余量整体上移，最多24px |
| `public/assets/fonts/archive-serif/` | 本地WOFF2、OFL许可证、源URL与SHA256记录 |
| `tools/prepare-court-font.py` | 可复现的完整字体WOFF2转换与覆盖验证 |
| `tests/browser/court-v32-check.mjs` | 六尺寸、字体真实渲染、安全距、状态、机位与弹窗验收 |
| `tests/browser/court-v3-check.mjs` | 原业务断言保留，输出路径改为本轮目录 |

设计变量、组件API、SVG说明、字体许可及后续复用方式见 [archive-ui-system.md](archive-ui-system.md)。本轮仅庭审接入，其他页面保持现状；没有新增UI框架或项目依赖。

## 业务与既有成果保护

- 原无桌背景、三张桌体、全部16帧、证物与特殊演出资源保留；21项原始来源的SHA256与V3资源映射一致。
- `state.ts`、`storage.ts`、`fixtures.ts`、人物锚点／遮挡函数、根路由旧API Demo和业务类型未修改。
- 回应／追问／异议与独立证物入口沿用原回调；工具只在真实记录、附证或待深化状态存在时显示。
- 回看、草稿、收录、选证、正式提交、去重、逆转确认、深化、暂停恢复、笔录、申请结案和判决流程均保留。
- 不恢复动态镜头；所有提交与语义变化下camera矩阵为none、world矩形不变。响应式适配及统一构图偏移保留。

## 字体与SVG实际使用

本地托管Noto Serif SC，依据[官方OFL 1.1许可](https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/OFL.txt)，许可证已随资源分发。完整可变字体转换为11.03MB WOFF2，覆盖30,928个cmap码点，基础CJK区20,992个；无字形裁剪或重绘，字重200–900。

通过Chrome CDP读取实际渲染字体，而非只检查CSS名称：行动标题为自定义字体 `NotoSerifSC-Black`，正文为自定义字体 `NotoSerifSC`。六种尺寸均验证通过。源URL、原始与转换后SHA256见 `public/assets/fonts/archive-serif/source.json`，无需运行时外部字体请求。

SVG线条路径、对话板双边线、铭牌切角均为前端原创代码。未新增位图UI美术，没有把角色、案件文案、证物数或状态烘焙到图片中。

## 实际测试结果

| 检查 | 结果 |
| --- | --- |
| `npm run test:ui` | 43/43通过 |
| `node --experimental-strip-types --test tests/court-presentation.test.mjs` | 3/3通过 |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过，Next16.5.0 webpack生产构建 |
| `git diff --check` | 通过 |
| V3.2开发Chrome专项 | 7组通过，含六尺寸及16帧；页面异常0 |
| V3.2生产Chrome专项 | 6组通过；页面异常0 |
| 沿用开发业务Chrome回归 | 13组通过；页面异常0 |
| 沿用生产业务Chrome回归 | 12组通过；页面异常0；开发校准台404 |
| 独立lint | 项目未配置，未执行 |

专项检查包含：对话／行动等宽、全场景覆盖、同步图层、固定机位、轮次居中、脸部／抬手与遮挡、底部安全距、真实中文字体、悬停与按下矩形不位移、键盘焦点、真实选中／禁用、释放于按钮外取消点击、完整正文／滚动、证物不盖正文、编辑器与结案弹窗、窗口缩放。

按压检查实际发现了旧全局样式继承的1px位移，已在新组件中覆盖并重新通过，未放宽有效断言。业务回归保留原全部有效断言，覆盖首次开庭、两种立场、三行动、调查、收录、附件与正式举证分离、重复提交、草稿／刷新恢复、笔录、逆转、深化、结案与判决等。

| 视口 | 实测按钮下方安全距 | 轮次居中／固定机位 |
| --- | --- | --- |
| 1920×1080 | 36.1px | 通过 |
| 1864×922 | 30.8px | 通过 |
| 1440×1000 | 33.4px | 通过 |
| 1280×800 | 26.7px | 通过 |
| 390×844 | 18px | 通过 |
| 844×390 | 12px | 通过 |

```powershell
npm run test:ui
node --experimental-strip-types --test tests/court-presentation.test.mjs
npx tsc --noEmit
npm run build
git diff --check
node tests/browser/court-v32-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3017
node tests/browser/court-v32-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3118 --production
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3017
node tests/browser/court-v3-check.mjs --playwright D:/College/Hackathon/tmp/court-tools/node_modules/playwright --url http://localhost:3118 --production
```

测试使用隔离浏览器存档，不覆盖用户存档，不调用远端API。详细结果及字体／几何测量见 `outputs/court-v32/{development,production}/browser-report.json`；业务回归报告见 `outputs/court-v32/regression/`。

## 截图交付

- [V3.1与V3.2实际前后对照](../outputs/court-v32/before-after-1920.jpg)
- [p1概念与V3.2实际运行对照](../outputs/court-v32/reference-actual.jpg)
- [完整对席回应与内部档案工具](../outputs/court-v32/production/showcase-1920x1080.png)
- [16帧实际运行检查拼图](../outputs/court-v32/portraits-16-review.jpg)

| 尺寸 | 常规 | 异议 | 举证 | 长文 | 编辑器 | 结案 |
| --- | --- | --- | --- | --- | --- | --- |
| 1920×1080 | [图](../outputs/court-v32/production/court-1920x1080.png) | [图](../outputs/court-v32/production/objection-1920x1080.png) | [图](../outputs/court-v32/production/evidence-1920x1080.png) | [图](../outputs/court-v32/production/long-text-1920x1080.png) | [图](../outputs/court-v32/production/editor-1920x1080.png) | [图](../outputs/court-v32/production/closing-1920x1080.png) |
| 1864×922 | [图](../outputs/court-v32/production/court-1864x922.png) | [图](../outputs/court-v32/production/objection-1864x922.png) | [图](../outputs/court-v32/production/evidence-1864x922.png) | [图](../outputs/court-v32/production/long-text-1864x922.png) | [图](../outputs/court-v32/production/editor-1864x922.png) | [图](../outputs/court-v32/production/closing-1864x922.png) |
| 1440×1000 | [图](../outputs/court-v32/production/court-1440x1000.png) | [图](../outputs/court-v32/production/objection-1440x1000.png) | [图](../outputs/court-v32/production/evidence-1440x1000.png) | [图](../outputs/court-v32/production/long-text-1440x1000.png) | [图](../outputs/court-v32/production/editor-1440x1000.png) | [图](../outputs/court-v32/production/closing-1440x1000.png) |
| 1280×800 | [图](../outputs/court-v32/production/court-1280x800.png) | [图](../outputs/court-v32/production/objection-1280x800.png) | [图](../outputs/court-v32/production/evidence-1280x800.png) | [图](../outputs/court-v32/production/long-text-1280x800.png) | [图](../outputs/court-v32/production/editor-1280x800.png) | [图](../outputs/court-v32/production/closing-1280x800.png) |
| 390×844 | [图](../outputs/court-v32/production/court-390x844.png) | [图](../outputs/court-v32/production/objection-390x844.png) | [图](../outputs/court-v32/production/evidence-390x844.png) | [图](../outputs/court-v32/production/long-text-390x844.png) | [图](../outputs/court-v32/production/editor-390x844.png) | [图](../outputs/court-v32/production/closing-390x844.png) |
| 844×390 | [图](../outputs/court-v32/production/court-844x390.png) | [图](../outputs/court-v32/production/objection-844x390.png) | [图](../outputs/court-v32/production/evidence-844x390.png) | [图](../outputs/court-v32/production/long-text-844x390.png) | [图](../outputs/court-v32/production/editor-844x390.png) | [图](../outputs/court-v32/production/closing-844x390.png) |

同目录另有六尺寸的 `focus-*`、`pressed-*` 截图，生产回归目录保留逆转和问题深化截图。`showcase-*` 来自现有预写片段的实际已提交状态，完整文案与工具均由业务数据渲染，未以静态图冒充交互。

## 与参考的差距及剩余取舍

当前轮廓、姓名牌、铭牌、字体层级、图标及安全区已按p1目标实际实现。与概念图相比，CSS细印刷纹理更规整，纸边磨损更克制；未添加角落散落档案等无关装饰。家具比例与光照始终服从正式资源，没有为贴近示例而重绘。

手机竖屏继续完整保留三席，因此人物较小；短横屏证物卡需滚动阅读。完整中文字库首次传输约11MB，后续对公网发布可按Unicode范围分片，但应保留授权和字符回退验证。

本轮不需要补充场景、人物或阻塞性UI美术素材。若后续确需更自然的手绘纸纤维，可单独提供一张中性、无文字、透明可平铺纹理替换CSS细纹，不应合成整张静态UI。

没有新增远端AI、知乎接口、音效或自主议题功能，没有虚构裁定。改动保留在当前工作区，未提交、推送或部署；3118保留最新生产预览。
