// 引入 axios
import axios from 'axios';

/**
 * 创建一个 axios 实例
 * 这样做的好处是：
 * - 可以为该实例单独配置 baseURL、超时时间等
 * - 不会污染全局的 axios 默认配置
 */
const service = axios.create({
  // 基础请求前缀
  // 之后所有通过该实例发出的请求，都会自动在 URL 前面加上这个前缀
  baseURL: 'http://localhost:3000/api',
  // 可选：设置请求超时时间（毫秒）
  timeout: 10000,
});

/**
 * 请求拦截器
 *
 * 在请求发送到服务器之前做统一处理：
 * - 自动从 localStorage 中读取 token
 * - 如果存在 token，则放到请求头（Authorization）中
 */
service.interceptors.request.use(
  (config) => {
    // 从 localStorage 中获取 token（按项目实际 key 名称修改）
    const token = window.localStorage.getItem('token');

    if (token) {
      // 常见做法：使用 Bearer Token 规范
      // 后端也需要配合从该字段中读取 token
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 返回配置对象，继续发送请求
    return config;
  },
  (error) => {
    // 请求发送前的错误，一般是配置错误，直接拒绝 Promise
    return Promise.reject(error);
  }
);

/**
 * 响应拦截器
 *
 * 在收到服务器响应后做统一处理：
 * - 判断状态码
 * - 统一处理错误
 * - 发现 401 未授权时，跳转到登录页
 */
service.interceptors.response.use(
  (response) => {
    // 一般情况下，接口真正的数据在 response.data 中
    // 这里直接返回 data，方便业务侧使用
    return response.data;
  },
  (error) => {
    // 如果服务器有响应（非网络错误）
    if (error.response) {
      const { status } = error.response;

      // 统一处理 401 未授权：一般是 token 失效或者未登录
      if (status === 401) {
        // 可按项目实际逻辑清除本地 token
        window.localStorage.removeItem('token');

        // 跳转到登录页面（按你的路由实际路径调整）
        // 这里使用 window.location.href 是最通用的方式
        window.location.href = '/login';
      }
    }

    /**
     * 无论是哪种错误，这里都返回一个被拒绝的 Promise，
     * 让调用方在 .catch 中统一处理错误提示等逻辑。
     */
    return Promise.reject(error);
  }
);

/**
 * 导出一个通用请求函数
 *
 * 使用方式示例：
 * request({
 *   url: '/books',
 *   method: 'get',
 *   params: { page: 1 },
 * });
 *
 * 由于 axios 本身就返回 Promise，
 * 这里直接返回 service(config)，满足「返回 Promise」的要求。
 *
 * @param {import('axios').AxiosRequestConfig} config - axios 请求配置对象
 * @returns {Promise<any>} - 返回一个 Promise，resolve 为响应数据，reject 为错误
 */
export default function request(config) {
  return service(config);
}

