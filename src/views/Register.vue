<template>
  <div class="register-page">
    <div class="register-card">
      <h2 class="register-title">注册账号</h2>

      <!--
        注册表单
        - 使用 Element Plus 的 el-form 做校验
        - 注册成功后：
          - 如果后端返回 token（Store 会自动保存），则按 redirect 或默认页跳转
          - 否则跳转到登录页
      -->
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="90px"
        status-icon
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" clearable />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" clearable />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="请再次输入密码"
            show-password
          />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            style="width: 100%"
            @click="handleRegister"
          >
            注册
          </el-button>
        </el-form-item>

        <div class="register-extra">
          已有账号？
          <el-link type="primary" @click="goLogin">去登录</el-link>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup>
/**
 * 注册页（/register）
 *
 * 关键点：
 * - 表单校验：必填 + 邮箱格式 + “两次密码一致”
 * - 调用 Pinia 的 userStore.register
 * - 注册成功后的跳转策略：
 *   - 若已登录（说明后端注册成功后返回了 token），则跳到 redirect 或 /reader/books
 *   - 否则跳到 /login
 */
import { reactive, ref, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import useUserStore from '../utils/user';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const loading = ref(false);
const formRef = ref(null);

const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
});

/**
 * 简单邮箱格式校验（新手够用）
 * - 与后端的邮箱校验保持“基本一致”的思路：不追求覆盖所有 RFC 边界
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * 自定义校验：确认密码必须与 password 一致
 * Element Plus 的校验器签名为 (rule, value, callback)
 */
function validateConfirmPassword(rule, value, callback) {
  if (!value) return callback(new Error('请再次输入密码'));
  if (value !== form.password) return callback(new Error('两次输入的密码不一致'));
  return callback();
}

/**
 * 自定义校验：邮箱不能为空且格式正确
 */
function validateEmail(rule, value, callback) {
  if (!value) return callback(new Error('请输入邮箱'));
  if (!isValidEmail(value)) return callback(new Error('邮箱格式不正确'));
  return callback();
}

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [{ validator: validateEmail, trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }],
};

async function handleRegister() {
  if (!formRef.value) return;

  formRef.value.validate(async (valid) => {
    if (!valid) return;

    loading.value = true;
    try {
      await userStore.register({
        username: form.username,
        email: form.email,
        password: form.password,
      });

      ElMessage.success('注册成功');

      const redirect = route.query.redirect || '/reader/books';

      // 等待 Store 状态可能的更新（兼容“注册直接登录”的后端）
      await nextTick();

      if (userStore.isLoggedIn) {
        await router.push(redirect);
      } else {
        await router.push('/login');
      }
    } catch (error) {
      ElMessage.error(
        error?.response?.data?.message || error?.message || '注册失败，请稍后重试'
      );
    } finally {
      loading.value = false;
    }
  });
}

function goLogin() {
  router.push('/login');
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e8f5e9, #e3f2fd);
}

.register-card {
  width: 420px;
  padding: 32px 28px 24px;
  border-radius: 12px;
  background-color: #fff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
}

.register-title {
  margin-bottom: 24px;
  text-align: center;
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.register-extra {
  margin-top: -8px;
  text-align: right;
  font-size: 13px;
  color: #666;
}
</style>

