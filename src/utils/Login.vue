<template>
  <div class="login-page">
    <!-- 居中容器 -->
    <div class="login-card">
      <h2 class="login-title">图书管理系统登录</h2>

      <!-- 登录表单 -->
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="80px"
        status-icon
      >
        <!-- 用户名 -->
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            clearable
          />
        </el-form-item>

        <!-- 密码 -->
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>

        <!-- 按钮区域 -->
        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            style="width: 100%"
            @click="handleLogin"
          >
            登录
          </el-button>
        </el-form-item>

        <!-- 注册链接 -->
        <div class="login-extra">
          还没有账号？
          <el-link type="primary" @click="goRegister">
            去注册
          </el-link>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup>
// 引入 Vue 相关 API
import { reactive, ref, nextTick } from 'vue';
// 引入路由实例，用于登录成功后的页面跳转
import { useRoute, useRouter } from 'vue-router';
// 引入 Element Plus 的消息提示
import { ElMessage } from 'element-plus';
// 引入用户 Store，用于调用登录逻辑
import useUserStore from './user';

/**
 * 表单数据
 *
 * - username：用户名
 * - password：密码
 */
const form = reactive({
  username: '',
  password: '',
});

/**
 * Element Plus 表单校验规则
 *
 * 要求：
 * - 用户名必填
 * - 密码必填
 */
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
  ],
};

// 表单引用，用于调用 validate 方法
const formRef = ref(null);

// 登录按钮 loading 状态
const loading = ref(false);

// 路由对象：用于获取 redirect 参数
const route = useRoute();
// 路由实例：用于导航跳转
const router = useRouter();

// 用户 Store 实例
const userStore = useUserStore();

/**
 * 处理登录逻辑
 *
 * 步骤：
 * 1. 先进行表单校验（非空）
 * 2. 校验通过后调用 userStore.login
 * 3. 登录成功：
 *    - userStore 内部已保存 token 到 state 和 localStorage
 *    - 根据 redirect 参数或默认页面进行跳转
 * 4. 登录失败：
 *    - 捕获异常并通过 ElMessage 做错误提示
 */
const handleLogin = () => {
  if (!formRef.value) return;

  // 调用 Element Plus 的表单校验
  formRef.value.validate(async (valid) => {
    if (!valid) return;

    loading.value = true;
    try {
      // 调用 Pinia 中的登录方法
      await userStore.login({
        username: form.username,
        password: form.password,
      });

      ElMessage.success('登录成功');

      // 登录成功后，优先跳转到 redirect 指定的地址
      // 如：/login?redirect=/admin/books
      const redirect = route.query.redirect || '/reader/books';

      // 等待 Pinia 状态更新后再跳转，避免路由守卫读取到旧状态
      await nextTick();

      // 使用 await 确保跳转完成；若路由跳转失败则用 location 兜底
      try {
        await router.push(redirect);
      } catch (navErr) {
        console.warn('路由跳转失败，使用 location 兜底:', navErr);
        window.location.href = redirect;
      }
    } catch (error) {
      // 统一错误提示（可根据后端返回结构自定义）
      ElMessage.error(
        error?.response?.data?.message ||
          error?.message ||
          '登录失败，请稍后重试'
      );
    } finally {
      loading.value = false;
    }
  });
};

/**
 * 跳转到注册页面
 *
 * - 使用编程式导航跳转到 /register
 */
const goRegister = () => {
  router.push('/register');
};
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e3f2fd, #f3e5f5);
}

.login-card {
  width: 380px;
  padding: 32px 28px 24px;
  border-radius: 12px;
  background-color: #fff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
}

.login-title {
  margin-bottom: 24px;
  text-align: center;
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.login-extra {
  margin-top: -8px;
  text-align: right;
  font-size: 13px;
  color: #666;
}
</style>

