import { ElMessage } from 'element-plus';
import router from './router.js';
import { getToken, removeToken } from './auth.js';
import useUserStore from '@/store/modules/user';
import usePermissionStore from './permission-store.js';
import useSettingsStore from '@/store/modules/settings';

router.beforeEach(async to => {
  if (!to.matched.length) {
    ElMessage.info('当前站点仅开放综合首页和设计制造协同优化平台。');
    return false;
  }
  if (!getToken()) return to.path === '/login' ? true : { path: '/login', query: { redirect: to.fullPath } };
  if (to.path === '/login') return '/index';
  const user = useUserStore();
  if (!user.roles.length) {
    try { await user.getInfo(); await usePermissionStore().generateRoutes(); }
    catch { removeToken(); return { path: '/login' }; }
  }
  if (to.path === '/designtask/archive' && !to.query.taskId) return { path: '/designtask/dashboard', query: { status: 'COMPLETED' } };
  to.meta.title && useSettingsStore().setTitle(to.meta.title);
  return true;
});
