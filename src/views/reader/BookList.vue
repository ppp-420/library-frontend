<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>图书列表</span>
          <div class="actions">
            <el-button size="small" @click="goProfile">个人中心</el-button>
            <el-button size="small" type="danger" @click="handleLogout">
              退出登录
            </el-button>
          </div>
        </div>
      </template>

      <!-- 顶部搜索框：支持按书名、作者、ISBN 搜索 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="请输入书名、作者或 ISBN 搜索"
          clearable
          class="search-input"
          @input="onSearchInput"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
          <template #append>
            <el-button :icon="Search" @click="handleSearch" />
          </template>
        </el-input>
      </div>

      <!-- 加载中：骨架屏 -->
      <div v-if="loading" class="book-grid">
        <div
          v-for="i in 8"
          :key="'skeleton-' + i"
          class="book-card-skeleton"
        >
          <el-skeleton :rows="5" animated />
        </div>
      </div>

      <!-- 图书卡片网格：一行 4 个 -->
      <div v-else class="book-grid">
        <div
          v-for="book in bookList"
          :key="book.id"
          class="book-card"
          @click="goDetail(book.id)"
        >
          <!-- 图书封面：无封面时显示默认图 -->
          <div class="book-cover">
            <img
              v-if="getBookCover(book)"
              :src="getBookCover(book)"
              :alt="book.title || book.name"
              @error="handleCoverError($event, book)"
            />
            <div v-else class="cover-placeholder">
              <el-icon :size="48"><Reading /></el-icon>
              <span>暂无封面</span>
            </div>
          </div>
          <!-- 图书信息 -->
          <div class="book-info">
            <div class="book-title" :title="book.title || book.name">
              {{ book.title || book.name || '未知书名' }}
            </div>
            <div class="book-author">
              作者：{{ book.author || '未知' }}
            </div>
            <div class="book-available">
              <el-tag type="success" size="small">
                可借 {{ getAvailableCount(book) }} 本
              </el-tag>
            </div>
          </div>
        </div>

        <!-- 无数据提示 -->
        <div v-if="!loading && bookList.length === 0" class="empty-state">
          <el-empty description="暂无图书数据" />
        </div>
      </div>

      <!-- 底部分页 -->
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[8, 12, 24, 48]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
/**
 * 图书列表页面
 *
 * 功能说明：
 * - 进入页面自动调用 /api/books 获取数据
 * - 顶部搜索框支持按书名、作者、ISBN 搜索，带防抖
 * - 图书卡片网格布局（一行 4 个）
 * - 底部分页切换
 * - 加载中显示骨架屏
 * - 点击卡片跳转到详情页
 */

import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Reading } from '@element-plus/icons-vue';
import request from '../../utils/request';
import useUserStore from '../../utils/user';

// ==================== 路由与状态 ====================
const router = useRouter();
const userStore = useUserStore();

// ==================== 响应式数据 ====================

/** 搜索关键词（绑定到输入框） */
const searchKeyword = ref('');

/** 实际用于请求的搜索词（防抖后的值） */
const searchKeywordDebounced = ref('');

/** 图书列表数据 */
const bookList = ref([]);

/** 加载状态，为 true 时显示骨架屏 */
const loading = ref(false);

/** 当前页码 */
const currentPage = ref(1);

/** 每页条数 */
const pageSize = ref(12);

/** 总条数 */
const total = ref(0);

/** 防抖定时器 ID */
let debounceTimer = null;

/** 默认封面占位图（简单的灰色背景，可替换为实际图片 URL） */
const DEFAULT_COVER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="280"%3E%3Crect fill="%23e4e7ed" width="200" height="280"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-size="14"%3E暂无封面%3C/text%3E%3C/svg%3E';

/** 记录封面加载失败的书籍 ID，避免重复尝试 */
const coverErrorIds = ref(new Set());

// ==================== 方法 ====================

/**
 * 获取图书封面 URL
 * 兼容多种后端字段：cover、coverUrl、image、img
 * @param {Object} book - 图书对象
 * @returns {string|null} 封面 URL 或 null
 */
function getBookCover(book) {
  if (!book) return null;
  const url = book.cover || book.coverUrl || book.image || book.img;
  if (coverErrorIds.value.has(book.id)) return null;
  return url || null;
}

/**
 * 封面加载失败时回调，标记该书籍无有效封面
 * @param {Event} e - 错误事件
 * @param {Object} book - 图书对象
 */
function handleCoverError(e, book) {
  if (book?.id) {
    // 重新赋值以触发 Vue 响应式更新（Set.add 不会触发）
    coverErrorIds.value = new Set([...coverErrorIds.value, book.id]);
  }
}

/**
 * 获取可借数量
 * 兼容多种后端字段：available、availableCount、stock、quantity
 * @param {Object} book - 图书对象
 * @returns {number}
 */
function getAvailableCount(book) {
  if (!book) return 0;
  const count =
    book.available ??
    book.availableCount ??
    book.stock ??
    book.quantity ??
    0;
  return Number(count) || 0;
}

/**
 * 搜索输入时的防抖处理
 * 用户停止输入 300ms 后才触发实际搜索
 */
function onSearchInput() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    searchKeywordDebounced.value = searchKeyword.value?.trim() ?? '';
    currentPage.value = 1; // 搜索时重置到第一页
    fetchBooks();
    debounceTimer = null;
  }, 300);
}

/**
 * 手动点击搜索按钮
 */
function handleSearch() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = null;
  searchKeywordDebounced.value = searchKeyword.value?.trim() ?? '';
  currentPage.value = 1;
  fetchBooks();
}

/**
 * 调用 /api/books 获取图书列表
 * 请求参数：page, pageSize, keyword（书名/作者/ISBN）
 */
async function fetchBooks() {
  loading.value = true;
  try {
    const res = await request({
      url: '/books',
      method: 'get',
      params: {
        page: currentPage.value,
        pageSize: pageSize.value,
        keyword: searchKeywordDebounced.value || undefined,
        // 部分后端可能使用不同参数名，可按实际 API 调整：
        // title, author, isbn, search, q 等
      },
    });

    // 兼容多种响应格式：{ data, total }、{ list, total }、{ books, total } 或直接数组
    const list = res?.data ?? res?.list ?? res?.books ?? (Array.isArray(res) ? res : []);
    const totalNum = res?.total ?? list?.length ?? 0;

    bookList.value = Array.isArray(list) ? list : [];
    total.value = Number(totalNum) || 0;
  } catch (err) {
    console.error('获取图书列表失败:', err);
    bookList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

/**
 * 分页：每页条数变化
 */
function handleSizeChange() {
  currentPage.value = 1;
  fetchBooks();
}

/**
 * 分页：页码变化
 */
function handlePageChange() {
  fetchBooks();
}

/**
 * 跳转到图书详情页
 * @param {number|string} id - 图书 ID
 */
function goDetail(id) {
  router.push(`/reader/books/${id}`);
}

/**
 * 跳转到个人中心
 */
function goProfile() {
  router.push('/reader/profile');
}

/**
 * 退出登录
 */
function handleLogout() {
  userStore.logout();
  router.push('/login');
}

// ==================== 生命周期 ====================

onMounted(() => {
  fetchBooks();
});
</script>

<style scoped>
.page {
  padding: 16px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.actions {
  display: flex;
  gap: 8px;
}

/* 搜索栏 */
.search-bar {
  margin-bottom: 20px;
}

.search-input {
  max-width: 400px;
}

/* 图书网格：一行 4 个（每项占 24/4 = 6 格） */
.book-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  min-height: 200px;
}

/* 图书卡片 */
.book-card {
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #ebeef5;
  transition: all 0.2s;
}

.book-card:hover {
  border-color: var(--el-color-primary);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.2);
  transform: translateY(-2px);
}

/* 封面区域 */
.book-cover {
  width: 100%;
  aspect-ratio: 200 / 280;
  background: #f5f7fa;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 12px;
}

.cover-placeholder .el-icon {
  margin-bottom: 8px;
}

/* 图书信息 */
.book-info {
  padding: 12px;
}

.book-title {
  font-weight: 600;
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 6px;
}

.book-author {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.book-available {
  font-size: 12px;
}

/* 骨架屏卡片 */
.book-card-skeleton {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  background: #fff;
}

.book-card-skeleton :deep(.el-skeleton__item) {
  background: linear-gradient(
    90deg,
    #f2f2f2 25%,
    #e6e6e6 37%,
    #f2f2f2 63%
  );
}

/* 空状态占满一行 */
.empty-state {
  grid-column: 1 / -1;
  padding: 40px 0;
}

/* 分页 */
.pagination-wrap {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}

/* 响应式：小屏幕时改为 2 列 */
@media (max-width: 992px) {
  .book-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .book-grid {
    grid-template-columns: 1fr;
  }
}
</style>
