# 思辨法庭的玩家界面

正式入口 `/` 使用 UI V1 的大门、卷宗、大厅、庭审、调查、证物管理室及判决书。场景布局和角色素材沿用 UI 分支，庭审发言、查证和结案直接调用原型接口。

- `UISkeleton.tsx` 负责场景、菜单和开门演出。`use-session.ts` 保存正式案件与未提交的草稿，读写原型存档 `zhiyou-court-v2`。
- `live-case.ts` 将 UI 的展示案接到引擎。`live-court.ts` 和 `live-evidence.ts` 把庭审及搜索记录整理为视图所需的数据。判决书从交锋发生时的证物和论点读取引用。
- `assets.ts` 注册 UI 素材。`fixtures.ts` 保存场景名称、调查地点和检索引导。

`tests/ui-v1-reference` 保留旧演示流程供对照测试，正式入口使用原型引擎。
