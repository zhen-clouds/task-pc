<template>
  <div class="reminder-container">
    <!-- 顶部导航 -->
    <div class="reminder-header">
      <div class="header-left">
        <el-button text @click="router.back()">
          <el-icon :size="20"><ArrowLeft /></el-icon>
          {{ t('common.back') }}
        </el-button>
        <h1>{{ t('reminder.title') }}</h1>
      </div>
      <div class="header-actions">
        <el-button type="primary" @click="showAddTaskDialog">
          <el-icon><Plus /></el-icon>
          {{ t('tasks.newTask') }}
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="reminder-content">
      <div class="stats-overview">
        <div class="stat-card" style="border-left: 4px solid #667eea;">
          <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <el-icon :size="24"><Document /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ taskStore.stats.total }}</div>
            <div class="stat-label">总任务数</div>
          </div>
        </div>

        <div class="stat-card" style="border-left: 4px solid #f5576c;">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
            <el-icon :size="24"><Clock /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ taskStore.stats.inProgress }}</div>
            <div class="stat-label">进行中</div>
          </div>
        </div>

        <div class="stat-card" style="border-left: 4px solid #00f2fe;">
          <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
            <el-icon :size="24"><Check /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ taskStore.stats.completed }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </div>

        <div class="stat-card" style="border-left: 4px solid #38f9d7;">
          <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
            <el-icon :size="24"><TrendCharts /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ taskStore.stats.completionRate }}%</div>
            <div class="stat-label">完成率</div>
          </div>
        </div>
      </div>

      <!-- 重要提醒 -->
      <div class="important-section">
        <el-card v-if="taskStore.stats.overdue > 0" class="alert-card overdue-card">
          <div class="alert-content">
            <el-icon class="alert-icon" color="#f56c6c"><Warning /></el-icon>
            <div class="alert-text">
              <h4>您有 {{ taskStore.stats.overdue }} 个任务已逾期</h4>
              <p>请及时处理逾期任务</p>
            </div>
            <el-button type="danger" @click="filterByOverdue">查看</el-button>
          </div>
        </el-card>

        <el-card v-if="taskStore.stats.upcoming > 0" class="alert-card upcoming-card">
          <div class="alert-content">
            <el-icon class="alert-icon" color="#e6a23c"><Bell /></el-icon>
            <div class="alert-text">
              <h4>您有 {{ taskStore.stats.upcoming }} 个任务即将到期</h4>
              <p>3天内需要完成</p>
            </div>
            <el-button type="warning" plain @click="filterByUpcoming">查看</el-button>
          </div>
        </el-card>
      </div>

      <!-- 任务列表 -->
      <el-card class="task-list-card">
        <template #header>
          <div class="list-header">
            <div>
              <el-icon><List /></el-icon>
              <span>任务列表</span>
            </div>
            <div class="list-filters">
              <el-select v-model="statusFilter" placeholder="状态筛选" style="width: 140px" @change="handleStatusFilterChange">
                <el-option label="全部" value="all" />
                <el-option label="待办" value="Pending" />
                <el-option label="进行中" value="InProgress" />
                <el-option label="已完成" value="Completed" />
              </el-select>
              <el-select v-model="priorityFilter" placeholder="优先级" style="width: 140px" @change="handlePriorityFilterChange">
                <el-option label="全部" value="all" />
                <el-option label="高" value="High" />
                <el-option label="中" value="Medium" />
                <el-option label="低" value="Low" />
              </el-select>
            </div>
          </div>
        </template>

        <div class="task-list">
          <el-empty
            v-if="filteredTasks.length === 0"
            description="暂无任务"
            :image-size="150"
          >
            <el-button type="primary" @click="showAddTaskDialog">创建第一个任务</el-button>
          </el-empty>

          <div v-else class="tasks">
            <div
              v-for="task in filteredTasks"
              :key="task.id"
              class="task-item"
              :class="{
                'is-completed': task.status === 'Completed',
                'is-overdue': isOverdue(task),
                'is-upcoming': isUpcoming(task)
              }"
            >
              <div class="task-checkbox">
                <el-checkbox
                  :model-value="task.status === 'Completed'"
                  @change="toggleTaskStatus(task)"
                />
              </div>

              <div class="task-content" @click="viewTask(task)">
                <div class="task-title">
                  {{ task.title }}
                  <el-tag
                    v-if="task.priority === 'High'"
                    type="danger"
                    size="small"
                    effect="dark"
                  >
                    高优先级
                  </el-tag>
                  <el-tag
                    v-else-if="task.priority === 'Medium'"
                    type="warning"
                    size="small"
                  >
                    中优先级
                  </el-tag>
                </div>
                <div class="task-meta">
                  <span class="task-deadline">
                    <el-icon><Calendar /></el-icon>
                    {{ formatDeadline(task.deadline) }}
                  </span>
                  <el-tag :type="getStatusType(task.status)" size="small">
                    {{ getStatusText(task.status) }}
                  </el-tag>
                  <span v-if="isOverdue(task)" class="overdue-badge">
                    <el-icon><Warning /></el-icon>
                    已逾期
                  </span>
                  <span v-else-if="isUpcoming(task)" class="upcoming-badge">
                    即将到期
                  </span>
                </div>
                <div v-if="task.description" class="task-description">
                  {{ task.description }}
                </div>
              </div>

              <div class="task-actions">
                <el-button text type="primary" @click="editTask(task)">
                  <el-icon><Edit /></el-icon>
                </el-button>
                <el-popconfirm
                  title="确定要删除这个任务吗？"
                  @confirm="deleteTask(task.id)"
                >
                  <template #reference>
                    <el-button text type="danger">
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 新建/编辑任务对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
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
            value-format="YYYY-MM-DDTHH:mm:ss.000Z"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="优先级" required>
          <el-radio-group v-model="taskForm.priority">
            <el-radio label="low">低</el-radio>
            <el-radio label="medium">中</el-radio>
            <el-radio label="high">高</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="状态" required>
          <el-radio-group v-model="taskForm.status">
            <el-radio label="pending">待办</el-radio>
            <el-radio label="inprogress">进行中</el-radio>
            <el-radio label="completed">已完成</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveTask">保存</el-button>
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
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  Plus,
  Document,
  Clock,
  Check,
  TrendCharts,
  Warning,
  Bell,
  List,
  Calendar,
  Edit,
  Delete
} from '@element-plus/icons-vue'
import { useTaskStore, type Task, type TaskStatus, type TaskPriority } from '../stores/task'
import { useLocaleStore } from '../stores/locale'

const router = useRouter()
const taskStore = useTaskStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取翻译函数
const { t } = storeToRefs(localeStore)

// 筛选条件
const statusFilter = ref<string>('all')
const priorityFilter = ref<string>('all')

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
  status: 'pending' as TaskStatus,
  priority: 'medium' as TaskPriority,
  deadline: ''
})

// 筛选后的任务列表
const filteredTasks = computed(() => {
  let result = taskStore.tasksByPriority

  if (statusFilter.value !== 'all') {
    result = result.filter(task => task.status === statusFilter.value)
  }

  if (priorityFilter.value !== 'all') {
    result = result.filter(task => task.priority === priorityFilter.value)
  }

  return result
})

// 判断是否逾期
const isOverdue = (task: Task) => {
  if (task.status === 'Completed') return false
  return new Date(task.deadline) < new Date()
}

// 判断是否即将到期
const isUpcoming = (task: Task) => {
  if (task.status === 'Completed') return false
  const now = new Date()
  const deadline = new Date(task.deadline)
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  return deadline >= now && deadline <= threeDaysLater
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
    return '今天截止'
  } else if (days === 1) {
    return '明天截止'
  } else if (days <= 3) {
    return `${days}天后截止`
  } else {
    return date.toLocaleDateString('zh-CN')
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

// 切换任务状态
const toggleTaskStatus = async (task: Task) => {
  try {
    if (task.status === 'Completed') {
      await taskStore.updateTask(task.id, { status: 'Pending' })
      ElMessage.success('任务已标记为未完成')
    } else {
      await taskStore.completeTask(task.id)
      ElMessage.success('任务已完成')
    }
  } catch (error) {
    console.error('更新任务状态失败:', error)
    ElMessage.error('更新任务状态失败，请重试')
  }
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
  dialogVisible.value = true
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
  dialogVisible.value = true
}

// 查看任务
const viewTask = (task: Task) => {
  currentTask.value = task
  viewDialogVisible.value = true
}

// 编辑当前任务
const editCurrentTask = () => {
  if (currentTask.value) {
    viewDialogVisible.value = false
    editTask(currentTask.value)
  }
}

// 保存任务
const saveTask = () => {
  if (!taskForm.title.trim()) {
    ElMessage.warning('请输入任务标题')
    return
  }

  if (!taskForm.deadline) {
    ElMessage.warning('请选择截止时间')
    return
  }

  if (editingTaskId.value) {
    // 更新任务
    taskStore.updateTask(editingTaskId.value, {
      title: taskForm.title,
      description: taskForm.description,
      status: taskForm.status,
      priority: taskForm.priority,
      deadline: taskForm.deadline
    })
    ElMessage.success('任务更新成功')
  } else {
    // 新建任务
    taskStore.addTask({
      title: taskForm.title,
      description: taskForm.description,
      status: taskForm.status,
      priority: taskForm.priority,
      deadline: taskForm.deadline
    })
    ElMessage.success('任务创建成功')
  }

  dialogVisible.value = false
}

// 删除任务
const deleteTask = (id: number) => {
  taskStore.deleteTask(id)
  ElMessage.success('任务已删除')
}

// 筛选逾期任务
const filterByOverdue = () => {
  statusFilter.value = 'all'
  priorityFilter.value = 'all'
  // 滚动到任务列表
  setTimeout(() => {
    const taskList = document.querySelector('.task-list-card')
    taskList?.scrollIntoView({ behavior: 'smooth' })
  }, 100)
}

// 筛选即将到期任务
const filterByUpcoming = () => {
  statusFilter.value = 'all'
  priorityFilter.value = 'all'
  // 滚动到任务列表
  setTimeout(() => {
    const taskList = document.querySelector('.task-list-card')
    taskList?.scrollIntoView({ behavior: 'smooth' })
  }, 100)
}

// 处理状态筛选器变化
const handleStatusFilterChange = (value: string) => {
  console.log('状态筛选器变化:', value)
}

// 处理优先级筛选器变化
const handlePriorityFilterChange = (value: string) => {
  console.log('优先级筛选器变化:', value)
}
</script>

<style scoped>
.reminder-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%);
}

/* 顶部导航 */
.reminder-header {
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

/* 内容区域 */
.reminder-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 20px;
}

/* 统计卡片 */
.stats-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

/* 重要提醒 */
.important-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.alert-card {
  border-radius: 12px;
  border-left: 4px solid;
}

.overdue-card {
  border-left-color: #f56c6c;
  background: #fef0f0;
}

.upcoming-card {
  border-left-color: #e6a23c;
  background: #fdf6ec;
}

.alert-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.alert-icon {
  font-size: 32px;
}

.alert-text {
  flex: 1;
}

.alert-text h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.alert-text p {
  margin: 0;
  font-size: 13px;
  color: #666;
}

/* 任务列表 */
.task-list-card {
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.list-header > div:first-child {
  display: flex;
  align-items: center;
  gap: 8px;
}

.list-filters {
  display: flex;
  gap: 12px;
}

.task-list {
  min-height: 400px;
}

.tasks {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 12px;
  border-left: 4px solid #ddd;
  transition: all 0.3s;
}

.task-item:hover {
  background: #e9ecef;
  transform: translateX(4px);
}

.task-item.is-completed {
  opacity: 0.6;
  border-left-color: #67c23a;
}

.task-item.is-overdue {
  border-left-color: #f56c6c;
  background: #fef0f0;
}

.task-item.is-upcoming {
  border-left-color: #e6a23c;
  background: #fdf6ec;
}

.task-checkbox {
  padding-top: 2px;
}

.task-content {
  flex: 1;
  cursor: pointer;
}

.task-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.task-item.is-completed .task-title {
  text-decoration: line-through;
  color: #999;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.task-deadline {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #666;
}

.overdue-badge,
.upcoming-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
}

.overdue-badge {
  color: #f56c6c;
  background: rgba(245, 108, 108, 0.1);
}

.upcoming-badge {
  color: #e6a23c;
  background: rgba(230, 162, 60, 0.1);
}

.task-description {
  font-size: 13px;
  color: #999;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.task-actions {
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
@media (max-width: 768px) {
  .reminder-header {
    padding: 16px 20px;
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
  }

  .stats-overview {
    grid-template-columns: repeat(2, 1fr);
  }

  .list-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .list-filters {
    width: 100%;
    flex-direction: column;
  }

  .list-filters .el-select {
    width: 100% !important;
  }

  .task-item {
    flex-direction: column;
  }

  .task-actions {
    width: 100%;
    justify-content: flex-end;
  }
}

/* Element Plus 样式覆盖 */
:deep(.el-card__header) {
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}

/* 深色模式优化 */
html.dark .reminder-container {
  background: var(--bg-secondary);
}

html.dark .reminder-header {
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

html.dark .header-left h1 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .stat-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .stat-value {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .stat-label {
  color: #d1d1d6 !important;
  font-weight: 600;
}

html.dark .alert-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .overdue-card {
  background: rgba(245, 108, 108, 0.15);
  border-left-color: #f56c6c;
}

html.dark .upcoming-card {
  background: rgba(230, 162, 60, 0.15);
  border-left-color: #e6a23c;
}

html.dark .alert-text h4 {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .alert-text p {
  color: #d1d1d6 !important;
}

html.dark .task-list-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .list-header {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .list-header > div:first-child {
  color: #ffffff !important;
}

html.dark .list-header > div:first-child span {
  color: #ffffff !important;
}

html.dark .task-item {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
}

html.dark .task-item:hover {
  background: var(--hover-bg);
}

html.dark .task-item.is-overdue {
  background: rgba(245, 108, 108, 0.15);
  border-left-color: #f56c6c;
}

html.dark .task-item.is-upcoming {
  background: rgba(230, 162, 60, 0.15);
  border-left-color: #e6a23c;
}

html.dark .task-title {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .task-item.is-completed .task-title {
  color: #98989d !important;
}

html.dark .task-deadline {
  color: #98989d !important;
}

html.dark .task-description {
  color: #d1d1d6 !important;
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
