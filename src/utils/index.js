// 引入 Vue Router 方法（Vue 3 推荐写法）
import { createRouter, createWebHistory } from 'vue-router';
// 引入用户 Store，用于在路由守卫中判断登录状态和角色权限
import useUserStore from './user';

/**
 * 路由配置说明：
 *
 * - path：路由路径
 * - name：路由名称（可选，但推荐设置，便于编程式导航）
 * - component：对应的页面组件（这里使用懒加载写法，需要你根据实际路径调整 import）
 * - meta：自定义元信息，用于：
 *   - requiresAuth：是否需要登录
 *   - roles：允许访问的角色数组（如 ['admin']）
 *
 * 注意：
 * - 组件路径仅为示例，请根据你的项目实际目录结构修改
 */
const routes = [
  // 根路径重定向到登录页，避免访问 / 时出现空白
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'Login',
    // 目前 Login.vue 放在 utils 目录下，所以从当前文件同级引入
    component: () => import('./Login.vue'),
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue'),
  },
  {
    path: '/reader/books',
    name: 'BookList',
    component: () => import('../views/reader/BookList.vue'),
    meta: {
      // 读者查看图书列表需要先登录
      requiresAuth: true,
    },
  },
  {
    path: '/reader/books/:id',
    name: 'BookDetail',
    component: () => import('../views/reader/BookDetail.vue'),
    meta: {
      // 读者查看图书详情需要先登录
      requiresAuth: true,
    },
  },
  {
    path: '/reader/profile',
    name: 'Profile',
    component: () => import('../views/reader/Profile.vue'),
    meta: {
      // 查看个人中心需要先登录
      requiresAuth: true,
    },
  },
  // 管理员后台：使用布局组件 + 嵌套子路由
  {
    path: '/admin',
    component: () => import('../views/admin/AdminLayout.vue'),
    redirect: '/admin/books',
    meta: {
      requiresAuth: true,
      roles: ['admin'],
    },
    children: [
      {
        path: 'books',
        name: 'BookManage',
        component: () => import('../views/admin/BookManage.vue'),
      },
      {
        path: 'readers',
        name: 'ReaderManage',
        component: () => import('../views/admin/ReaderManage.vue'),
      },
      {
        path: 'borrow',
        name: 'BorrowManage',
        component: () => import('../views/admin/BorrowManage.vue'),
      },
      {
        path: 'fines',
        name: 'FineManage',
        component: () => import('../views/admin/FineManage.vue'),
      },
      {
        path: 'stats',
        name: 'StatsReport',
        component: () => import('../views/admin/StatsReport.vue'),
      },
      {
        path: 'logs',
        name: 'LogView',
        component: () => import('../views/admin/LogView.vue'),
      },
    ],
  },
  // 可选：兜底 404 页面（按需开启）
  // {
  //   path: '/:pathMatch(.*)*',
  //   name: 'NotFound',
  //   component: () => import('../views/NotFound.vue'),
  // },
];

/**
 * 创建 Router 实例
 *
 * - history：使用 HTML5 History 模式（URL 中没有 #）
 *   - 如果你的后端未做 history 模式的配置，也可以改成 createWebHashHistory()
 */
const router = createRouter({
  history: createWebHistory(),
  routes,
});

/**
 * 全局前置守卫
 *
 * 功能：
 * 1. 检查路由是否需要登录（meta.requiresAuth）
 * 2. 检查角色权限（meta.roles）
 * 3. 未登录时跳转到登录页，并带上 redirect 重定向参数
 */
router.beforeEach((to, from, next) => {
  // 获取用户 Store 实例
  const userStore = useUserStore();

  // 当前目标路由是否需要登录
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  // 如果当前路由需要登录，但用户尚未登录
  if (requiresAuth && !userStore.isLoggedIn) {
    /**
     * 未登录情况：
     * - 跳转到登录页
     * - 通过 query.redirect 记录原始访问路径，登录成功后可跳回
     */
    return next({
      path: '/login',
      query: {
        redirect: to.fullPath,
      },
    });
  }

  // 如果路由配置了角色限制（如仅管理员可访问）
  const requiredRoles = to.matched
    .filter((record) => record.meta.roles)
    .map((record) => record.meta.roles)
    .flat();

  if (requiredRoles.length > 0) {
    const userRole = userStore.role;

    // 当前用户角色不在允许的角色列表中，则禁止访问
    if (!requiredRoles.includes(userRole)) {
      // 这里的处理策略可以根据业务需求自定义：
      // 1. 跳转到无权限页面
      // 2. 或者跳转到首页 / 个人中心
      // 3. 或给出错误提示（可结合全局消息组件）
      return next({ path: '/reader/books' }); // 示例：跳回读者图书列表
    }
  }

  // 如果通过了所有检查，正常放行
  return next();
});

// 导出 router 实例，在 main.js 中通过 app.use(router) 挂载
export default router;

