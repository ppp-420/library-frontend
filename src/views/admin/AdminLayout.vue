<template>
  <!--
    管理员后台布局
    使用 Element Plus 的 el-container 系列组件实现经典的后台布局：
    - el-container：最外层容器
    - el-aside：左侧边栏（菜单）
    - el-container（竖向）：右侧区域
      - el-header：顶部栏（管理员信息、退出）
      - el-main：主内容区（路由视图）
  -->
  <el-container class="admin-layout">
    <!-- ==================== 左侧菜单 ==================== -->
    <el-aside
      :width="asideWidth"
      class="admin-aside"
      :class="{ 'aside-collapsed': isCollapsed }"
    >
      <!-- 折叠按钮：点击切换菜单展开/收起 -->
      <div class="aside-trigger" @click="toggleCollapse">
        <el-icon>
          <component :is="isCollapsed ? Expand : Fold" />
        </el-icon>
      </div>

      <!--
        el-menu：Element Plus 菜单组件
        - :default-active：当前选中的菜单项，绑定路由 path 实现高亮
        - :collapse：是否折叠（折叠时只显示图标）
        - router：开启路由模式，点击菜单项自动跳转
        - @select：菜单选中时触发（可选，这里用 router 模式已自动跳转）
      -->
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapsed"
        :collapse-transition="false"
        router
        class="admin-menu"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409eff"
      >
        <el-menu-item index="/admin/books">
          <el-icon><Reading /></el-icon>
          <template #title>图书管理</template>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <template #title>用户管理</template>
        </el-menu-item>
        <el-menu-item index="/admin/borrows">
          <el-icon><Notebook /></el-icon>
          <template #title>借阅管理</template>
        </el-menu-item>
        <el-menu-item index="/admin/fines">
          <el-icon><Money /></el-icon>
          <template #title>罚款管理</template>
        </el-menu-item>
        <el-menu-item index="/admin/statistics">
          <el-icon><DataAnalysis /></el-icon>
          <template #title>统计报表</template>
        </el-menu-item>
        <el-menu-item index="/admin/logs">
          <el-icon><Document /></el-icon>
          <template #title>日志查看</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- ==================== 右侧区域（顶部 + 主体） ==================== -->
    <el-container class="admin-main-wrapper" direction="vertical">
      <!-- ==================== 顶部栏 ==================== -->
      <el-header class="admin-header">
        <!-- 小屏折叠按钮：在 header 中也放一个，方便移动端操作 -->
        <div class="header-left">
          <el-button
            v-if="isMobile"
            :icon="isCollapsed ? Expand : Fold"
            circle
            text
            @click="toggleCollapse"
          />
          <span class="header-title">管理员后台</span>
        </div>

        <!-- 右上角：管理员信息 + 退出 -->
        <div class="header-right">
          <el-dropdown trigger="click" @command="handleUserCommand">
            <span class="user-info">
              <el-icon><Avatar /></el-icon>
              <span class="user-name">{{ userStore.userInfo?.username || '管理员' }}</span>
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- ==================== 主内容区：路由视图 ==================== -->
      <el-main class="admin-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
/**
 * 管理员后台布局组件
 *
 * 功能说明：
 * 1. 左侧可折叠菜单：支持展开/收起，小屏自动折叠
 * 2. 右上角：管理员信息下拉、退出登录
 * 3. 右侧主体：router-view 渲染子路由对应的页面
 * 4. 菜单选中高亮：通过 default-active 绑定当前路由
 * 5. 响应式：小屏幕时默认折叠，header 显示折叠按钮
 */

import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Expand,
  Fold,
  Reading,
  User,
  Notebook,
  Money,
  DataAnalysis,
  Document,
  Avatar,
  ArrowDown,
} from '@element-plus/icons-vue';
import useUserStore from '../../utils/user';

// ==================== 路由 ====================
const route = useRoute();
const router = useRouter();

// ==================== 用户状态 ====================
const userStore = useUserStore();

// ==================== 菜单折叠状态 ====================
/** 是否折叠（true=只显示图标，false=完整显示） */
const isCollapsed = ref(false);

/** 响应式断点：小于 768px 视为移动端 */
const MOBILE_BREAKPOINT = 768;

/** 是否为移动端/小屏 */
const isMobile = ref(false);

/** 侧边栏宽度：折叠时 64px，展开时 200px */
const asideWidth = computed(() => (isCollapsed.value ? '64px' : '200px'));

/**
 * 当前激活的菜单项（用于高亮）
 * 直接使用路由 path，确保选中状态与当前页面一致
 */
const activeMenu = computed(() => route.path);

// ==================== 方法 ====================

/** 切换菜单折叠/展开 */
function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value;
}

/**
 * 用户下拉菜单点击
 * @param {string} command - 'profile' | 'logout'
 */
function handleUserCommand(command) {
  if (command === 'profile') {
    router.push('/reader/profile');
  } else if (command === 'logout') {
    userStore.logout();
    router.push('/login');
  }
}

/** 监听窗口尺寸，小屏时自动折叠 */
function checkMobile() {
  isMobile.value = window.innerWidth < MOBILE_BREAKPOINT;
  if (isMobile.value) {
    isCollapsed.value = true;
  }
}

// ==================== 生命周期 ====================
onMounted(() => {
  checkMobile();
  window.addEventListener('resize', checkMobile);
});

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile);
});
</script>

<style scoped>
/* 最外层容器：撑满视口 */
.admin-layout {
  min-height: 100vh;
}

/* ==================== 左侧边栏 ==================== */
.admin-aside {
  background-color: #304156;
  transition: width 0.28s;
  overflow: hidden;
}

.aside-collapsed {
  width: 64px !important;
}

/* 折叠触发器：固定在侧边栏顶部 */
.aside-trigger {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #bfcbd9;
  font-size: 20px;
  transition: background 0.2s;
}

.aside-trigger:hover {
  background: rgba(0, 0, 0, 0.05);
}

/* 菜单：占满剩余高度，隐藏横向滚动条 */
.admin-menu {
  border-right: none;
  height: calc(100vh - 50px);
  overflow-x: hidden;
}

/* 菜单项图标与文字间距 */
.admin-menu .el-menu-item {
  min-width: 0;
}

/* ==================== 右侧主体区域 ==================== */
.admin-main-wrapper {
  flex: 1;
  overflow: hidden;
}

/* ==================== 顶部栏 ==================== */
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: #606266;
}

.user-info:hover {
  color: #409eff;
}

.user-name {
  font-size: 14px;
}

/* ==================== 主内容区 ==================== */
.admin-content {
  padding: 20px;
  background: #f0f2f5;
  overflow-y: auto;
}

/* 路由切换过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 小屏时 header 中的折叠按钮 */
@media (max-width: 768px) {
  .aside-trigger {
    display: none; /* 小屏时侧边栏可能被遮挡，用 header 按钮即可 */
  }
}
</style>
