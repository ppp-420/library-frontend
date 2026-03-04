<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>读者端：个人中心（占位页）</span>
          <el-button size="small" @click="goBooks">返回图书列表</el-button>
        </div>
      </template>

      <!--
        说明：
        - 这里用于验证 getProfile / role 是否能正常工作
        - 若你尚未实现后端 profile 接口，也不会影响路由测试
      -->
      <div class="row">是否登录：<b>{{ userStore.isLoggedIn ? '是' : '否' }}</b></div>
      <div class="row">当前角色：<b>{{ userStore.role ?? '（未设置）' }}</b></div>
      <div class="row">
        当前用户信息：
        <pre class="pre">{{ userStore.userInfo ?? '（未获取）' }}</pre>
      </div>

      <div class="actions">
        <el-button type="primary" @click="loadProfile">获取个人信息</el-button>
        <el-button type="danger" @click="handleLogout">退出登录</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import useUserStore from '../../utils/user';

const router = useRouter();
const userStore = useUserStore();

/**
 * 拉取个人信息
 */
const loadProfile = async () => {
  try {
    await userStore.getProfile();
    ElMessage.success('已更新个人信息');
  } catch (error) {
    ElMessage.error(
      error?.response?.data?.message || error?.message || '获取个人信息失败'
    );
  }
};

const handleLogout = () => {
  userStore.logout();
  router.push('/login');
};

const goBooks = () => {
  router.push('/reader/books');
};
</script>

<style scoped>
.page {
  padding: 16px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.row {
  margin: 8px 0;
}
.pre {
  background: #f7f7f7;
  padding: 8px;
  border-radius: 6px;
  overflow: auto;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
</style>

