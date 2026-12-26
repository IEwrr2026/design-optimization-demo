import research from '../../data/research.json' with { type: 'json' };

export { research };
export const copy = value => JSON.parse(JSON.stringify(value));
export const now = () => new Date().toLocaleString('sv-SE').replace('T', ' ');
export const disciplines = { structure: '结构', layout: '布局', aero: '气动', hydraulic: '液压', manufacturing: '制造' };
export const accounts = [
  ['owner', '任务负责人', 'design_task_owner'], ['structure', '结构工程师', 'structure_engineer'],
  ['layout', '布局工程师', 'layout_engineer'], ['aero', '气动工程师', 'aero_engineer'],
  ['hydraulic', '液压工程师', 'hydraulic_engineer'], ['manufacturing', '制造工程师', 'manufacturing_engineer'],
  ['leader', '审批领导', 'approval_leader'], ['admin', '管理员', 'admin']
].map(([userName, nickName, role], index) => ({ userId: userName === 'admin' ? 1 : 9001 + index, userName, nickName: `${nickName}（演示）`, role, avatar: '' }));

export const nodes = [
  ['structure_select', '结构工程师目标约束选择', 'structure'], ['layout_select', '布局工程师目标约束选择', 'layout'],
  ['aero_select', '气动工程师目标约束选择', 'aero'], ['hydraulic_select', '液压工程师目标约束选择', 'hydraulic'],
  ['manufacturing_select', '制造工程师目标约束选择', 'manufacturing'], ['conflict_check', '目标约束冲突校验', 'owner'],
  ['model_decompose_solve', '模型解耦求解', 'owner'], ['simulation_confirm', '仿真验证确认', 'manufacturing'],
  ['leader_approve', '优化方案审批', 'leader'], ['end', '流程结束', null]
].map(([nodeKey, nodeName, account], index) => ({ nodeKey, nodeName, account, assignee: account ? accounts.find(user => user.userName === account).nickName : '', sort: index + 1 }));

export function stageRoute(key) {
  if (key.endsWith('_select')) return '/designtask/objective';
  if (['conflict_check', 'model_decompose_solve'].includes(key)) return '/designtask/solve';
  if (key === 'end') return '/designtask/archive';
  return '/designtask/simulation';
}

export function setNode(record, key) {
  const node = nodes.find(item => item.nodeKey === key);
  Object.assign(record.task, { currentNodeKey: key, currentNodeName: node.nodeName, currentAssignee: node.assignee, currentAssigneeId: record.task[`${node.account}UserId`] || accounts.find(user => user.userName === node.account)?.userId, progress: Math.round(nodes.indexOf(node) / (nodes.length - 1) * 100), status: key === 'end' ? 'COMPLETED' : key.endsWith('_select') ? 'OBJECTIVE_SELECTING' : key === 'conflict_check' ? 'CONFLICT_CHECKING' : key === 'model_decompose_solve' ? 'SOLVING' : key === 'simulation_confirm' ? 'SIMULATING' : 'APPROVING', updateTime: now() });
}

export function makeTask(id, name, key = 'structure_select', properties = {}) {
  const task = { taskId: id, taskNo: `DEMO-${id}`, taskName: name, taskType: 'LANDING_GEAR_DOOR', description: '请按当前节点办理任务。优化结果来自预计算样例，三维模型和仿真结果来自历史记录。修改参数后，浏览器不会重新计算。', ownerUserId: accounts[0].userId, ownerName: accounts[0].nickName, createBy: 'owner', createTime: now(), processDefinitionId: 'design_optimization_process:demo', processInstanceId: `demo-process-${id}`, priority: 3, faultPipeParameterSetId: 1, ...properties };
  for (const user of accounts.slice(1, 7)) task[`${user.userName}UserId`] ||= user.userId;
  task.ownerUserName = task.ownerName;
  const record = { task, objectiveConstraints: [], designVariables: [], decomposed: false, subtasks: [], conflictCheck: {}, surrogateSolve: emptyResult(), cadModel: emptyResult(), ansysSimulation: emptyResult(), cableRoutingSolve: emptyResult(), cableRoutingModel: emptyResult(), cableRoutingSubmission: { submitted: false }, simulation: { verified: false }, reportSubmission: { submitted: false }, attachments: [], history: [], revision: 0 };
  setNode(record, key);
  return record;
}

export function emptyResult() { return { status: 'NOT_SUBMITTED', statusLabel: '未提交', params: {}, files: {}, metrics: [], candidates: [], history: [], placeholder: true }; }
export function objectiveCatalog() { return research.catalog || research.objectiveCatalog; }
export function variableCatalog() { return research.variableCatalog || research.variables; }
export function faultParameters() { return copy(research.faultPipeParameters); }

export function objectiveGroups() {
  return Object.entries(objectiveCatalog()).map(([discipline, items]) => ({ discipline, disciplineName: disciplines[discipline], items: items.map(item => ({ ...copy(item), weight: 5, selected: true, recommended: true, constraintLevel: 'hard', limitValue: item.limitValue === '' ? defaultLimit(item.itemCode) : item.limitValue })) }));
}
function defaultLimit(code) { return code.includes('STRESS') ? 207 : code.includes('DEFORMATION') ? 0.5 : ''; }

export function variableGroups() {
  return Object.entries(variableCatalog()).filter(([, items]) => items.length).map(([discipline, items]) => ({ discipline, disciplineName: disciplines[discipline], items: copy(items) }));
}

export function decompose(record) {
  const all = record.objectiveConstraints.flatMap(group => group.items.map(item => ({ ...item, discipline: group.discipline })));
  record.subtasks = [
    { subtaskCode: 'hydraulic_impact', subtaskName: '液压弯管抗冲击性能优化', items: all.filter(item => item.discipline === 'hydraulic'), status: 'READY' },
    { subtaskCode: 'cable_pipe_layout', subtaskName: '线缆管路布局设计', items: all.filter(item => item.discipline !== 'hydraulic'), status: 'READY' }
  ];
  for (const subtask of record.subtasks) {
    subtask.objectives = subtask.items.filter(item => item.itemType === 'objective');
    subtask.constraints = subtask.items.filter(item => item.itemType === 'constraint');
  }
  record.decomposed = true;
}

export function invalidateResults(record) {
  record.revision += 1;
  record.surrogateSolve = emptyResult();
  record.cadModel = emptyResult();
  record.ansysSimulation = emptyResult();
  record.cableRoutingSolve = emptyResult();
  record.cableRoutingModel = emptyResult();
  record.cableRoutingSubmission = { submitted: false };
  record.simulation = { verified: false };
  record.reportSubmission = { submitted: false };
}

export function accessFor(record, user) {
  if (record.task.currentNodeKey === 'end') return { mode: 'view', label: '查看归档', reason: '已完成归档' };
  if (user.role === 'admin' || Number(record.task.currentAssigneeId) === user.userId) return { mode: 'enter', label: '进入处置', reason: '当前节点由你办理' };
  const handled = record.history.some(item => item.userId === user.userId);
  return { mode: handled ? 'view' : 'wait', label: handled ? '查看' : '等待', reason: handled ? '已提交本角色节点' : `当前由${record.task.currentAssignee}办理` };
}

export function detail(record, user) {
  return { ...copy(record), nodeKey: record.task.currentNodeKey, stageRoute: stageRoute(record.task.currentNodeKey), access: accessFor(record, user), currentUserId: user.userId, isPlatformAdmin: user.role === 'admin', canConfirmSimulation: record.task.currentNodeKey === 'simulation_confirm' && accessFor(record, user).mode === 'enter', faultPipeParameters: faultParameters(), qualityTaskLink: record.task.qualityTaskId ? { qualityTaskId: record.task.qualityTaskId, qualityProblemId: 1, qualityProblemCode: 'DEMO-Q-001', designTaskId: record.task.taskId } : {} };
}

export function initialState() {
  const roleTask = makeTask(101, '起落架舱门管线协同优化', 'structure_select', { qualityTaskId: 201, qualityProblemId: 1, qualityProblemCode: 'DEMO-Q-001' });
  const solveTask = makeTask(102, '液压弯管与管线布局优化', 'conflict_check');
  solveTask.objectiveConstraints = objectiveGroups();
  const simulationTask = makeTask(103, '液压弯管仿真验证（历史记录）', 'simulation_confirm');
  simulationTask.objectiveConstraints = objectiveGroups();
  simulationTask.designVariables = variableGroups();
  decompose(simulationTask);
  const archiveTask = makeTask(104, '液压弯管设计方案归档', 'end');
  archiveTask.objectiveConstraints = objectiveGroups();
  archiveTask.designVariables = variableGroups();
  decompose(archiveTask);
  archiveTask.approval = { result: '示例归档', approveBy: '审批领导（演示）', approveTime: '', comment: '本记录用于展示归档流程，仿真数据见任务 38，工程结论待复核。' };
  const independentHistory = makeTask(105, '液压管路仿真归档（任务 31）', 'end', { description: '本记录包含任务 31 的 ANSYS 仿真指标及云图。任务 31 与任务 38 相互独立，不能用作同一方案的优化前后对比。' });
  independentHistory.approval = { result: '历史仿真归档', approveBy: '', approveTime: '', comment: '本记录仅供查阅，未执行新的计算或审批。' };
  const problem = { problemId: 1, problemCode: 'DEMO-Q-001', title: '起落架舱门管线协同优化', description: roleTask.task.description, productModel: '研究样例', involvedSystem: '液压及线缆管路系统', occurPart: '起落架舱门', severity: '一般', source: '历史记录' };
  return { version: 3, nextId: 106, records: [roleTask, solveTask, simulationTask, archiveTask, independentHistory], problems: [problem], qualityTasks: [{ taskId: 201, problemId: 1, problemCode: problem.problemCode, problemTitle: problem.title, moduleCode: 'PROJECT_2', taskStatus: 'PROCESSING', workflowStatus: 'PROCESSING', dispatchTime: now(), problemDescription: problem.description }], files: {}, logs: [] };
}
