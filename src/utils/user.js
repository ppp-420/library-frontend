// 引入 Pinia 的 defineStore，用于创建 Store
import { defineStore } from 'pinia';
// 引入前面封装好的请求工具
import request from './request';

/**
 * 用户相关的状态管理 Store
 *
 * 设计说明：
 * - state：保存 token、用户信息 userInfo、角色 role
 * - getters：提供是否已登录、是否管理员的便捷判断
 * - actions：封装登录、注册、退出登录、获取个人信息等异步操作
 *
 * 注意：
 * - 这里默认接口路径为示例路径，请根据实际后端接口调整
 *   - 登录：POST /auth/login
 *   - 注册：POST /auth/register
 *   - 获取个人信息：GET /auth/profile
 */
const TOKEN_KEY = 'token'; // 与 request.js 中保持一致的 token 存储 key

const useUserStore = defineStore('user', {
  /**
   * state：用于存放用户相关的状态
   *
   * - token：登录成功后服务器返回的凭证
   *   - 初始化时会从 localStorage 读取，实现简单的持久化
   * - userInfo：用户详细信息对象（如 id、用户名、邮箱等）
   * - role：角色标识（如 'admin'、'user' 等）
   */
  state: () => ({
    // 从 localStorage 中恢复 token，如果没有则为 '' 或 null
    token: window.localStorage.getItem(TOKEN_KEY) || '',
    userInfo: null,
    role: null,
  }),

  /**
   * getters：基于 state 派生出常用状态
   *
   * - isLoggedIn：是否已登录（简单通过是否存在 token 来判断）
   * - isAdmin：是否为管理员（通过 role === 'admin' 来判断）
   */
  getters: {
    // 是否已登录
    isLoggedIn(state) {
      return !!state.token;
    },
    // 是否管理员
    isAdmin(state) {
      return state.role === 'admin';
    },
  },

  /**
   * actions：包含对用户状态进行修改的同步/异步方法
   *
   * 统一使用 async/await，返回 Promise，方便组件中链式调用。
   */
  actions: {
    /**
     * 用户登录
     *
     * @param {Object} payload - 登录参数，如 { username, password }
     * @returns {Promise<any>} - 返回接口响应结果，方便调用方按需使用
     *
     * 预期后端返回结构示例（按你实际情况修改）：
     * {
     *   token: 'xxxxxx',
     *   user: { id: 1, name: '张三', ... },
     *   role: 'admin'
     * }
     */
    async login(payload) {
      // 发送登录请求
      const res = await request({
        url: '/auth/login', // 实际请求地址：http://localhost:3000/api/auth/login
        method: 'post',
        data: payload,
      });

      // 从响应中解构出 token、用户信息和角色（后端可能放在顶层或 user 内）
      const { token, user, role } = res || {};

      if (!token) {
        // 若后端没有返回 token，可根据需求抛出错误或提示
        throw new Error('登录失败：未获取到 token，请检查后端返回结构。');
      }

      // 更新 state 中的 token
      this.token = token;
      // 更新用户信息与角色（兼容 role 在 user 内的情况）
      this.userInfo = user || null;
      this.role = role ?? user?.role ?? null;

      // 将 token 持久化到 localStorage，方便刷新页面后仍保持登录状态
      window.localStorage.setItem(TOKEN_KEY, token);

      // 将接口完整返回结果传递给调用方
      return res;
    },

    /**
     * 用户注册
     *
     * @param {Object} payload - 注册参数，如 { username, password, ... }
     * @returns {Promise<any>} - 返回接口响应结果
     *
     * 说明：
     * - 有的项目注册成功后直接返回 token 并自动登录
     * - 有的项目只返回“注册成功”，需要跳转登录页
     * - 这里优先兼容“返回 token 自动登录”的情况
     */
    async register(payload) {
      const res = await request({
        url: '/auth/register', // 实际请求地址：http://localhost:3000/api/auth/register
        method: 'post',
        data: payload,
      });

      // 如果后端在注册成功后也返回了 token，则自动完成一次“登录”
      const { token, user, role } = res || {};

      if (token) {
        this.token = token;
        this.userInfo = user || null;
        this.role = role || null;
        window.localStorage.setItem(TOKEN_KEY, token);
      }

      return res;
    },

    /**
     * 退出登录
     *
     * - 清空 state 中的 token、userInfo、role
     * - 清除 localStorage 中的 token
     * - 如需要，可在此处额外调用后端的登出接口
     */
    logout() {
      // 可选：如果后端有登出接口，可以在这里调用
      // await request({ url: '/auth/logout', method: 'post' });

      // 清空本地状态
      this.token = '';
      this.userInfo = null;
      this.role = null;

      // 清除本地 token 持久化
      window.localStorage.removeItem(TOKEN_KEY);
    },

    /**
     * 获取当前用户的个人信息 / 权限信息
     *
     * 一般在：
     * - 页面初始化
     * - 刷新后重新拉取用户信息
     * 会调用该方法。
     *
     * @returns {Promise<any>} - 返回接口响应结果
     *
     * 预期后端返回结构示例（按你实际情况修改）：
     * {
     *   user: { id: 1, name: '张三', ... },
     *   role: 'admin'
     * }
     */
    async getProfile() {
      const res = await request({
        url: '/auth/profile', // 实际请求地址：http://localhost:3000/api/auth/profile
        method: 'get',
      });

      const { user, role } = res || {};

      // 更新本地用户信息与角色
      this.userInfo = user || null;
      this.role = role || null;

      return res;
    },
  },
});

// 默认导出：在组件中通过 useUserStore() 使用
export default useUserStore;

