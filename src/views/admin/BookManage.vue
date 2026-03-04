<template>
  <div class="admin-book-page">
    <!-- ==================== 顶部：搜索 + 新增按钮 ==================== -->
    <div class="toolbar">
      <!-- 搜索框：按书名 / 作者 / ISBN 模糊搜索 -->
      <el-input
        v-model="searchKeyword"
        placeholder="请输入书名、作者或 ISBN 搜索"
        clearable
        class="toolbar-search"
        @clear="handleSearch"
        @keyup.enter="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
        <template #append>
          <el-button :icon="Search" @click="handleSearch" />
        </template>
      </el-input>

      <!-- 新增图书按钮 -->
      <el-button type="primary" :icon="Plus" @click="openCreateDialog">
        新增图书
      </el-button>
    </div>

    <!-- ==================== 图书表格 ==================== -->
    <el-card>
      <el-table
        :data="tableData"
        border
        style="width: 100%"
        v-loading="loading"
      >
        <!-- 封面缩略图 -->
        <el-table-column label="封面" width="90">
          <template #default="{ row }">
            <el-image
              v-if="row.cover_url"
              :src="fullCoverUrl(row.cover_url)"
              :preview-src-list="[fullCoverUrl(row.cover_url)]"
              fit="cover"
              class="cover-thumb"
            >
              <template #error>
                <div class="cover-placeholder">无图</div>
              </template>
            </el-image>
            <div v-else class="cover-placeholder">无图</div>
          </template>
        </el-table-column>

        <!-- 书名 -->
        <el-table-column prop="title" label="书名" min-width="160" />
        <!-- 作者 -->
        <el-table-column prop="author" label="作者" min-width="120" />
        <!-- ISBN -->
        <el-table-column prop="isbn" label="ISBN" min-width="140" />

        <!-- 馆藏数量 -->
        <el-table-column label="馆藏数量" width="110">
          <template #default="{ row }">
            {{ row.total_copies ?? 0 }}
          </template>
        </el-table-column>

        <!-- 可借数量（后端详情接口会给 availableCount，这里先简单展示 total_copies，方便你后续扩展） -->
        <el-table-column label="可借数量" width="110">
          <template #default="{ row }">
            {{ row.availableCount ?? row.available_count ?? row.total_copies ?? 0 }}
          </template>
        </el-table-column>

        <!-- 操作列：编辑 / 删除 -->
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[5, 10, 20, 50]"
          background
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- ==================== 新增 / 编辑弹窗 ==================== -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑图书' : '新增图书'"
      width="600px"
      destroy-on-close
    >
      <!--
        这里使用最常见的 Element Plus 表单写法：
        - el-form：表单容器
        - el-form-item：每一行表单项
        - :rules：简单必填校验
      -->
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="90px"
      >
        <el-form-item label="书名" prop="title">
          <el-input v-model="form.title" placeholder="请输入书名" />
        </el-form-item>

        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" placeholder="请输入作者" />
        </el-form-item>

        <el-form-item label="ISBN" prop="isbn">
          <el-input v-model="form.isbn" placeholder="请输入 ISBN" />
        </el-form-item>

        <el-form-item label="总册数" prop="totalCopies">
          <el-input-number
            v-model="form.totalCopies"
            :min="1"
            :max="9999"
            controls-position="right"
            style="width: 180px"
          />
        </el-form-item>

        <!-- 简介 -->
        <el-form-item label="简介">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入图书简介（可选）"
          />
        </el-form-item>

        <!-- 封面上传：为了简单，示例中只在“新增”时真正上传；编辑时仅预览已有封面。 -->
        <el-form-item label="封面">
          <div class="upload-wrapper">
            <el-upload
              v-if="!isEdit"
              class="cover-uploader"
              :show-file-list="false"
              :http-request="handleUploadRequest"
              :before-upload="beforeUpload"
              accept="image/*"
            >
              <img
                v-if="form.coverPreview"
                :src="form.coverPreview"
                class="cover-preview"
              />
              <div v-else class="upload-placeholder">
                <el-icon class="upload-icon"><Picture /></el-icon>
                <span>点击上传封面</span>
              </div>
            </el-upload>

            <!-- 编辑模式：只展示当前封面预览，简化后端逻辑 -->
            <div v-else class="edit-cover-preview">
              <img
                v-if="form.coverPreview"
                :src="form.coverPreview"
                class="cover-preview"
              />
              <span v-else class="cover-placeholder">暂无封面</span>
              <div class="edit-cover-tip">
                （示例中编辑暂不修改封面，需要时可在后端 PUT /books/:id 中增加上传支持）
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitForm">
            确 定
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * 管理员 - 图书管理页面
 *
 * 功能点（尽量用最简单的实现方式）：
 * 1. 顶部搜索 + 新增按钮
 * 2. 中间表格 + 分页
 * 3. 新增 / 编辑弹窗，带简单表单校验
 * 4. 新增时支持上传封面图片并预览（使用 FormData + ElUpload）
 * 5. 删除图书带二次确认
 *
 * 接口约定（结合后端 book.js）：
 * - 获取列表：GET    /api/books       ?page=1&limit=10&search=xxx
 * - 新增图书：POST   /api/books       (multipart/form-data，字段名 cover)
 * - 编辑图书：PUT    /api/books/:id   (JSON，仅文字字段)
 * - 删除图书：DELETE /api/books/:id
 */

import { ref, reactive, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus, Picture } from '@element-plus/icons-vue';
import request from '../../utils/request';

// ==================== 列表相关状态 ====================

/** 搜索关键字 */
const searchKeyword = ref('');
/** 表格数据 */
const tableData = ref([]);
/** 是否加载中 */
const loading = ref(false);
/** 当前页码 */
const page = ref(1);
/** 每页条数 */
const pageSize = ref(10);
/** 总条数 */
const total = ref(0);

// ==================== 弹窗 / 表单状态 ====================

/** 弹窗是否显示 */
const dialogVisible = ref(false);
/** 是否为编辑模式（true=编辑，false=新增） */
const isEdit = ref(false);
/** 当前正在编辑的图书 ID（编辑模式用） */
const currentId = ref(null);

/** 表单引用，用于调用 validate */
const formRef = ref(null);

/**
 * 表单数据
 * 为了简单起见，这里只包含最常用的几个字段：
 * - title：书名
 * - author：作者
 * - isbn：ISBN
 * - totalCopies：总册数
 * - description：简介
 * - coverFile：上传的封面文件（仅新增时用）
 * - coverPreview：封面预览地址（新增：本地预览；编辑：拼接后的网络地址）
 */
const form = reactive({
  title: '',
  author: '',
  isbn: '',
  totalCopies: 1,
  description: '',
  coverFile: null,
  coverPreview: '',
});

/** 表单校验规则（只做最基本的必填校验） */
const rules = {
  title: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  isbn: [{ required: true, message: '请输入 ISBN', trigger: 'blur' }],
  totalCopies: [
    {
      required: true,
      message: '请输入总册数',
      trigger: 'change',
    },
  ],
};

/** 提交按钮 loading 状态 */
const submitLoading = ref(false);

// ==================== 工具方法 ====================

/** 重置表单数据到初始状态 */
function resetForm() {
  form.title = '';
  form.author = '';
  form.isbn = '';
  form.totalCopies = 1;
  form.description = '';
  form.coverFile = null;
  form.coverPreview = '';
  currentId.value = null;
  // 清理表单校验提示
  formRef.value?.clearValidate();
}

/** 将后端返回的 cover_url 转成完整可访问地址 */
function fullCoverUrl(coverUrl) {
  // 后端返回的路径类似 /uploads/xxx.jpg，这里简单拼上后端基础地址
  if (!coverUrl) return '';
  if (coverUrl.startsWith('http')) return coverUrl;
  return `http://localhost:3000${coverUrl}`;
}

// ==================== 列表 & 分页 ====================

/** 拉取列表数据 */
async function fetchList() {
  loading.value = true;
  try {
    const res = await request({
      url: '/books',
      method: 'get',
      params: {
        page: page.value,
        limit: pageSize.value,
        // 后端 book.js 使用 search 参数做模糊查询
        search: searchKeyword.value || undefined,
      },
    });

    tableData.value = res?.data ?? [];
    total.value = res?.pagination?.total ?? 0;
  } catch (err) {
    console.error('获取图书列表失败:', err);
    ElMessage.error(err?.message || '获取图书列表失败');
  } finally {
    loading.value = false;
  }
}

/** 搜索：重置到第一页再拉取 */
function handleSearch() {
  page.value = 1;
  fetchList();
}

/** 分页尺寸变化 */
function handleSizeChange() {
  page.value = 1;
  fetchList();
}

/** 页码变化 */
function handlePageChange() {
  fetchList();
}

// ==================== 弹窗打开 ====================

/** 打开“新增图书”弹窗 */
function openCreateDialog() {
  isEdit.value = false;
  resetForm();
  dialogVisible.value = true;
}

/** 打开“编辑图书”弹窗 */
function openEditDialog(row) {
  isEdit.value = true;
  resetForm();
  currentId.value = row.id;

  // 将已有数据填充到表单
  form.title = row.title;
  form.author = row.author;
  form.isbn = row.isbn;
  form.totalCopies = row.total_copies ?? 1;
  form.description = row.description || '';
  form.coverPreview = row.cover_url ? fullCoverUrl(row.cover_url) : '';

  dialogVisible.value = true;
}

// ==================== 上传相关（新增时） ====================

/**
 * before-upload：在真正上传前做简单校验
 * 这里只在前端校验文件类型和大小，让新手更好理解。
 */
function beforeUpload(file) {
  const isImage = file.type.startsWith('image/');
  if (!isImage) {
    ElMessage.error('只能上传图片文件');
    return false;
  }
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB');
    return false;
  }

  // 生成本地预览地址（不上传到服务器，只用于 img 显示）
  form.coverPreview = URL.createObjectURL(file);
  form.coverFile = file;

  // 返回 false 表示“阻止 el-upload 自己上传”，我们会在提交表单时统一发送
  return false;
}

/**
 * http-request：这里我们不让 el-upload 真的去发请求，
 * 统一在 submitForm 里用 FormData 一起提交，所以只需要一个空实现。
 */
function handleUploadRequest() {
  // 什么都不做即可（Element Plus 要求必须提供一个函数）
}

// ==================== 提交新增 / 编辑 ====================

/** 提交表单（新增或编辑） */
function submitForm() {
  if (!formRef.value) return;

  formRef.value.validate(async (valid) => {
    if (!valid) return;

    submitLoading.value = true;
    try {
      if (isEdit.value && currentId.value != null) {
        // ========== 编辑：调用 PUT /books/:id，仅更新文字字段 ==========
        await request({
          url: `/books/${currentId.value}`,
          method: 'put',
          data: {
            title: form.title,
            author: form.author,
            isbn: form.isbn,
            totalCopies: form.totalCopies,
            description: form.description,
          },
        });
        ElMessage.success('更新成功');
      } else {
        // ========== 新增：使用 FormData 携带文字 + 文件 ==========
        const fd = new FormData();
        fd.append('title', form.title);
        fd.append('author', form.author);
        fd.append('isbn', form.isbn);
        fd.append('totalCopies', String(form.totalCopies));
        fd.append('description', form.description || '');
        // 封面文件是可选的
        if (form.coverFile) {
          fd.append('cover', form.coverFile);
        }

        await request({
          url: '/books',
          method: 'post',
          data: fd,
          // 重要：FormData 由浏览器自动设置 boundary，这里只需声明类型
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        ElMessage.success('新增成功');
      }

      dialogVisible.value = false;
      fetchList();
    } catch (err) {
      console.error('提交失败:', err);
      ElMessage.error(err?.response?.data?.message || err?.message || '提交失败，请稍后重试');
    } finally {
      submitLoading.value = false;
    }
  });
}

// ==================== 删除 ====================

/** 删除图书（软删除） */
function handleDelete(row) {
  ElMessageBox.confirm(
    `确定要删除《${row.title}》吗？此操作为软删除，可在数据库中恢复。`,
    '删除确认',
    {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
    }
  )
    .then(async () => {
      try {
        await request({
          url: `/books/${row.id}`,
          method: 'delete',
        });
        ElMessage.success('删除成功');
        fetchList();
      } catch (err) {
        console.error('删除失败:', err);
        ElMessage.error(err?.response?.data?.message || err?.message || '删除失败，请稍后重试');
      }
    })
    .catch(() => {
      // 用户点击了取消，无需处理
    });
}

// ==================== 初始化：进入页面时加载一次列表 ====================
fetchList();
</script>

<style scoped>
.admin-book-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 顶部工具栏：搜索 + 按钮 */
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.toolbar-search {
  max-width: 360px;
}

/* 封面缩略图样式 */
.cover-thumb {
  width: 56px;
  height: 72px;
  border-radius: 4px;
  object-fit: cover;
}

.cover-placeholder {
  width: 56px;
  height: 72px;
  border-radius: 4px;
  background: #f5f7fa;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 12px;
}

/* 分页区域 */
.pagination {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

/* 上传相关样式 */
.upload-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cover-uploader {
  width: 160px;
  height: 200px;
}

.upload-placeholder {
  width: 160px;
  height: 200px;
  border-radius: 4px;
  border: 1px dashed #d9d9d9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  cursor: pointer;
}

.upload-icon {
  font-size: 28px;
  margin-bottom: 8px;
}

.cover-preview {
  width: 160px;
  height: 200px;
  border-radius: 4px;
  object-fit: cover;
}

.edit-cover-preview {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.edit-cover-tip {
  font-size: 12px;
  color: #909399;
}
</style>

