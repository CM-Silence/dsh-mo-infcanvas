# 设计参考与许可说明

`dsh-mo-infcanvas` 自 0.2.1 起采用 [Apache License 2.0](LICENSE)，作者署名见 [NOTICE](NOTICE)。旧版本沿用其发行包中的许可。以下记录说明设计时查阅了哪些项目，以及在当前实现中采用的交互概念。许可证以各项目自己的文件为准。

| 参考 | 查阅时的许可标注 | 用于思考的交互 |
| --- | --- | --- |
| [React Flow / xyflow](https://github.com/xyflow/xyflow) 和 [视口操作](https://reactflow.dev/learn/concepts/the-viewport) | MIT | 世界坐标与视口坐标换算、光标处缩放、拖动画布 |
| [Rete.js](https://github.com/retejs/rete) | MIT | 数据从输出端口传到下游输入、按依赖求值 |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | MIT | 无限平面、多选、撤销与恢复视野 |
| [Open Canvas](https://github.com/neoKode1/open-canvas) | 应用 README 标注 MIT | 以节点组织 ComfyUI 工作流和媒体输入 |
| [open-canvas-tv](https://github.com/sjolt-ai/open-canvas-tv) | MIT | 媒体结果在画布上的预览与复用 |
| [ComfyUI 前端](https://github.com/Comfy-Org/ComfyUI_frontend) 和 [官方快捷键说明](https://docs.comfy.org/interface/shortcuts) | 前端 GPL-3.0 | 只参考公开的键鼠操作习惯 |

节点、SVG 连线与图标、手势处理、图求值、示例画面均为本项目编写。上述画布项目的源码、样式、图标、工作流及示例资源均未复制、打包或作为依赖引入。用户提及的蓝图仅作为操作习惯的参考。

浏览器使用 DSH 提供的 React 和 React DOM。开发依赖中的 React、React DOM、esbuild 和 playwright-core 仅用于构建与本机测试。发布包不带这些依赖、浏览器、模型权重或第三方媒体素材。Anything 插件单独提供，其许可与第三方说明随对应安装包分发。模型服务、模型权重、用户导入的工作流与素材各自适用原有条款。
