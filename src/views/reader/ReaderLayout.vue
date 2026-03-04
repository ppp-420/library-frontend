<template>
  <!--
    读者端布局（ReaderLayout）

    作用：
    - 作为 /reader 的“父路由组件”
    - 负责提供统一的页面框架（顶部导航 + 内容区）
    - 子页面通过 <router-view /> 渲染：
      - /reader/books      -> BookList
      - /reader/books/:id  -> BookDetail
      - /reader/profile    -> Profile

    重要：
    - 只要该组件里有 <router-view />，子路由页面才能显示出来
  -->
  <el-container class="reader-layout">
    <!-- 顶部栏 -->
    <el-header class="reader-header">
      <div class="header-left">
        <span class="brand">读者端</span>
        <el-menu
          mode="horizontal"
          :default-active="activeMenu"
          class="top-menu"
          @select="onSelectMenu"
        >
          <el-menu-item index="/reader/books">图书</el-menu-item>
          <el-menu-item index="/reader/profile">个人中心</el-menu-item>
        </el-menu>
      </div>

      <div class="header-right">
        <el-tag v-if="userStore.role" size="small" effect="plain">
          角色：{{ userStore.role }}
        </el-tag>
        <el-button size="small" type="danger" plain @click="logout">
          退出登录
        </el-button>
      </div>
    </el-header>

    <!-- 主内容区：渲染子路由页面 -->
    <el-main class="reader-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
  </el-container>
</template>

<script setup>
/**
 * ReaderLayout（读者端布局）
 *
 * 这里做的事情很少，但非常关键：
 * - 用一个公共的 UI 框架包住所有 /reader/** 页面
 * - 提供顶部导航，方便读者在“图书列表 / 个人中心”之间切换
 * - 提供退出登录按钮
 *
 * 为什么用布局？
 * - 以后你想统一加：面包屑、全局搜索、公告栏、统一背景等，都只需要改这一处
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import useUserStore from '../../utils/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

/**
 * 顶部菜单高亮
 *
 * - 我们希望：当你在 /reader/books/:id（详情页）时，
 *   顶部依然高亮“图书”菜单
 */
const activeMenu = computed(() => {
  if (route.path.startsWith('/reader/books')) return '/reader/books';
  if (route.path.startsWith('/reader/profile')) return '/reader/profile';
  return '/reader/books';
});

/** 点击顶部菜单跳转 */
function onSelectMenu(path) {
  router.push(path);
}

/** 退出登录并回到登录页 */
function logout() {
  userStore.logout();
  router.push('/login');
}
</script>

<style scoped>
.reader-layout {
  min-height: 100vh;
  background: #f5f7fa;
}

.reader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
}

.top-menu {
  border-bottom: none;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reader-main {
  padding: 0;
}

/* 路由切换过渡动画（和 AdminLayout 一致风格） */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

