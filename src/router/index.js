/**
 * 全局路由配置（Vue 3 + vue-router 4）
 *
 * 目标：
 * 1. 配置完整的路由树（登录、注册、读者端、管理员端）
 * 2. 使用 HTML5 history 模式（URL 中没有 #）
 * 3. 配置全局路由守卫：
 *    - 检查是否已登录
 *    - 检查角色权限
 *    - 未登录跳转登录页
 *    - 无权限跳转 404 页面
 *
 * 如果你是第一次接触 vue-router，可以把这个文件当作“模板”，后续只需要：
 * - 按需修改 routes 里的路径 / 组件
 * - 按需调整 meta.requiresAuth / meta.roles
 */
import { createRouter, createWebHistory } from 'vue-router';
import useUserStore from '../utils/user';

/**
 * 路由表（routes）
 *
 * 约定：
 * - path：浏览器地址栏看到的路径
 * - name：路由名称（推荐设置，便于编程式导航）
 * - component：对应的页面组件（这里全部使用懒加载写法）
 * - meta：自定义元信息，用于路由守卫
 *   - requiresAuth：是否需要登录
 *   - roles：允许访问该路由的角色数组（例：['admin']）
 */
const routes = [
  /**
   * 根路径：
   * 直接访问 '/' 时，自动重定向到登录页
   */
  {
    path: '/',
    redirect: '/login',
  },

  /**
   * 登录页
   * - 不需要登录即可访问
   */
  {
    path: '/login',
    name: 'Login',
    component: () => import('../utils/Login.vue'),
  },

  /**
   * 注册页
   * - 不需要登录即可访问
   */
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue'),
  },

  /**
   * 读者端整体布局
   *
   * 访问规则：
   * - 访问 /reader 会渲染 ReaderLayout 布局组件
   * - 布局内部通过 <router-view> 渲染子路由：
   *   - /reader/books       -> 图书列表
   *   - /reader/books/:id   -> 图书详情
   *   - /reader/profile     -> 个人中心
   *
   * 权限规则：
   * - 整个读者端都需要登录（meta.requiresAuth: true）
   * - 不限制具体角色，只要已登录即可访问
   */
  {
    path: '/reader',
    name: 'ReaderLayout',
    component: () => import('../views/reader/ReaderLayout.vue'),
    meta: {
      requiresAuth: true,
    },
    redirect: '/reader/books',
    children: [
      {
        path: 'books', // 完整路径：/reader/books
        name: 'BookList',
        component: () => import('../views/reader/BookList.vue'),
      },
      {
        path: 'books/:id', // 完整路径：/reader/books/:id
        name: 'BookDetail',
        component: () => import('../views/reader/BookDetail.vue'),
      },
      {
        path: 'profile', // 完整路径：/reader/profile
        name: 'Profile',
        component: () => import('../views/reader/Profile.vue'),
      },
    ],
  },

  /**
   * 管理员后台整体布局
   *
   * 访问规则：
   * - 访问 /admin 会渲染 AdminLayout 布局组件
   * - 布局内部通过 <router-view> 渲染子路由：
   *   - /admin/books        -> 图书管理
   *   - /admin/users        -> 用户管理
   *   - /admin/borrows      -> 借阅管理
   *   - /admin/fines        -> 罚款管理
   *   - /admin/statistics   -> 统计报表
   *   - /admin/logs         -> 日志管理
   *
   * 权限规则：
   * - 整个管理员后台需要登录（meta.requiresAuth: true）
   * - 且仅允许角色为 'admin' 的用户访问（meta.roles: ['admin']）
   */
  {
    path: '/admin',
    name: 'AdminLayout',
    component: () => import('../views/admin/AdminLayout.vue'),
    meta: {
      requiresAuth: true,
      roles: ['admin'],
    },
    redirect: '/admin/books',
    children: [
      {
        path: 'books', // 完整路径：/admin/books
        name: 'BookManage',
        component: () => import('../views/admin/BookManage.vue'),
      },
      {
        path: 'users', // 完整路径：/admin/users
        name: 'UserManage',
        // 当前项目中用于管理用户/读者的组件叫 ReaderManage.vue
        // 这里直接复用它作为“用户管理”页面
        component: () => import('../views/admin/ReaderManage.vue'),
      },
      {
        path: 'borrows', // 完整路径：/admin/borrows
        name: 'BorrowManage',
        component: () => import('../views/admin/BorrowManage.vue'),
      },
      {
        path: 'fines', // 完整路径：/admin/fines
        name: 'FineManage',
        component: () => import('../views/admin/FineManage.vue'),
      },
      {
        path: 'statistics', // 完整路径：/admin/statistics
        name: 'Statistics',
        // 当前项目中统计页面组件名为 StatsReport.vue，这里作为“统计”路由使用
        component: () => import('../views/admin/StatsReport.vue'),
      },
      {
        path: 'logs', // 完整路径：/admin/logs
        name: 'LogManage',
        // 当前项目中日志页面组件名为 LogView.vue，这里作为“日志管理" 路由使用
        component: () => import('../views/admin/LogView.vue'),
      },
    ],
  },

  /**
   * 404 页面
   *
   * 访问规则：
   * - 当用户访问一个不存在的路径时，最终会落到这个路由
   * - 也会在“无权限”时被路由守卫跳转到这里
   *
   * 你可以在 ../views/NotFound.vue 中编写一个简单的 404 页面组件。
   */
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('../views/NotFound.vue'),
  },
  {
    // 所有未匹配到的路径，统一重定向到 404
    path: '/:pathMatch(.*)*',
    redirect: '/404',
  },
];

/**
 * 创建 Router 实例
 *
 * - 使用 HTML5 history 模式：createWebHistory()
 *   - URL 形如 /login /reader/books
 *   - 不会出现 # 号
 *   - 如果后端没有做 history 模式的配置，需要在服务器上做 404 回退到 index.html
 */
const router = createRouter({
  history: createWebHistory(),
  routes,
});

/**
 * 全局前置路由守卫
 *
 * 进入任意路由前，都会先执行这里的逻辑：
 * 1. 检查目标路由是否需要登录（meta.requiresAuth）
 * 2. 如果需要登录但当前未登录，则跳转到登录页
 * 3. 如果路由配置了角色限制（meta.roles），检查当前用户角色是否在允许列表中
 *    - 如果不在，则跳转到 404 页面（模拟“无权限”效果）
 */
router.beforeEach(async (to, from, next) => {
  // 获取用户 Store 实例（Pinia）
  const userStore = useUserStore();

  // 1. 是否需要登录：只要任一匹配到的路由 record 设置了 meta.requiresAuth，就认为需要登录
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  // 2. 需要登录但当前未登录 -> 跳转登录页
  if (requiresAuth && !userStore.isLoggedIn) {
    return next({
      path: '/login',
      query: {
        // 记录原始访问地址，登录成功后可以手动根据 redirect 做跳转
        redirect: to.fullPath,
      },
    });
  }

  /**
   * 2.5 刷新后的“角色丢失”处理（非常常见的新手坑）
   *
   * 现象：
   * - token 在 localStorage 里还在（isLoggedIn=true）
   * - 但 Pinia 的 role / userInfo 是内存状态，刷新后会变成 null
   * - 这会导致你刷新 /admin 时，被误判“无权限”从而跳 404
   *
   * 解决：
   * - 当需要登录，且本地 token 存在，但 role/userInfo 尚未加载时，
   *   先调用后端接口 /api/auth/profile 拉取一次用户信息与角色
   */
  if (requiresAuth && userStore.isLoggedIn && (!userStore.role || !userStore.userInfo)) {
    try {
      await userStore.getProfile();
    } catch (e) {
      // token 无效/过期等情况：清理登录态并跳回登录页
      userStore.logout();
      return next({
        path: '/login',
        query: { redirect: to.fullPath },
      });
    }
  }

  // 3. 检查角色权限
  // 从所有匹配到的路由 record 中，收集它们声明的 meta.roles
  const requiredRoles = to.matched
    .filter((record) => Array.isArray(record.meta.roles) && record.meta.roles.length > 0)
    .flatMap((record) => record.meta.roles);

  if (requiredRoles.length > 0) {
    const userRole = userStore.role;

    // 如果用户没有角色信息，或者角色不在允许列表中，则视为“无权限”
    if (!userRole || !requiredRoles.includes(userRole)) {
      // 无权限：按你的要求，统一跳转到 404 页面
      return next('/404');
    }
  }

  // 通过所有检查，正常放行
  return next();
});

// 导出 router 实例，在 main.js 中通过 app.use(router) 挂载
export default router;

