<template>
  <div class="task-management-container">
    <!-- 顶部导航 -->
    <div class="task-header">
      <div class="header-left">
        <el-button text @click="router.back()">
          <el-icon :size="20"><ArrowLeft /></el-icon>
          {{ t('common.back') }}
        </el-button>
        <h1>{{ t('tasks.title') }}</h1>
      </div>
      <div class="header-actions">
        <el-input
          v-model="searchQuery"
          :placeholder="t('tasks.searchPlaceholder')"
          :prefix-icon="Search"
          clearable
          style="width: 250px"
        />
        <el-button type="primary" @click="showAddTaskDialog">
          <el-icon><Plus /></el-icon>
          {{ t('tasks.newTask') }}
        </el-button>
      </div>
    </div>

    <!-- 统计栏 -->
    <div class="task-content">
      <div class="quick-stats">
        <div class="stat-badge pending">
          <span class="stat-count">{{ taskStore.stats.pending }}</span>
          <span class="stat-text">{{ t('tasks.pending') }}</span>
        </div>
        <div class="stat-badge in-progress">
          <span class="stat-count">{{ taskStore.stats.inProgress }}</span>
          <span class="stat-text">{{ t('tasks.inProgress') }}</span>
        </div>
        <div class="stat-badge completed">
          <span class="stat-count">{{ taskStore.stats.completed }}</span>
          <span class="stat-text">{{ t('tasks.completed') }}</span>
        </div>
        <div class="stat-badge overdue" v-if="taskStore.stats.overdue > 0">
          <span class="stat-count">{{ taskStore.stats.overdue }}</span>
          <span class="stat-text">{{ t('tasks.overdue') }}</span>
        </div>
      </div>

      <!-- 看板视图 -->
      <div class="kanban-board">
        <!-- 待办列 -->
        <div class="kanban-column pending-column">
          <div class="column-header">
            <div class="column-title">
              <el-icon><Clock /></el-icon>
              <span>{{ t('tasks.pending') }}</span>
              <span class="column-count">{{ pendingTasks.length }}</span>
            </div>
            <el-button
              text
              type="primary"
              size="small"
              @click="quickAddTask('Pending')"
            >
              <el-icon><Plus /></el-icon>
            </el-button>
          </div>
          <div class="column-body">
            <div
              v-for="task in pendingTasks"
              :key="task.id"
              class="task-card"
              :class="{ 'is-overdue': isOverdue(task) }"
              @click="viewTask(task)"
            >
              <div class="task-card-header">
                <el-tag
                  v-if="task.priority === 'High'"
                  type="danger"
                  size="small"
                  effect="dark"
                >
                  {{ t('tasks.priority.high') }}
                </el-tag>
                <el-tag
                  v-else-if="task.priority === 'Medium'"
                  type="warning"
                  size="small"
                >
                  {{ t('tasks.priority.medium') }}
                </el-tag>
                <el-tag v-else type="info" size="small">{{ t('tasks.priority.low') }}</el-tag>
              </div>
              <div class="task-card-title">{{ task.title }}</div>
              <div v-if="task.description" class="task-card-desc">
                {{ task.description }}
              </div>
              <div class="task-card-footer">
                <span class="task-deadline" :class="{ 'is-overdue': isOverdue(task) }">
                  <el-icon><Calendar /></el-icon>
                  {{ formatDeadline(task.deadline) }}
                </span>
                <div class="task-card-actions">
                  <el-button
                    text
                    size="small"
                    @click.stop="startTask(task)"
                  >
                    开始
                  </el-button>
                </div>
              </div>
            </div>
            <el-empty
              v-if="pendingTasks.length === 0"
              description="暂无待办任务"
              :image-size="100"
            />
          </div>
        </div>

        <!-- 进行中列 -->
        <div class="kanban-column in-progress-column">
          <div class="column-header">
            <div class="column-title">
              <el-icon><Loading /></el-icon>
              <span>进行中</span>
              <span class="column-count">{{ inProgressTasks.length }}</span>
            </div>
            <el-button
              text
              type="primary"
              size="small"
              @click="quickAddTask('InProgress')"
            >
              <el-icon><Plus /></el-icon>
            </el-button>
          </div>
          <div class="column-body">
            <div
              v-for="task in inProgressTasks"
              :key="task.id"
              class="task-card"
              :class="{ 'is-overdue': isOverdue(task) }"
              @click="viewTask(task)"
            >
              <div class="task-card-header">
                <el-tag
                  v-if="task.priority === 'High'"
                  type="danger"
                  size="small"
                  effect="dark"
                >
                  {{ t('tasks.priority.high') }}
                </el-tag>
                <el-tag
                  v-else-if="task.priority === 'Medium'"
                  type="warning"
                  size="small"
                >
                  {{ t('tasks.priority.medium') }}
                </el-tag>
                <el-tag v-else type="info" size="small">{{ t('tasks.priority.low') }}</el-tag>
              </div>
              <div class="task-card-title">{{ task.title }}</div>
              <div v-if="task.description" class="task-card-desc">
                {{ task.description }}
              </div>
              <div class="task-card-footer">
                <span class="task-deadline" :class="{ 'is-overdue': isOverdue(task) }">
                  <el-icon><Calendar /></el-icon>
                  {{ formatDeadline(task.deadline) }}
                </span>
                <div class="task-card-actions">
                  <el-button
                    text
                    type="success"
                    size="small"
                    @click.stop="completeTask(task)"
                  >
                    完成
                  </el-button>
                </div>
              </div>
            </div>
            <el-empty
              v-if="inProgressTasks.length === 0"
              description="暂无进行中任务"
              :image-size="100"
            />
          </div>
        </div>

        <!-- 已完成列 -->
        <div class="kanban-column completed-column">
          <div class="column-header">
            <div class="column-title">
              <el-icon><Select /></el-icon>
              <span>已完成</span>
              <span class="column-count">{{ completedTasks.length }}</span>
            </div>
            <el-button
              v-if="completedTasks.length > 0"
              text
              type="danger"
              size="small"
              @click="clearCompletedTasks"
            >
              清空
            </el-button>
          </div>
          <div class="column-body">
            <div
              v-for="task in completedTasks"
              :key="task.id"
              class="task-card completed"
              @click="viewTask(task)"
            >
              <div class="task-card-header">
                <el-tag type="success" size="small">已完成</el-tag>
              </div>
              <div class="task-card-title">{{ task.title }}</div>
              <div v-if="task.description" class="task-card-desc">
                {{ task.description }}
              </div>
              <div class="task-card-footer">
                <span class="task-completed-time">
                  <el-icon><Check /></el-icon>
                  {{ formatCompletedTime(task.completed_at) }}
                </span>
              </div>
            </div>
            <el-empty
              v-if="completedTasks.length === 0"
              description="暂无已完成任务"
              :image-size="100"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 新建/编辑任务对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
      @close="isSaving = false"
    >
      <el-form :model="taskForm" label-width="100px">
        <el-form-item label="任务标题" required>
          <el-input
            v-model="taskForm.title"
            placeholder="请输入任务标题"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="任务描述">
          <el-input
            v-model="taskForm.description"
            type="textarea"
            :rows="4"
            placeholder="请输入任务描述（可选）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="截止时间" required>
          <el-date-picker
            v-model="taskForm.deadline"
            type="datetime"
            placeholder="选择截止时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DDTHH:mm:ss[Z]"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="优先级" required>
          <el-radio-group v-model="taskForm.priority">
            <el-radio-button label="Low">低优先级</el-radio-button>
            <el-radio-button label="Medium">中优先级</el-radio-button>
            <el-radio-button label="High">高优先级</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="状态" required>
          <el-radio-group v-model="taskForm.status">
            <el-radio-button label="Pending">待办</el-radio-button>
            <el-radio-button label="InProgress">进行中</el-radio-button>
            <el-radio-button label="Completed">已完成</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false" :disabled="isSaving">取消</el-button>
        <el-button type="primary" @click="saveTask" :loading="isSaving" :disabled="isSaving">
          {{ isSaving ? '保存中...' : '保存' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 查看任务详情对话框 -->
    <el-dialog
      v-model="viewDialogVisible"
      title="任务详情"
      width="600px"
    >
      <div v-if="currentTask" class="task-detail">
        <div class="detail-section">
          <h3>{{ currentTask.title }}</h3>
          <div class="detail-tags">
            <el-tag :type="getPriorityType(currentTask.priority)" size="large">
              {{ getPriorityText(currentTask.priority) }}优先级
            </el-tag>
            <el-tag :type="getStatusType(currentTask.status)" size="large">
              {{ getStatusText(currentTask.status) }}
            </el-tag>
          </div>
        </div>

        <el-divider />

        <div class="detail-section">
          <div class="detail-item">
            <div class="detail-label">
              <el-icon><Calendar /></el-icon>
              截止时间
            </div>
            <div class="detail-value">
              {{ formatFullDate(currentTask.deadline) }}
            </div>
          </div>

          <div class="detail-item">
            <div class="detail-label">
              <el-icon><Clock /></el-icon>
              创建时间
            </div>
            <div class="detail-value">
              {{ formatFullDate(currentTask.created_at) }}
            </div>
          </div>

          <div v-if="currentTask.completed_at" class="detail-item">
            <div class="detail-label">
              <el-icon><Check /></el-icon>
              完成时间
            </div>
            <div class="detail-value">
              {{ formatFullDate(currentTask.completed_at) }}
            </div>
          </div>
        </div>

        <el-divider />

        <div v-if="currentTask.description" class="detail-section">
          <div class="detail-label">
            <el-icon><Document /></el-icon>
            任务描述
          </div>
          <div class="task-description-full">
            {{ currentTask.description }}
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="editCurrentTask">编辑</el-button>
        <el-popconfirm
          title="确定要删除这个任务吗？"
          @confirm="deleteCurrentTask"
        >
          <template #reference>
            <el-button type="danger">删除</el-button>
          </template>
        </el-popconfirm>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  Plus,
  Search,
  Clock,
  Loading,
  Select,
  Calendar,
  Check,
  Document
} from '@element-plus/icons-vue'
import { useTaskStore, type Task, type TaskStatus, type TaskPriority } from '../stores/task'
import { useLocaleStore } from '../stores/locale'

const router = useRouter()
const taskStore = useTaskStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取翻译函数
const { t } = storeToRefs(localeStore)

// 组件挂载时初始化任务列表
onMounted(async () => {
  try {
    console.log('🔄 [TASK MANAGEMENT] 组件挂载，加载任务列表...')
    await taskStore.loadTasks()
    console.log('✅ [TASK MANAGEMENT] 任务列表加载完成，当前任务数:', taskStore.tasks.length)
  } catch (error) {
    console.error('❌ [TASK MANAGEMENT] 任务列表加载失败:', error)
    // 即使加载失败，也应该让页面正常渲染，只是显示空列表
    ElMessage.warning('任务列表加载失败，请刷新页面重试')
  }
})

// 搜索关键词
const searchQuery = ref('')

// 对话框
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const dialogTitle = ref('新建任务')
const currentTask = ref<Task | null>(null)
const editingTaskId = ref<number | null>(null)

// 任务表单
const taskForm = reactive({
  title: '',
  description: '',
  status: 'Pending' as TaskStatus,
  priority: 'Medium' as TaskPriority,
  deadline: ''
})

// 筛选后的任务
const pendingTasks = computed(() => {
  return taskStore.pendingTasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const inProgressTasks = computed(() => {
  return taskStore.inProgressTasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const completedTasks = computed(() => {
  return taskStore.completedTasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

// 判断是否逾期
const isOverdue = (task: Task) => {
  if (task.status === 'Completed') return false
  return new Date(task.deadline) < new Date()
}

// 格式化截止时间
const formatDeadline = (deadline: string) => {
  const date = new Date(deadline)
  const now = new Date()
  const diff = date.getTime() - now.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days < 0) {
    return `逾期${Math.abs(days)}天`
  } else if (days === 0) {
    return '今天'
  } else if (days === 1) {
    return '明天'
  } else if (days <= 7) {
    return `${days}天后`
  } else {
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }
}

// 格式化完成时间
const formatCompletedTime = (dateStr?: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))

  if (hours < 1) {
    return '刚刚完成'
  } else if (hours < 24) {
    return `${hours}小时前`
  } else {
    const days = Math.floor(hours / 24)
    return `${days}天前`
  }
}

// 格式化完整日期
const formatFullDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 获取状态类型
const getStatusType = (status: TaskStatus) => {
  const types = {
    Pending: '',
    InProgress: 'warning',
    Completed: 'success'
  }
  return types[status]
}

// 获取状态文本
const getStatusText = (status: TaskStatus) => {
  const texts = {
    Pending: '待办',
    InProgress: '进行中',
    Completed: '已完成'
  }
  return texts[status]
}

// 获取优先级类型
const getPriorityType = (priority: TaskPriority) => {
  const types = {
    Low: 'info',
    Medium: 'warning',
    High: 'danger'
  }
  return types[priority]
}

// 获取优先级文本
const getPriorityText = (priority: TaskPriority) => {
  const texts = {
    Low: '低',
    Medium: '中',
    High: '高'
  }
  return texts[priority]
}

// 显示新建任务对话框
const showAddTaskDialog = () => {
  dialogTitle.value = '新建任务'
  editingTaskId.value = null
  taskForm.title = ''
  taskForm.description = ''
  taskForm.status = 'Pending'
  taskForm.priority = 'Medium'
  taskForm.deadline = ''
  isSaving.value = false // 重置保存状态
  dialogVisible.value = true
}

// 快速添加任务
const quickAddTask = (status: TaskStatus) => {
  dialogTitle.value = '新建任务'
  editingTaskId.value = null
  taskForm.title = ''
  taskForm.description = ''
  taskForm.status = status
  taskForm.priority = 'Medium'
  taskForm.deadline = ''
  isSaving.value = false // 重置保存状态
  dialogVisible.value = true
}

// 开始任务
const startTask = async (task: Task) => {
  try {
    await taskStore.updateTask(task.id, { status: 'InProgress' })
    ElMessage.success('任务已开始')
  } catch (error) {
    console.error('启动任务失败:', error)
    ElMessage.error('启动任务失败')
  }
}

// 完成任务
const completeTask = async (task: Task) => {
  try {
    await taskStore.completeTask(task.id)
    ElMessage.success('任务已完成')
  } catch (error) {
    console.error('完成任务失败:', error)
    ElMessage.error('完成任务失败')
  }
}

// 查看任务
const viewTask = (task: Task) => {
  currentTask.value = task
  viewDialogVisible.value = true
}

// 编辑任务
const editTask = (task: Task) => {
  dialogTitle.value = '编辑任务'
  editingTaskId.value = task.id
  taskForm.title = task.title
  taskForm.description = task.description
  taskForm.status = task.status
  taskForm.priority = task.priority
  taskForm.deadline = task.deadline
  isSaving.value = false // 重置保存状态
  dialogVisible.value = true
}

// 编辑当前任务
const editCurrentTask = () => {
  if (currentTask.value) {
    viewDialogVisible.value = false
    editTask(currentTask.value)
  }
}

// 删除当前任务
const deleteCurrentTask = () => {
  if (currentTask.value) {
    taskStore.deleteTask(currentTask.value.id)
    ElMessage.success('任务已删除')
    viewDialogVisible.value = false
  }
}

// 保存任务
const isSaving = ref(false) // 添加保存状态标识

const saveTask = async () => {
  if (isSaving.value) {
    console.log('[TASK MGMT] 正在保存中，忽略重复请求')
    return
  }

  console.log('[TASK MGMT] 点击保存按钮')
  console.log('[TASK MGMT] 表单数据:', taskForm)

  if (!taskForm.title.trim()) {
    console.log('[TASK MGMT] 标题为空')
    ElMessage.warning('请输入任务标题')
    return
  }

  if (!taskForm.deadline) {
    console.log('[TASK MGMT] 截止时间为空')
    ElMessage.warning('请选择截止时间')
    return
  }

  isSaving.value = true // 开始保存，设置状态为true

  try {
    console.log('[TASK MGMT] 开始保存任务...')

    // 转换截止时间为 ISO 8601 格式
    let deadlineStr = taskForm.deadline
    if (deadlineStr && !deadlineStr.includes('Z')) {
      deadlineStr = new Date(deadlineStr).toISOString()
      console.log('[TASK MGMT] 转换截止时间:', deadlineStr)
    }

    if (editingTaskId.value) {
      console.log('[TASK MGMT] 更新任务, ID:', editingTaskId.value)
      // 更新任务
      await taskStore.updateTask(editingTaskId.value, {
        title: taskForm.title,
        description: taskForm.description,
        status: taskForm.status,
        priority: taskForm.priority,
        deadline: deadlineStr
      })
      console.log('[TASK MGMT] 任务更新成功')
      ElMessage.success('任务更新成功')
    } else {
      console.log('[TASK MGMT] 创建新任务')
      // 新建任务
      await taskStore.addTask({
        title: taskForm.title,
        description: taskForm.description,
        status: taskForm.status,
        priority: taskForm.priority,
        deadline: deadlineStr
      })
      console.log('[TASK MGMT] 任务创建成功')
      ElMessage.success('任务创建成功')
    }

    console.log('[TASK MGMT] 关闭对话框')
    dialogVisible.value = false
  } catch (error) {
    console.error('[TASK MGMT] 保存任务失败:', error)
    console.error('[TASK MGMT] 错误详情:', error)
    const message = error instanceof Error ? error.message : String(error)
    console.error('[TASK MGMT] 错误消息:', message)

    // 处理"Request interrupted by user"错误
    if (message.includes('interrupted') || message.includes('aborted')) {
      ElMessage.error('请求被中断，请稍后重试')
    } else {
      ElMessage.error(message || '保存任务失败，请稍后重试')
    }
  } finally {
    isSaving.value = false // 无论成功或失败，都重置保存状态
  }
}

// 清空已完成任务
const clearCompletedTasks = () => {
  ElMessageBox.confirm(
    '确定要清空所有已完成的任务吗？此操作不可恢复。',
    '确认清空',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const completedIds = taskStore.completedTasks.map(t => t.id)
    completedIds.forEach(id => taskStore.deleteTask(id))
    ElMessage.success('已清空所有已完成任务')
  }).catch(() => {
    // 用户取消
  })
}
</script>

<style scoped>
.task-management-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%);
}

/* 顶部导航 */
.task-header {
  background: white;
  padding: 20px 40px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-left h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* 内容区域 */
.task-content {
  max-width: 1600px;
  margin: 0 auto;
  padding: 24px 20px;
}

/* 快速统计 */
.quick-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.stat-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border-left: 4px solid;
}

.stat-badge.pending {
  border-left-color: #909399;
}

.stat-badge.in-progress {
  border-left-color: #e6a23c;
}

.stat-badge.completed {
  border-left-color: #67c23a;
}

.stat-badge.overdue {
  border-left-color: #f56c6c;
}

.stat-count {
  font-size: 24px;
  font-weight: 700;
  color: #333;
}

.stat-text {
  font-size: 14px;
  color: #666;
}

/* 看板 */
.kanban-board {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  min-height: 600px;
}

.kanban-column {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  height: fit-content;
  min-height: 500px;
}

.column-header {
  padding: 20px;
  border-bottom: 2px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.column-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.column-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  background: #f0f0f0;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
}

.pending-column .column-title {
  color: #909399;
}

.in-progress-column .column-title {
  color: #e6a23c;
}

.completed-column .column-title {
  color: #67c23a;
}

.column-body {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  max-height: calc(100vh - 300px);
}

/* 任务卡片 */
.task-card {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.task-card:hover {
  background: #e9ecef;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.task-card.is-overdue {
  border-color: #f56c6c;
  background: #fef0f0;
}

.task-card.completed {
  opacity: 0.7;
}

.task-card-header {
  margin-bottom: 12px;
}

.task-card-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
  line-height: 1.4;
}

.task-card.completed .task-card-title {
  text-decoration: line-through;
  color: #999;
}

.task-card-desc {
  font-size: 13px;
  color: #666;
  line-height: 1.6;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.task-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
}

.task-deadline,
.task-completed-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #999;
}

.task-deadline.is-overdue {
  color: #f56c6c;
  font-weight: 600;
}

.task-card-actions {
  display: flex;
  gap: 8px;
}

/* 任务详情 */
.task-detail {
  padding: 8px 0;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-section h3 {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0 0 12px 0;
}

.detail-tags {
  display: flex;
  gap: 8px;
}

.detail-item {
  margin-bottom: 16px;
}

.detail-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #666;
  margin-bottom: 6px;
}

.detail-value {
  font-size: 14px;
  color: #333;
  padding-left: 22px;
}

.task-description-full {
  font-size: 14px;
  line-height: 1.8;
  color: #666;
  white-space: pre-wrap;
  word-break: break-word;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-top: 8px;
}

/* 响应式 */
@media (max-width: 1200px) {
  .kanban-board {
    grid-template-columns: 1fr;
  }

  .column-body {
    max-height: 400px;
  }
}

@media (max-width: 768px) {
  .task-header {
    padding: 16px 20px;
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    flex-direction: column;
  }

  .header-actions .el-input {
    width: 100% !important;
  }

  .quick-stats {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Element Plus 样式覆盖 */
:deep(.el-empty) {
  padding: 40px 20px;
}

/* 深色模式优化 */
html.dark .task-management-container {
  background: var(--bg-secondary);
}

html.dark .task-header {
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

html.dark .header-left h1 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .stat-badge {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .stat-count {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .stat-text {
  color: #d1d1d6 !important;
  font-weight: 600;
}

html.dark .kanban-column {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .column-header {
  border-bottom: 2px solid var(--border-color);
}

html.dark .column-title {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .column-count {
  background: var(--bg-tertiary);
  color: #ffffff;
  font-weight: 700;
}

html.dark .task-card {
  background: var(--bg-tertiary);
  border: 2px solid var(--border-color);
}

html.dark .task-card:hover {
  background: var(--hover-bg);
}

html.dark .task-card.is-overdue {
  border-color: #f56c6c;
  background: rgba(245, 108, 108, 0.15);
}

html.dark .task-card-title {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .task-card-desc {
  color: #d1d1d6 !important;
}

html.dark .task-deadline {
  color: #98989d !important;
}

html.dark .task-deadline.is-overdue {
  color: #f56c6c !important;
  font-weight: 700;
}

html.dark .detail-section h3 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .detail-label {
  color: #d1d1d6 !important;
  font-weight: 700;
}

html.dark .detail-value {
  color: #ffffff !important;
  font-weight: 600;
}

html.dark .task-description-full {
  background: var(--bg-tertiary);
  color: #d1d1d6;
  border: 1px solid var(--border-color);
}

html.dark :deep(.el-card__header) {
  background: var(--bg-tertiary) !important;
  border-bottom: 1px solid var(--border-color) !important;
}
</style>
