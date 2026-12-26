import { defineStore } from 'pinia';
import { constantRoutes } from './router.js';
import { currentUser } from './engine.js';
const cloneRoutes = routes => routes.map(route => ({ ...route, meta: route.meta ? { ...route.meta } : undefined, children: route.children ? cloneRoutes(route.children) : undefined }));

export default defineStore('permission', {
  state: () => ({ routes: cloneRoutes(constantRoutes), addRoutes: [], defaultRoutes: cloneRoutes(constantRoutes), topbarRouters: cloneRoutes(constantRoutes), sidebarRouters: cloneRoutes(constantRoutes) }),
  actions: {
    setRoutes(routes) { this.addRoutes = routes; this.routes = constantRoutes.concat(routes); },
    setDefaultRoutes(routes) { this.defaultRoutes = constantRoutes.concat(routes); },
    setTopbarRoutes(routes) { this.topbarRouters = routes; },
    setSidebarRouters(routes) { this.sidebarRouters = routes; },
    generateRoutes() {
      const role = currentUser().role;
      const menus = role === 'admin' ? null : role === 'design_task_owner' ? ['dashboard', 'mechanism', 'solve', 'simulation', 'archive'] : role === 'approval_leader' ? ['dashboard', 'simulation', 'archive'] : role === 'manufacturing_engineer' ? ['dashboard', 'objective', 'simulation', 'archive'] : ['dashboard', 'objective', 'archive'];
      const routes = constantRoutes.map(route => route.path !== '/designtask' || !menus ? route : { ...route, children: route.children.filter(child => menus.includes(child.path)) });
      this.routes = cloneRoutes(routes);
      this.sidebarRouters = cloneRoutes(routes);
      this.defaultRoutes = cloneRoutes(routes);
      this.topbarRouters = cloneRoutes(routes);
      return Promise.resolve([]);
    }
  }
});
