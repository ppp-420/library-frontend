<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>图书详情</span>
          <el-button size="small" @click="goBack">返回列表</el-button>
        </div>
      </template>

      <!-- 加载中：骨架屏 -->
      <div v-if="loading" class="detail-skeleton">
        <el-skeleton :rows="12" animated />
      </div>

      <!-- 无数据 -->
      <el-empty v-else-if="!book" description="图书不存在或已被删除" />

      <!-- 主内容：左侧封面 + 右侧信息 -->
      <div v-else class="detail-body">
        <!-- 左侧：图书封面大图 -->
        <div class="cover-section">
          <div class="cover-wrapper">
            <img
              v-if="coverUrl"
              :src="coverUrl"
              :alt="book.title || book.name"
              class="cover-img"
              @error="showCoverPlaceholder = true"
            />
            <div v-else class="cover-placeholder">
              <el-icon :size="80"><Reading /></el-icon>
              <span>暂无封面</span>
            </div>
          </div>
        </div>

        <!-- 右侧：图书详细信息 -->
        <div class="info-section">
          <h1 class="book-title">{{ book.title || book.name || '未知书名' }}</h1>

          <!-- 基本信息 -->
          <div class="info-list">
            <div class="info-item">
              <span class="label">作者</span>
              <span class="value">{{ book.author || '未知' }}</span>
            </div>
            <div class="info-item">
              <span class="label">ISBN</span>
              <span class="value">{{ book.isbn || '暂无' }}</span>
            </div>
            <div class="info-item">
              <span class="label">出版社</span>
              <span class="value">{{ book.publisher || '暂无' }}</span>
            </div>
          </div>

          <!-- 馆藏 / 可借 / 预约 -->
          <div class="stats-row">
            <el-tag type="info">馆藏 {{ totalCount }} 本</el-tag>
            <el-tag type="success">可借 {{ availableCount }} 本</el-tag>
            <el-tag type="warning">预约 {{ reserveCount }} 人</el-tag>
          </div>

          <!-- 简介 -->
          <div v-if="book.description || book.intro" class="description">
            <h3>简介</h3>
            <p>{{ book.description || book.intro || '' }}</p>
          </div>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <!-- 可借数量 > 0：显示立即借阅 -->
            <el-button
              v-if="availableCount > 0"
              type="primary"
              size="large"
              :loading="borrowLoading"
              :disabled="hasBorrowed"
              @click="handleBorrow"
            >
              {{ hasBorrowed ? '您已借阅' : '立即借阅' }}
            </el-button>

            <!-- 可借数量 = 0：显示加入预约 -->
            <el-button
              v-else
              type="warning"
              size="large"
              :loading="reserveLoading"
              :disabled="hasBorrowed || hasReserved"
              @click="handleReserve"
            >
              {{ hasReserved ? '已预约' : '加入预约' }}
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
/**
 * 图书详情页面
 *
 * 功能说明：
 * - 左侧：图书封面大图
 * - 右侧：书名、作者、ISBN、出版社、简介、馆藏/可借/预约数量
 * - 可借 > 0：显示「立即借阅」；可借 = 0：显示「加入预约」
 * - 用户已借阅时按钮禁用
 * - 根据路由 id 调用 GET /api/books/:id 获取详情
 * - 借阅调用 POST /api/borrow，预约调用 POST /api/reserve
 * - 操作成功后刷新详情数据
 */

import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Reading } from '@element-plus/icons-vue';
import request from '../../utils/request';

// ==================== 路由 ====================
const route = useRoute();
const router = useRouter();

// ==================== 响应式数据 ====================

/** 当前图书 ID（从路由参数获取） */
const bookId = computed(() => route.params.id);

/** 图书详情数据 */
const book = ref(null);

/** 加载状态 */
const loading = ref(false);

/** 借阅按钮 loading */
const borrowLoading = ref(false);

/** 预约按钮 loading */
const reserveLoading = ref(false);

/** 封面加载失败时显示占位 */
const showCoverPlaceholder = ref(false);

// ==================== 计算属性 ====================

/**
 * 封面 URL
 * 兼容 cover、coverUrl、image、img 等字段
 */
const coverUrl = computed(() => {
  if (!book.value || showCoverPlaceholder.value) return '';
  return book.value.cover || book.value.coverUrl || book.value.image || book.value.img || '';
});

/**
 * 馆藏总数量
 * 兼容 total、totalCount、stock、quantity 等字段
 */
const totalCount = computed(() => {
  if (!book.value) return 0;
  const v = book.value.total ?? book.value.totalCount ?? book.value.stock ?? book.value.quantity ?? 0;
  return Number(v) || 0;
});

/**
 * 可借数量
 * 兼容 available、availableCount、availableCount 等字段
 */
const availableCount = computed(() => {
  if (!book.value) return 0;
  const v = book.value.available ?? book.value.availableCount ?? book.value.available_count ?? 0;
  return Number(v) ?? totalCount.value;
});

/**
 * 预约人数
 * 兼容 reserveCount、reserve_count、reservedCount 等字段
 */
const reserveCount = computed(() => {
  if (!book.value) return 0;
  const v = book.value.reserveCount ?? book.value.reserve_count ?? book.value.reservedCount ?? 0;
  return Number(v) || 0;
});

/**
 * 当前用户是否已借阅本书
 * 后端详情接口可返回 hasBorrowed、isBorrowedByMe、borrowed 等字段
 */
const hasBorrowed = computed(() => {
  if (!book.value) return false;
  return !!(book.value.hasBorrowed ?? book.value.isBorrowedByMe ?? book.value.borrowed ?? false);
});

/**
 * 当前用户是否已预约本书
 * 后端详情接口可返回 hasReserved、isReservedByMe、reserved 等字段
 */
const hasReserved = computed(() => {
  if (!book.value) return false;
  return !!(book.value.hasReserved ?? book.value.isReservedByMe ?? book.value.reserved ?? false);
});

// ==================== 方法 ====================

/**
 * 根据路由 id 获取图书详情
 * 请求：GET /api/books/:id
 */
async function fetchDetail() {
  if (!bookId.value) return;

  loading.value = true;
  book.value = null;
  showCoverPlaceholder.value = false;

  try {
    const res = await request({
      url: `/books/${bookId.value}`,
      method: 'get',
    });

    // 兼容直接返回对象或 { data: {...} } 格式
    book.value = res?.data ?? res ?? null;
  } catch (err) {
    console.error('获取图书详情失败:', err);
    book.value = null;
    ElMessage.error('获取图书详情失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

/**
 * 点击「立即借阅」
 * 请求：POST /api/borrow
 * 成功后刷新详情
 */
async function handleBorrow() {
  if (hasBorrowed.value || availableCount.value <= 0) return;

  borrowLoading.value = true;
  try {
    await request({
      url: '/borrow',
      method: 'post',
      data: {
        bookId: bookId.value,
        // 部分后端可能需要 book_id、userId 等，按实际接口调整
      },
    });

    ElMessage.success('借阅成功');
    await fetchDetail(); // 操作后刷新数据
  } catch (err) {
    console.error('借阅失败:', err);
    ElMessage.error(err?.response?.data?.message || err?.message || '借阅失败，请稍后重试');
  } finally {
    borrowLoading.value = false;
  }
}

/**
 * 点击「加入预约」
 * 请求：POST /api/reserve
 * 成功后刷新详情
 */
async function handleReserve() {
  if (hasReserved.value || hasBorrowed.value) return;

  reserveLoading.value = true;
  try {
    await request({
      url: '/reserve',
      method: 'post',
      data: {
        bookId: bookId.value,
        // 部分后端可能需要 book_id、userId 等，按实际接口调整
      },
    });

    ElMessage.success('预约成功');
    await fetchDetail(); // 操作后刷新数据
  } catch (err) {
    console.error('预约失败:', err);
    ElMessage.error(err?.response?.data?.message || err?.message || '预约失败，请稍后重试');
  } finally {
    reserveLoading.value = false;
  }
}

/**
 * 返回图书列表
 */
function goBack() {
  router.push('/reader/books');
}

// ==================== 生命周期与监听 ====================

onMounted(() => {
  fetchDetail();
});

// 路由 id 变化时重新拉取详情（例如从详情 A 跳转到详情 B）
watch(bookId, (newId) => {
  if (newId) {
    fetchDetail();
  } else {
    book.value = null;
  }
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
}

/* 骨架屏 */
.detail-skeleton {
  min-height: 400px;
  padding: 24px;
}

/* 主内容布局：左侧封面 + 右侧信息 */
.detail-body {
  display: flex;
  gap: 40px;
  align-items: flex-start;
}

/* 左侧封面 */
.cover-section {
  flex-shrink: 0;
}

.cover-wrapper {
  width: 240px;
  aspect-ratio: 200 / 280;
  border-radius: 8px;
  overflow: hidden;
  background: #f5f7fa;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 14px;
}

.cover-placeholder .el-icon {
  margin-bottom: 12px;
}

/* 右侧信息 */
.info-section {
  flex: 1;
  min-width: 0;
}

.book-title {
  margin: 0 0 24px 0;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

/* 基本信息列表 */
.info-list {
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  align-items: baseline;
  margin-bottom: 12px;
  font-size: 14px;
}

.info-item .label {
  width: 80px;
  flex-shrink: 0;
  color: #909399;
}

.info-item .value {
  color: #303133;
}

/* 馆藏/可借/预约标签 */
.stats-row {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

/* 简介 */
.description {
  margin-bottom: 28px;
}

.description h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.description p {
  margin: 0;
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
}

/* 操作按钮 */
.action-buttons {
  margin-top: 24px;
}

/* 响应式：小屏时改为上下布局 */
@media (max-width: 768px) {
  .detail-body {
    flex-direction: column;
    align-items: center;
  }

  .cover-wrapper {
    width: 200px;
  }

  .info-section {
    width: 100%;
  }
}
</style>
