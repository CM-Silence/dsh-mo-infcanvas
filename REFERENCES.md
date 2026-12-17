# 设计参考与许可说明

`dsh-mo-infcanvas` 自 0.2.1 起采用 [Apache License 2.0](LICENSE)，作者署名见 [NOTICE](NOTICE)。旧版本沿用其发行包中的许可。以下记录说明设计时查阅了哪些项目，以及在当前实现中采用的交互概念。许可条款以各项目的许可证文件为准。

| 参考 | 查阅时的许可标注 | 用于思考的交互 |
| --- | --- | --- |
| [React Flow / xyflow](https://github.com/xyflow/xyflow) 和 [视口操作](https://reactflow.dev/learn/concepts/the-viewport) | MIT | 世界坐标与视口坐标换算、光标处缩放、拖动画布 |
| [Rete.js](https://github.com/retejs/rete) | MIT | 数据从输出端口传到下游输入、按依赖求值 |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | MIT | 无限平面、多选、撤销与恢复视野 |
| [Open Canvas](https://github.com/neoKode1/open-canvas) | 应用 README 标注 MIT | 以节点组织 ComfyUI 工作流和媒体输入 |
| [open-canvas-tv](https://github.com/sjolt-ai/open-canvas-tv) | MIT | 媒体结果在画布上的预览与复用 |
| [ComfyUI 前端](https://github.com/Comfy-Org/ComfyUI_frontend) 和 [官方快捷键说明](https://docs.comfy.org/interface/shortcuts) | 前端 GPL-3.0 | 只参考公开的键鼠操作习惯 |

## 工作流、分组与菜单设计参考

本次调研对照了这些产品官方公开的操作说明。工作台的节点、素材处理、注释框、示例内容和界面代码均在本项目中独立实现。

| 公开资料 | 产品提供的功能 | 在画布里的用法 |
| --- | --- | --- |
| [Miro Flows](https://help.miro.com/hc/en-us/articles/29681832191378-Flows-overview) | 将便签、表格和文档作为流程的起点 | 从表格或文稿开始，文本结果可直接下载 |
| [Figma Weave 迭代器](https://help.weavy.ai/en/articles/12343281-iterators) | 按列表或 CSV 组织多份输入 | 先检查一行，再按行复制后续步骤，展开时不运行模型 |
| [Weave 图片对比](https://help.weavy.ai/en/articles/14046860-compare-node)、[编辑工具](https://help.weavy.ai/en/articles/12268186-editing-tools) | 对比多个结果，使用配色和媒体编辑工具 | 滑动比较两张原图、传递所选版本、提取色号 |
| [Magnific Spaces](https://www.freepik.com/ai/docs/introduction-to-spaces) | 从可修改的现成模板开始 | 九个可编辑、可删除的起步模板，支持将选区存入同一模板库 |
| [n8n Switch](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.switch/) | 按条件选择处理分支 | 支持手动 A/B 选择及按条件切换变量，运行时跳过未选中的分支 |
| [ComfyUI 子图](https://docs.comfy.org/zh/interface/features/subgraph) | 组织、复用多步流程 | 选区折叠后推导接口，独立标签页编辑，支持重复调用和局部变量 |
| [Unreal Engine 放置节点](https://dev.epicgames.com/documentation/unreal-engine/placing-nodes-in-unreal-engine?lang=en-US) | 从右键菜单搜索，根据当前上下文筛选节点 | 按用途浏览或搜索，拖线时依据端口类型与模型能力过滤，变量快捷入口固定在顶部。窄窗口逐级返回 |
| [Unreal Engine 注释框](https://dev.epicgames.com/documentation/unreal-engine/comments-in-unreal-engine) | 选中后按 C 建框，拖动整组，缩放远看标题 | 节点按范围归组，可移动子框、调整尺寸、按组运行 |

节点、SVG 连线与图标、手势处理、图求值、示例画面均为本项目编写。上述画布项目的源码、样式、图标、工作流及示例资源均未复制、打包或作为依赖引入。用户提及的蓝图仅作为操作习惯的参考。

## 运行环境和开发工具

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 提供会话、界面与插件运行环境。画布使用宿主提供的 [React 和 React DOM](https://react.dev/)，并通过 [dsh-mo-anything](https://github.com/CM-Silence/dsh-mo-anything) 读取模型能力、预设和发起生成。
- 项目开发时使用 [esbuild](https://github.com/evanw/esbuild) 打包客户端，使用 [Playwright](https://github.com/microsoft/playwright) 驱动本机浏览器检查交互。开发用的 React、React DOM、esbuild 和 playwright-core 都只用于构建与本机测试。

发布包不带这些依赖、浏览器、模型权重或第三方媒体素材。Anything 插件单独提供，其许可与第三方说明随对应安装包分发。模型服务、模型权重、用户导入的工作流与素材各自适用原有条款。
