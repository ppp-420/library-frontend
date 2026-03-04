<template>
  <!--
    404 页面（/404）

    什么时候会显示？
    - 用户访问了一个不存在的地址（由路由兜底规则重定向到 /404）
    - 用户已登录但没有权限访问某个页面（路由守卫会跳到 /404）
  -->
  <div class="notfound">
    <el-result
      icon="warning"
      title="404"
      sub-title="页面不存在，或你没有权限访问该页面"
    >
      <template #extra>
        <el-space wrap>
          <el-button type="primary" @click="goHome">
            回到首页
          </el-button>
          <el-button @click="goLogin">
            去登录
          </el-button>
        </el-space>
      </template>
    </el-result>
  </div>
</template>

<script setup>
/**
 * NotFound（404 页面）
 *
 * 跳转策略：
 * - 已登录：优先回到读者端首页 /reader/books
 * - 未登录：回到登录页 /login
 */
import { useRouter } from 'vue-router';
import useUserStore from '../utils/user';

const router = useRouter();
const userStore = useUserStore();

function goHome() {
  if (userStore.isLoggedIn) {
    router.push('/reader/books');
  } else {
    router.push('/login');
  }
}

function goLogin() {
  router.push('/login');
}
</script>

<style scoped>
.notfound {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  padding: 16px;
}
</style>

