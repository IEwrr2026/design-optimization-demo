# 设计制造协同优化平台 · 前端源码

[在线体验](https://iewrr2026.github.io/design-optimization-demo/) · [操作手册](https://iewrr2026.github.io/design-optimization-demo/#/guide) · [平台介绍](../README.md)

前端基于若依的 Vue 3 界面，使用 JavaScript、Element Plus、Pinia 和 Vue Router。ECharts 用于展示优化过程，Three.js 用于浏览三维模型。Vite 负责开发预览和生产构建。

## 本地运行

仅在线访问时使用浏览器即可。阅读和修改源码时，请下载或克隆完整仓库，保留 `frontend/`、`data/`、`research/` 和根目录的 `favicon.ico`。推荐使用 Node.js 24 和 npm，最低 Node.js 版本为 22.12。

在仓库根目录运行以下命令。

```sh
cd frontend
npm ci --ignore-scripts
npm run dev
```

在浏览器中打开终端输出的本机地址。使用 `admin` 和 `demo123` 登录可体验完整流程。各专业账号见[角色与账号](../README.md#角色与账号)。

## 从业务流程阅读代码

| 环节 | 页面源码 | 重点 |
| --- | --- | --- |
| 进入平台 | [综合首页](./src/views/index.vue) · [任务看板](./src/views/designtask/dashboard/index.vue) | 从质量问题或任务进入当前节点 |
| 协同机制生成 | [任务发起](./src/views/designtask/mechanism/index.vue) | 选择流程模板、管段和专业处理人 |
| 目标约束选择 | [专业定义](./src/views/designtask/objective/index.vue) | 选择目标、硬软约束与限值，按专业提交 |
| 模型解耦求解 | [求解工作区](./src/views/designtask/solve/index.vue) | 冲突校验、划分子任务、变量配置与候选方案对比 |
| 验证与审批 | [仿真验证确认](./src/views/designtask/simulation/index.vue) · [三维预览](./src/views/designtask/simulation/CadStlViewer.vue) | 查看模型与仿真指标，记录验证结论和审批意见 |
| 归档 | [归档文档](./src/views/designtask/archive/index.vue) | 查阅任务历史和审批结果 |

例如，追踪一次「任务解耦」操作时，可从求解工作区的 `decompose` 函数开始，查看[请求定义](./src/api/designtask/optimization.js)，再跟随[本地请求处理](./src/transport.js)进入[任务流程](./src/engine.js)和[数据模型](./src/model.js)。模型中定义了角色、流程节点和子任务划分。

- [应用入口](./src/main.js)负责加载通用组件。[页面路由](./src/router.js)与[角色菜单](./src/permission-store.js)决定各角色能进入的页面。
- [平台说明组件](./src/guide/PlatformGuide.vue)从[步骤数据](./src/guide/sections.json)读取操作文字、图像标识和高亮区域。
- [业务数据](../data/research.json)提供目标、约束、设计变量和预计算记录。[工程文件](../research/)用于展示模型和云图。数据含义及适用范围见[数据说明](../data/README.md)。

## 测试与构建

在 `frontend/` 目录中执行以下命令。

```sh
npm test
npm run build
npm run preview
```

[流程测试](./checks/workflow.mjs)使用内存中的独立任务记录，覆盖角色交接、冲突退回、变量边界、方案提交、审批与归档。生产构建输出到 `frontend/dist/`，不会修改仓库根目录的在线站点。构建时自动复制模型、云图和图标，预览时应通过本机 HTTP 地址打开。

## 运行范围

账号用于切换角色。页面中的任务、附件和审批记录仅保存在当前浏览器中，清除站点数据会重置任务。在线地址、本机开发地址和预览地址各自保存数据。

本目录公开浏览器端的实现。Java 后端、数据库、Python 优化服务及工程软件运行环境不在仓库内。求解与仿真展示固定样例或历史结果，修改参数不会触发新的工程计算。
