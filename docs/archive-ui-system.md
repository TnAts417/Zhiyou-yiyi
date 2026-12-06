# 档案式 UI 设计体系 V3.2

范围：Soft Noir × Archival Editorial。当前集成版在根路由的庭审与案件大厅使用；调查、证物管理及其他页面保持各自原有实现。原 `/ui` 路由说明属于 V3.2 历史基线。

## 组件入口

`features/ui-skeleton/archive-ui/index.ts` 导出 `ArchiveIcon`、`ArchiveAction`、`ArchiveTool`、`ArchiveDialogue`、`ArchivePlaque`、`archiveStyles`。

消费端应在限定作用域内应用 `archiveStyles.theme`。所有组件只接收普通呈现值和原有事件回调，不负责推进轮次、选择证物、保存或判定。

| 组件 | 接口与语义 |
| --- | --- |
| `ArchiveIcon` | `name` 加标准SVG属性，24单位原创路径；默认装饰性、不可聚焦，按钮文字提供可访问名称 |
| `ArchiveAction` | `label / hint / icon / count? / tone?` 加原生button属性；`blue / red / charcoal`；数字来自业务，未添加编号或快捷键 |
| `ArchiveTool` | `icon / children` 加原生button属性；回看、待深化、附证等独立工具，不使用网页式下划线链接 |
| `ArchiveDialogue` | `speaker / affiliation / tag / text / complete / onRead / status / draftNote? / tools?`；复用原有Dialogue打字机、完整文本与键盘机制 |
| `ArchivePlaque` | `title / status / icon / children?`；Hall V3 轻量切角入口铭牌，自身为 span，外层原生按钮持有导航与焦点，避免热区和牌面重复键盘停靠 |

Hall V3.1 更新：ArchivePlaque 使用 2.5px 外框与 .8px 内框；尺寸由大厅建筑安全距决定，1920 下为 380×116px。图标与衬线字体仍使用原共享资源。法庭的 ArchiveAction、ArchiveDialogue 与庭审布局未修改。

本案手记使用独立 `CaseNotebook.tsx` / `notebook.module.css`：复用主题字体，局部定义纸页墨色 `--paper-ink:#3b3329`、`--paper-muted:#6c5b47`、`--paper-annotation:#853e35`。当前纸张来自用户 `手记新.png`，来源见 `public/assets/hall-v31/case-notebook-v2.source.json`；初版 `手记.png` 与 `source.json` 保留。手记仅消费会话投影，不改变存档或引擎。桌面保持纸张原比例，手机使用九宫格纸边及正文独立滚动。

`ArchiveAction` 的禁用与选中读取原生 `disabled / aria-pressed`；只有原业务存在该状态时传入。证物仍是辅助入口，不伪装成第四种发言行动。工具是否出现由现有状态决定。

## 色彩、字体与间距变量

| 变量 | 默认值／用途 |
| --- | --- |
| `--archive-ink` | `#15191D` 墨黑 |
| `--archive-charcoal` | `#202428` 深炭灰 |
| `--archive-blue` | `#293842` 档案灰蓝 |
| `--archive-red` | `#713B38` 暗朱红，表示异议行为 |
| `--archive-gold` | `#B99A60` 哑光旧金边线 |
| `--archive-paper` | `#E5D7BC` 档案米白 |
| `--archive-green` | `#626B58` 认知灰绿 |
| `--archive-display` | 本地 Archive Serif SC／Noto Serif SC，标题与姓名700–850 |
| `--archive-body` | 同一本地字体，正文420、说明450–550 |
| `--archive-aux` | 本机 Microsoft YaHei／PingFang SC，无衬线辅助文字 |
| `--archive-focus` | `#F3D49B` 键盘焦点 |
| `--archive-safe-bottom` | 桌面 `clamp(24px,3.34dvh,40px)`；1920×1080实测36.1px；竖屏18px，短横屏12px |

对话板与行动区共用 `controlStack` 的最大1640px宽度及同一基线。桌面间距19px，窄屏13px，短横屏8px。安全边距同时考虑 `safe-area-inset-bottom`。

## 轮廓与材质

- 对话板：半透明墨黑、双层细旧金SVG描边、少量不对称切角。纸质姓名牌与板顶重叠，发言类型用小型朱红档案签，真实身份／立场独立显示。
- 行动铭牌：轻微不对称切角、暖纸底层、低饱和底板、独立语义图标、展示标题和说明。形状不旋转文字，不采用随机编号。
- 材质仅为确定性的细印刷线与微弱明暗，不加无关散落文件、贴纸或外部游戏素材。
- 图标10种：发言记录、查证放大镜、异议批注、文件夹、笔录、返回、法槌、菜单、深化问题、纸夹。路径均为本轮自定义SVG，没有下载第三方图标或复制参考图组件。

## 交互状态

默认状态显示档案底板；悬停只移动局部纸层并提亮边线；按下只改变局部亮度，按钮矩形不移动；实际选中状态提亮轮廓；禁用降亮并使用原生禁用语义；键盘聚焦显示完整外轮廓，不被切角裁掉。

已覆盖旧全局样式的1px按压平移，避免新铭牌跳动。减少动态效果时停止纸层过渡。保留按钮文字和图形含义，不依赖颜色区分操作。

## 字体来源、许可和覆盖

- 来源：[Google Fonts / Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)。许可：[SIL OFL 1.1](https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/OFL.txt)。本地许可证位于 `public/assets/fonts/archive-serif/OFL.txt`。
- 完整可变字体转换成WOFF2，没有裁剪或重绘字形；字重轴200–900。`cmap`覆盖30,928个码点，其中基础CJK区20,992个。
- 本地文件 `archive-serif-sc-variable.woff2` 为11,032,352字节。运行时不请求Google字体服务。源文件URL、原始SHA256、WOFF2 SHA256和转换信息见同目录 `source.json`。
- Chrome CDP已核验：展示标题使用自托管 `NotoSerifSC-Black`，正文使用自托管 `NotoSerifSC`。变量字体默认familyName可能显示ExtraLight，但实际PostScript字重与CSS请求相符。
- `font-display:swap` 保持首屏文字可见。全字库首次传输约11MB；后续发布可做有Unicode范围记录的分片优化，本轮保留完整覆盖。超出字体码点的字符有本机宋体／衬线回退，不宣称覆盖所有Unicode。

转换工具：`tools/prepare-court-font.py --source <含NotoSerifSC-variable.ttf与OFL.txt的目录> --out public/assets/fonts/archive-serif`。依赖现有Python fontTools／Brotli，不添加项目UI依赖。

## 与场景的关系

沿用共同世界层cover、原人物锚点和桌体遮挡。在有垂直裁切余量时整体上移最多24px，没有余量时不移动；所有场景元素同步，手机竖屏继续保留完整三席。固定机位开关仍为false，不因发言或举证改变构图。

证物卡通过ResizeObserver读取操作区实际高度，约束自身最大高度，防止工具区换行或字体加载后遮住正文；不写入业务状态或存档。
