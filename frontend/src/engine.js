import { demoPassword } from './demo-account.js';
import { accounts, nodes, disciplines, research, copy, now, makeTask, setNode, emptyResult, objectiveCatalog, variableCatalog, faultParameters, objectiveGroups, variableGroups, decompose, invalidateResults, accessFor, detail, initialState } from './model.js';
import { getToken } from './auth.js';

const storageKey = 'zlzs-original-browser-demo-v3';
let memoryState;
export class DemoError extends Error {
  constructor(message, code = 601) { super(message); this.code = code; }
}
const ok = data => ({ code: 200, msg: '操作成功', data });
const table = rows => ({ code: 200, rows, total: rows.length });

export function currentUser() {
  const name = (getToken() || '').replace('demo:', '');
  const user = accounts.find(item => item.userName === name);
  if (!user) throw new DemoError('请使用演示账号登录。', 401);
  return user;
}

function readState() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Storage access may be unavailable. */ }
  const state = saved?.version === 3 && Array.isArray(saved.records) && Array.isArray(saved.qualityTasks) && saved.files ? saved : memoryState;
  if (state) return copy(state);
  const fresh = initialState();
  for (const record of fresh.records.filter(item => [103, 104].includes(item.task.taskId))) {
    record.cadModel = historicalCad();
    record.ansysSimulation = historicalAnsys(38);
  }
  fresh.records.find(item => item.task.taskId === 105).ansysSimulation = historicalAnsys(31);
  return fresh;
}

function persist(state) {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch (error) {
    if (error?.name === 'QuotaExceededError') throw new DemoError('浏览器本地存储已满，本次修改未保存。请先下载报告，清理本站点的演示数据后重试。');
    memoryState = copy(state);
    return;
  }
  memoryState = copy(state);
}

function findRecord(state, id) {
  const record = state.records.find(item => item.task.taskId === Number(id));
  if (!record) throw new DemoError('该演示任务已删除或不存在，请返回任务看板。');
  return record;
}

function ensureEditable(record, user, allowedNodes) {
  if (record.task.currentNodeKey === 'end') throw new DemoError('已归档任务为只读状态。');
  if (accessFor(record, user).mode !== 'enter') throw new DemoError(`当前由${record.task.currentAssignee}办理，请退出登录后切换至对应角色。`);
  if (allowedNodes && !allowedNodes.includes(record.task.currentNodeKey)) throw new DemoError('当前流程节点不允许此操作，请返回看板查看最新节点。');
}

function finishNode(record, user, nextNode) {
  record.history.push({ nodeKey: record.task.currentNodeKey, userId: user.userId, userName: user.nickName, handledTime: now() });
  setNode(record, nextNode);
}

function historicalCad() {
  const source = research.cadHistory;
  const files = {};
  for (const [key, url] of Object.entries({ stl: source.stlUrl, step: source.stepUrl, sldprt: source.sldprtUrl, previewPng: source.previewUrl })) {
    if (url) files[key] = { fileName: url.split('/').at(-1), url };
  }
  return { status: 'SUCCESS', statusLabel: `历史模型 · 任务 ${source.taskId}`, params: copy(source.params || {}), files, l3: source.l3, initialAngle: source.initialAngle, closureStatus: '历史模型', placeholder: true, sourceTaskId: source.taskId, sourceNote: source.note, updatedAt: now() };
}

function historicalAnsys(taskId) {
  const sample = research.simulations.find(item => item.taskId === taskId);
  const source = sample.result;
  // The original viewer uses placeholder=false to mean an actual image is available.
  // The image is a real historical artifact; demoReplay labels its present use.
  return { ...copy(source), status: 'SUCCESS', statusLabel: `历史仿真 · 任务 ${taskId}${source.engineeringStatus === 'REVIEW_REQUIRED' ? ' · 待复核' : ''}`, simulationMode: 'DEMO_SIMULATION_MODEL', placeholder: false, demoReplay: true, sourceTaskId: taskId, sourceNote: sample.note, imageUrl: sample.imageUrl, stressImageUrl: sample.imageUrl, updatedAt: now(),
    metrics: source.metrics.map((item, index) => ({ ...item, metricCode: `history-${taskId}-${index}`, metricName: item.name, metricValue: item.numericValue ?? item.value, metricUnit: item.unit, source: `历史任务${taskId} / ${item.source || 'Mechanical'} / 历史仿真` }))
  };
}

function routingResult() {
  const result = copy(research.cableHistory.result);
  return { ...result, status: 'SUCCESS', statusLabel: `历史布局结果 · 任务 ${research.cableHistory.taskId}`, placeholder: true, sourceTaskId: research.cableHistory.taskId, sourceNote: research.cableHistory.note, params: copy(result), result, updatedAt: now() };
}

function routingModel() {
  const source = research.cableHistory;
  return { status: 'SUCCESS', statusLabel: `历史布局模型 · 任务 ${source.taskId}`, placeholder: true, sourceTaskId: source.taskId, params: {}, result: copy(source.result), files: { stl: { url: source.stlUrl, fileName: '历史布局任务40.stl' }, step: { url: source.stepUrl, fileName: '历史布局任务40.step' }, previewPng: { url: source.previewUrl, fileName: '历史布局任务40.png' }, paths: { url: source.pathsUrl, fileName: '历史布局路径.json' } }, updatedAt: now() };
}

function checkBounds(record) {
  const issues = [];
  for (const group of record.designVariables) {
    for (const item of group.items) {
      if (item.variableType === 'enum') continue;
      const lower = Number(item.lowerBound);
      const upper = Number(item.upperBound);
      if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower >= upper) issues.push(`${item.variableName}的下限必须小于上限。`);
      if (!Number.isFinite(Number(item.initialValue)) || Number(item.initialValue) < lower || Number(item.initialValue) > upper) issues.push(`${item.variableName}的初始值应在上下限之间。`);
    }
  }
  return issues;
}

function validateObjectives(items, discipline) {
  const catalog = objectiveCatalog()[discipline];
  if (!catalog || !Array.isArray(items) || !items.length) throw new DemoError('请至少选择一项本专业目标或约束。');
  const validCodes = new Set(catalog.map(item => item.itemCode));
  for (const item of items) {
    if (!validCodes.has(item.itemCode)) throw new DemoError('提交条目不属于当前专业目录。');
    if (item.itemType !== 'constraint') continue;
    for (const field of ['limitValue', 'lowerBound', 'upperBound', 'tolerance']) {
      if (item[field] !== undefined && item[field] !== '' && item[field] !== null && !Number.isFinite(Number(item[field]))) throw new DemoError(`${item.itemName}的数值定义无效。`);
    }
    if (item.lowerBound !== '' && item.upperBound !== '' && item.lowerBound != null && item.upperBound != null && Number(item.lowerBound) > Number(item.upperBound)) throw new DemoError(`${item.itemName}的下界不能大于上界。`);
  }
}

function conflictCheck(record, body) {
  if (body.passed === false || body.forcePass === false || body.forcePassed === false || body.simulateFail === true) return { checked: true, passed: false, conflicts: [{ conflictType: '演示退回', description: '已模拟校验未通过的情形，可退回相关专业修订。', suggestion: '重新检查目标与约束后提交。' }] };
  const issues = [];
  for (const group of record.objectiveConstraints) {
    try { validateObjectives(group.items, group.discipline); } catch (error) { issues.push(error.message); }
  }
  if (!record.objectiveConstraints.length) issues.push('尚未提交专业目标与约束。');
  return { checked: true, passed: issues.length === 0, conflicts: issues.map(description => ({ description, suggestion: '检查本专业的定义。' })), potentialConflicts: [], conclusion: issues.length ? issues.join('；') : '目标与约束定义检查通过。此项检查不包含几何和强度验证。' };
}

function reportText(base64) {
  if (!base64) return '';
  return new TextDecoder().decode(Uint8Array.from(atob(base64), character => character.charCodeAt(0)));
}

function saveReport(state, record, body, user) {
  const html = reportText(body.reportHtmlBase64) || body.reportHtml || '';
  if (!html) throw new DemoError('请先生成报告，再提交设计方案。');
  const fileId = `report-${record.task.taskId}`;
  const notice = '<div style="padding:12px;border:1px solid #d49c29">演示报告仅供流程参考。优化数据来自预计算样例，CAD 模型和 ANSYS 结果来自历史任务。浏览器未根据当前参数重新计算，请勿将本报告用作工程验证结论。</div>';
  state.files[fileId] = { fileName: `${record.task.taskNo}-演示报告.doc`, type: 'text/html;charset=utf-8', text: notice + html };
  record.reportSubmission = { submitted: true, passed: true, report: copy(body.report || {}), reportCode: body.report?.reportCode || record.task.taskNo, reportTitle: body.report?.reportTitle || record.task.taskName, reportFileId: fileId, reportFileName: state.files[fileId].fileName, reportHtml: notice + html, submitTime: now(), submitBy: user.nickName, submitComment: body.comment || '' };
  record.simulation = { verified: true, passed: true, conclusion: `${body.comment || '演示验证结论已提交'}（仅用于演示审批流程）` };
  finishNode(record, user, 'leader_approve');
  return { ...record.simulation, reportSubmission: record.reportSubmission };
}

function taskMutation(state, record, operation, method, body, user) {
  ensureEditable(record, user);
  if (operation === 'objective-constraints') {
    const expected = record.task.currentNodeKey.replace('_select', '');
    ensureEditable(record, user, Object.keys(disciplines).map(key => `${key}_select`));
    if (body.discipline !== expected) throw new DemoError(`当前节点应提交${disciplines[expected]}专业。`);
    validateObjectives(body.items, body.discipline);
    invalidateResults(record);
    record.objectiveConstraints = record.objectiveConstraints.filter(group => group.discipline !== body.discipline);
    record.objectiveConstraints.push({ discipline: body.discipline, disciplineName: disciplines[body.discipline], items: copy(body.items).map(item => ({ ...item, weight: Math.max(0, Math.min(10, Math.round(Number(item.weight) > 10 ? Number(item.weight) / 10 : item.weight === '' || item.weight == null || !Number.isFinite(Number(item.weight)) ? 5 : Number(item.weight)))) })), remark: body.remark });
    finishNode(record, user, nodes[nodes.findIndex(item => item.nodeKey === record.task.currentNodeKey) + 1].nodeKey);
    return detail(record, user);
  }
  if (operation === 'objective-weights') {
    ensureEditable(record, user, ['conflict_check', 'model_decompose_solve']);
    for (const item of body.items || []) {
      const weight = Number(item.weight);
      if (!Number.isInteger(weight) || weight < 0 || weight > 10) throw new DemoError('目标优先级应为 0–10 的整数，不要求总和固定。');
      const target = record.objectiveConstraints.find(group => group.discipline === item.discipline)?.items.find(row => row.itemCode === item.itemCode);
      if (target && target.weight !== weight) { invalidateResults(record); target.weight = weight; }
    }
    return detail(record, user);
  }
  if (operation === 'conflict-check') {
    ensureEditable(record, user, ['conflict_check']);
    if (body.returnToObjectiveSelection || (body.passed === false && body.complete === true)) { record.conflictCheck = conflictCheck(record, body); invalidateResults(record); record.decomposed = false; record.subtasks = []; finishNode(record, user, 'structure_select'); return record.conflictCheck; }
    record.conflictCheck = conflictCheck(record, body);
    if (record.conflictCheck.passed) finishNode(record, user, 'model_decompose_solve');
    return record.conflictCheck;
  }
  if (operation === 'decompose') {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (!record.conflictCheck.passed) throw new DemoError('请先完成目标约束冲突校验。');
    decompose(record);
    return detail(record, user);
  }
  if (operation === 'design-variables') {
    ensureEditable(record, user, ['model_decompose_solve']);
    const variables = body.designVariables || body.variables || body.items || [];
    if (!Array.isArray(variables) || !variables.length) throw new DemoError('请至少选择一个设计变量。');
    const valid = Object.entries(variableCatalog()).flatMap(([discipline, items]) => items.map(item => ({ ...item, discipline })));
    const incoming = variables.map(item => { const source = valid.find(row => row.variableCode === item.variableCode); if (!source) throw new DemoError('请从当前子任务的变量目录中选择设计变量。'); return { ...source, ...copy(item) }; });
    const retained = body.subtaskCode ? record.designVariables.flatMap(group => group.items).filter(item => item.subtaskCode !== body.subtaskCode) : [];
    const merged = [...retained, ...incoming];
    const groups = Object.keys(disciplines).map(discipline => ({ discipline, disciplineName: disciplines[discipline], items: merged.filter(item => valid.find(row => row.variableCode === item.variableCode)?.discipline === discipline) })).filter(group => group.items.length);
    const issues = checkBounds({ designVariables: groups });
    if (issues.length) throw new DemoError(issues[0]);
    invalidateResults(record);
    record.designVariables = groups;
    return detail(record, user);
  }
  if (['surrogate-solve', 'solve'].includes(operation)) {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (!record.decomposed || !record.designVariables.some(group => group.items.some(item => item.subtaskCode === 'hydraulic_impact'))) throw new DemoError('请先解耦任务并保存液压子任务变量。');
    const issues = checkBounds(record);
    if (issues.length) throw new DemoError(issues[0]);
    invalidateResults(record);
    const snapshot = research.surrogateSnapshot;
    record.surrogateSolve = { ...copy(snapshot.response), status: 'SUCCESS', statusLabel: '预计算结果（固定输入）', modelType: `${snapshot.response.modelType || 'Kriging'} · 预计算样例`, confirmed: false, placeholder: true, sourceNote: snapshot.note, sourceRequest: copy(snapshot.request), requestVariables: copy(record.designVariables), revision: record.revision };
    return record.surrogateSolve;
  }
  if (operation === 'surrogate-solve/confirm') {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (record.surrogateSolve.status !== 'SUCCESS' || !record.surrogateSolve.bestSolution) throw new DemoError('请先载入代理模型求解样例。');
    record.surrogateSolve.confirmed = true;
    record.surrogateSolve.status = 'CONFIRMED';
    record.surrogateSolve.statusLabel = '预计算样例已确认';
    finishNode(record, user, 'simulation_confirm');
    return record.surrogateSolve;
  }
  if (operation === 'cad-model') {
    ensureEditable(record, user, ['model_decompose_solve', 'simulation_confirm']);
    record.cadModel = historicalCad();
    record.cadModel.requestedParams = copy(body);
    record.ansysSimulation = emptyResult();
    record.simulation = { verified: false };
    record.reportSubmission = { submitted: false };
    return record.cadModel;
  }
  if (operation.startsWith('ansys-simulation')) {
    ensureEditable(record, user, ['model_decompose_solve', 'simulation_confirm']);
    if (record.cadModel.status !== 'SUCCESS') throw new DemoError('请先载入历史 CAD 模型。');
    record.simulation = { verified: false };
    record.reportSubmission = { submitted: false };
    if (operation.endsWith('/params')) {
      record.ansysSimulation = { ...emptyResult(), status: 'PREPARED', statusLabel: '工况已保存 · 待载入历史结果', simulationParameters: copy(body.simulationParameters || body) };
    } else if (operation.endsWith('/open')) {
      record.ansysSimulation = { ...emptyResult(), status: 'PREPARED', statusLabel: '仿真参数已就绪 · 仅支持查看历史结果', simulationMode: body.simulationMode || 'DEMO_SIMULATION_MODEL', simulationParameters: copy(body.simulationParameters || {}), placeholder: true };
    } else {
      record.ansysSimulation = historicalAnsys(38);
      record.ansysSimulation.simulationMode = body.simulationMode || 'DEMO_SIMULATION_MODEL';
      record.ansysSimulation.simulationParameters = copy(body.simulationParameters || {});
    }
    return record.ansysSimulation;
  }
  if (operation === 'cable-routing/solve') {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (!record.decomposed) throw new DemoError('请先解耦任务。');
    record.cableRoutingSolve = routingResult();
    record.cableRoutingSolve.requestedParams = copy(body);
    record.cableRoutingModel = emptyResult();
    record.cableRoutingSubmission = { submitted: false };
    return record.cableRoutingSolve;
  }
  if (operation === 'cable-routing/model') {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (record.cableRoutingSolve.status !== 'SUCCESS') throw new DemoError('请先载入布局求解材料。');
    record.cableRoutingModel = routingModel();
    return record.cableRoutingModel;
  }
  if (operation === 'cable-routing/report') {
    ensureEditable(record, user, ['model_decompose_solve']);
    if (record.cableRoutingSolve.status !== 'SUCCESS') throw new DemoError('请先载入布局求解结果。');
    record.cableRoutingSubmission = { ...copy(body), submitted: true, submitTime: now(), report: { ...(body.report || {}), sourceNote: '数据来自布局任务 40，未根据当前参数重新计算。' } };
    return record.cableRoutingSubmission;
  }
  if (operation === 'simulation') {
    ensureEditable(record, user, ['model_decompose_solve', 'simulation_confirm']);
    if (typeof body.simulationPassed !== 'boolean') throw new DemoError('请先选择验证通过或不通过。');
    record.simulation = { verified: true, passed: body.simulationPassed, conclusion: body.comment || '依据历史仿真结果填写的示例结论', metrics: record.ansysSimulation.metrics || [] };
    record.reportSubmission = { submitted: false };
    finishNode(record, user, body.simulationPassed ? 'leader_approve' : 'model_decompose_solve');
    return record.simulation;
  }
  if (operation === 'design-report') {
    ensureEditable(record, user, ['model_decompose_solve', 'simulation_confirm']);
    return saveReport(state, record, body, user);
  }
  if (operation === 'approve') {
    ensureEditable(record, user, ['leader_approve']);
    if (typeof body.approved !== 'boolean') throw new DemoError('请选择审批结论。');
    record.approval = { result: body.approved ? '通过（演示）' : '退回模型解耦', approveBy: user.nickName, approveTime: now(), comment: body.comment || '' };
    if (!body.approved) { record.reportSubmission = { submitted: false }; record.simulation = { verified: false }; }
    finishNode(record, user, body.approved ? 'end' : 'model_decompose_solve');
    return detail(record, user);
  }
  throw new DemoError('当前操作没有可用的示例数据。');
}

function dashboard(state, user, query) {
  let records = state.records;
  const related = record => user.role === 'admin' || record.task.ownerUserId === user.userId || Object.entries(record.task).some(([key, value]) => key.endsWith('UserId') && Number(value) === user.userId);
  if (query.scope === 'related') records = records.filter(related);
  if (query.status) records = records.filter(record => record.task.status === query.status);
  const tasks = records.map(record => ({ ...copy(record.task), action: accessFor(record, user) }));
  return { tasks, stats: { running: state.records.filter(record => record.task.status !== 'COMPLETED').length, completed: state.records.filter(record => record.task.status === 'COMPLETED').length, related: state.records.filter(related).length, history: state.records.filter(record => record.task.status === 'COMPLETED').length } };
}

function fileResponse(state, fileId) {
  const file = state.files[fileId];
  if (!file) throw new DemoError('未找到该演示附件。');
  return file.base64 ? { binaryBase64: file.base64, mimeType: file.type } : { binaryText: file.text || '', mimeType: file.type };
}

async function uploadFile(config) {
  const file = config.data?.get?.('file');
  if (!file) throw new DemoError('请先选择附件。');
  const buffer = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let start = 0; start < buffer.length; start += 32768) binary += String.fromCharCode(...buffer.subarray(start, start + 32768));
  const state = readState();
  const fileId = `attachment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  state.files[fileId] = { fileName: file.name, type: file.type, base64: btoa(binary) };
  persist(state);
  return ok({ fileId, fileName: file.name, fileSuffix: file.name.split('.').at(-1), fileType: file.type, fileSize: file.size });
}

export async function dispatch(config) {
  const url = new URL(config.url || '', 'http://demo.invalid');
  const path = url.pathname.replace(/^\/demo-api/, '');
  const query = { ...Object.fromEntries(url.searchParams), ...(config.params || {}) };
  const method = (config.method || 'get').toLowerCase();
  const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data || {});
  if (path === '/code') return { code: 200, captchaEnabled: false };
  if (path === '/auth/login') {
    const account = accounts.find(user => user.userName === body.username);
    if (!account || body.password !== demoPassword) throw new DemoError('演示账号为 owner、structure、layout、aero、hydraulic、manufacturing、leader 或 admin，密码均为 demo123。');
    return ok({ access_token: `demo:${account.userName}`, expires_in: 7200 });
  }
  if (path === '/auth/logout') return ok(null);
  const user = currentUser();
  if (path === '/system/user/getInfo') return { code: 200, user, roles: [user.role], permissions: ['*:*:*'], pwdChrtype: '0', isDefaultModifyPwd: false, isPasswordExpired: false };
  if (path.includes('/config/configKey/')) return ok('');
  if (path.startsWith('/system/')) return table([]);
  if (path === '/designtask/task/upload-attachment') return uploadFile(config);
  const state = readState();
  const mutate = method !== 'get';
  let result;
  if (path === '/designtask/dashboard') result = ok(dashboard(state, user, query));
  else if (path === '/designtask/process/definitions') result = ok([{ definitionId: 'design_optimization_process:demo', definitionKey: 'design_optimization_process', processKey: 'design_optimization_process', deploymentId: 'browser-local-demo', processName: '起落架舱门优化流程', name: '起落架舱门优化流程', version: 1 }]);
  else if (path === '/designtask/process/deploy-default') result = ok({ processName: '起落架舱门优化流程（浏览器本地流程）' });
  else if (/\/process\/definition\/.*\/nodes$/.test(path)) result = ok(copy(nodes.slice(0, -1)));
  else if (path === '/designtask/assignee-options') result = ok(Object.fromEntries(['structure', 'layout', 'aero', 'hydraulic', 'manufacturing', 'leader'].map(name => [`${name}UserId`, [accounts.find(account => account.userName === name), accounts.find(account => account.userName === 'admin')]])));
  else if (path === '/designtask/fault-pipe-parameters/options') result = ok([faultParameters()]);
  else if (path === '/designtask/fault-pipe-parameters/default' || /\/task\/\d+\/fault-pipe-parameters$/.test(path)) result = ok(faultParameters());
  else if (path.startsWith('/designtask/objective/catalog/')) {
    const discipline = path.split('/').at(-1);
    result = ok((objectiveCatalog()[discipline] || []).map(item => ({ ...copy(item), recommended: true, weight: 5, constraintLevel: 'hard', limitValue: item.limitValue === '' ? item.itemCode.includes('STRESS') ? 207 : item.itemCode.includes('DEFORMATION') ? 0.5 : '' : item.limitValue })));
  } else if (path.startsWith('/designtask/design-variable/catalog/')) result = ok(copy(variableCatalog()[path.split('/').at(-1)] || []));
  else if (path === '/designtask/surrogate-models') result = ok({ activeModel: 'aero_pipe_kriging.pkl', models: [{ modelName: 'aero_pipe_kriging.pkl', displayName: 'Kriging 代理模型（预计算结果）', modelType: 'Kriging / Gaussian Process', active: true }] });
  else if (path === '/designtask/cable-routing/default-params') result = ok(copy(research.cableHistory.result));
  else if (path === '/designtask/cable-routing/algorithms') result = ok([{ value: 'lp_bend_3d', label: '管线路径规划（历史结果）' }]);
  else if (path === '/designtask/task/start') {
    if (!['design_task_owner', 'admin'].includes(user.role)) throw new DemoError('请使用任务负责人演示账号发起任务。');
    if (!String(body.taskName || '').trim() || !body.processDefinitionId || !body.faultPipeParameterSetId) throw new DemoError('请完整填写任务名称、流程模板及管段编号。');
    for (const name of ['structure', 'layout', 'aero', 'hydraulic', 'manufacturing', 'leader']) if (!accounts.some(account => account.userId === Number(body[`${name}UserId`]))) throw new DemoError('请选择各节点的演示处理人。');
    const record = makeTask(state.nextId++, body.taskName.trim(), 'structure_select', { ...copy(body), ownerUserId: user.userId, ownerName: user.nickName, createBy: user.userName });
    record.attachments = copy(body.attachments || []);
    state.records.unshift(record);
    result = ok(detail(record, user));
  } else if (/\/task\/detail\/\d+$/.test(path)) result = ok(detail(findRecord(state, path.split('/').at(-1)), user));
  else if (path.startsWith('/designtask/task/quality-task/')) {
    const record = state.records.find(item => Number(item.task.qualityTaskId) === Number(path.split('/').at(-1)));
    result = ok(record ? { ...detail(record, user), linked: true } : { linked: false });
  } else if (path.startsWith('/designtask/task/attachment/')) return fileResponse(state, decodeURIComponent(path.split('/').at(-1)));
  else if (/^\/designtask\/task\/\d+\//.test(path)) {
    const [, , , id, ...parts] = path.split('/');
    const record = findRecord(state, id);
    const operation = parts.join('/');
    if (operation === 'archive-data' && method === 'delete') {
      if (record.task.currentNodeKey !== 'end' || !['admin', 'design_task_owner'].includes(user.role)) throw new DemoError('只有负责人或管理员可删除本地归档演示记录。');
      state.records = state.records.filter(item => item !== record);
      for (const attachment of record.attachments) delete state.files[attachment.fileId];
      delete state.files[`report-${id}`];
      result = ok(null);
    } else if (method !== 'get') result = ok(taskMutation(state, record, operation, method, body, user));
    else if (operation === 'archive') result = ok(detail(record, user));
    else if (operation === 'surrogate-solve') result = ok(record.surrogateSolve);
    else if (operation === 'cad-model') result = ok(record.cadModel);
    else if (operation.startsWith('cad-model/file/')) {
      const kind = operation.split('/').at(-1);
      const file = record.cadModel.files[kind === 'preview' ? 'previewPng' : kind];
      if (!file) throw new DemoError('此历史记录未包含该格式的文件。');
      return { asset: file.url };
    } else if (operation === 'ansys-simulation') {
      result = ok(record.ansysSimulation);
    } else if (operation === 'ansys-simulation/image') {
      if (!record.ansysSimulation.imageUrl) throw new DemoError('请先载入历史仿真结果。');
      return { asset: record.ansysSimulation.imageUrl };
    } else if (operation === 'cable-routing/solve') result = ok(record.cableRoutingSolve);
    else if (operation === 'cable-routing/model') result = ok(record.cableRoutingModel);
    else if (operation.startsWith('cable-routing/model/file/')) {
      const kind = operation.split('/').at(-1);
      const file = record.cableRoutingModel.files[kind === 'preview' ? 'previewPng' : kind];
      if (!file) throw new DemoError('当前记录未包含该格式的文件。');
      return { asset: file.url };
    } else if (operation === 'cable-routing/report') result = ok(record.cableRoutingSubmission);
    else if (operation === 'design-report') result = ok(record.reportSubmission);
    else result = ok({});
  } else if (path === '/qms/task/list') result = table(state.qualityTasks.filter(item => !query.taskStatus || item.taskStatus === query.taskStatus));
  else if (path === '/qms/task' && method === 'put') {
    const target = state.qualityTasks.find(item => item.taskId === Number(body.taskId));
    if (target) Object.assign(target, copy(body));
    result = ok(target);
  } else if (/^\/qms\/task\/\d+$/.test(path)) result = ok(state.qualityTasks.find(item => item.taskId === Number(path.split('/').at(-1))));
  else if (path === '/qms/problem/list') result = table(state.problems);
  else if (/^\/qms\/problem\/\d+$/.test(path)) result = ok(state.problems.find(item => item.problemId === Number(path.split('/').at(-1))));
  else if (path === '/qms/problem' && method === 'put') { const target = state.problems.find(item => item.problemId === Number(body.problemId)); if (target) Object.assign(target, copy(body)); result = ok(target); }
  else if (path === '/qms/log' && method === 'post') { state.logs.push({ ...copy(body), createTime: now() }); result = ok(null); }
  else if (path.includes('/dossier-summary')) result = ok({});
  else if (method === 'get' && !path.startsWith('/designtask/')) result = table([]);
  else throw new DemoError('当前站点仅开放综合首页和设计制造协同优化平台。');
  if (mutate) persist(state);
  return result;
}
