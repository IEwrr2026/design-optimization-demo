# 数据与模型说明

[返回平台介绍](../README.md) · [在线平台](https://iewrr2026.github.io/design-optimization-demo/)

[业务数据](./research.json)包含专业目录、流程节点、设计变量以及计算记录索引。[工程文件目录](../research/)提供三维模型、路径、仿真指标、云图和预计算结果。

## 协同设计数据

| 数据项 | 用途 |
| --- | --- |
| `catalog` | 结构、布局、气动、液压与制造五个专业的目标和约束。求解页中的目标优先级采用 0 至 10 的整数。 |
| `variableCatalog`、`subtasks` | 液压弯管与线缆管路布局两个子任务的设计变量、上下限、步长和单位。 |
| `faultPipeParameters` | 管段材料、几何尺寸、设计基准及入口载荷。 |
| `nodes`、`flows`、`roles` | 九个办理节点、退回条件和七类业务角色。管理员用于跨角色体验。 |

## 优化与仿真记录

### 代理模型优化

[预计算记录](../research/surrogate-precomputed.json)保存了输入参数和求解结果。Kriging 代理模型配合差分进化算法生成 10 个候选方案和 20 条迭代记录，随机种子为 42。页面中的曲线和候选表对应这组固定输入。浏览器修改变量后不会生成新的预测值。

### 液压管路仿真

| 仿真记录 | 最大等效应力 | 最大变形 | 记录状态 | 云图 |
| --- | ---: | ---: | --- | --- |
| [任务 31](../research/ansys-task-31.json) | 175.32 MPa | 0.273267 mm | `PASS` | [查看云图](../research/ansys-task-31.png) |
| [任务 38](../research/ansys-task-38.json) | 233.53 MPa | 0.290438 mm | `REVIEW_REQUIRED` | [查看云图](../research/ansys-task-38.png) |

任务 31 和 38 是两次独立仿真，不能按同一方案的优化前后解读。任务 38 的最大等效应力超过记录中的材料屈服强度 207 MPa，需复核。浏览器中的流程审批不会改变这项工程状态。

任务 38 的 [STEP 模型](../research/pipe-task-38.step)与 ANSYS 输入几何一致。由于直管长度、圆角半径与弯曲角度的建模输入记录不完整，无法确认模型与当前表单参数或预计算候选方案相匹配。

### 线缆管路布局

任务 40 对应独立的布局方案，包含 [路径坐标](../research/cable-task-40-paths.json)、[模型参数](../research/cable-task-40-metadata.json)、[场景预览](../research/cable-task-40.png)和 [STEP 模型](../research/cable-task-40.step)。该记录用于查看路径和空间关系，修改布局参数不会自动更新几何模型。
