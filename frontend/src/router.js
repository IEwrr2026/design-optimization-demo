import { createRouter, createWebHashHistory } from 'vue-router';
import Layout from '@/layout/index.vue';

const entries = [
  ['dashboard', '首页（任务看板）', 'DesignTaskDashboard', 'dashboard', () => import('@/views/designtask/dashboard/index.vue')],
  ['mechanism', '协同机制生成', 'DesignTaskMechanism', 'guide', () => import('@/views/designtask/mechanism/index.vue')],
  ['objective', '目标约束选择', 'DesignTaskObjective', 'checkbox', () => import('@/views/designtask/objective/index.vue')],
  ['solve', '模型解耦求解', 'DesignTaskSolve', 'component', () => import('@/views/designtask/solve/index.vue')],
  ['simulation', '仿真验证确认', 'DesignTaskSimulation', 'chart', () => import('@/views/designtask/simulation/index.vue')],
  ['approval', '优化方案审批', 'DesignTaskApproval', 'checkbox', () => import('@/views/designtask/approval/index.vue')],
  ['archive', '任务归档文档', 'DesignTaskArchive', 'documentation', () => import('@/views/designtask/archive/index.vue')]
];

export const constantRoutes = [
  { path: '/login', component: () => import('@/views/login.vue'), hidden: true },
  { path: '/redirect', component: Layout, hidden: true, children: [{ path: '/redirect/:path(.*)', component: () => import('@/views/redirect/index.vue') }] },
  { path: '/', component: Layout, redirect: '/index', children: [
    // TagsView prepends each fixed tag. Register the guide first so 首页 stays leftmost.
    { path: 'guide', hidden: true, component: () => import('./guide/PlatformGuide.vue'), name: 'PlatformGuide', meta: { title: '平台说明', icon: 'guide', affix: true } },
    { path: 'index', component: () => import('@/views/index.vue'), name: 'Index', meta: { title: '首页', icon: 'dashboard', affix: true } }
  ] },
  { path: '/designtask', component: Layout, redirect: '/designtask/dashboard', name: 'DesignOptimizationPlatform', alwaysShow: true, meta: { title: '设计制造协同优化平台', icon: 'component' }, children: entries.map(([path, title, name, icon, component]) => ({ path, name, component, hidden: path === 'approval', meta: { title, icon } })) }
];
export const dynamicRoutes = [];
export default createRouter({ history: createWebHashHistory(), routes: constantRoutes, scrollBehavior: () => ({ top: 0 }) });
