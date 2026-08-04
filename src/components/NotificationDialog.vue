<template>
  <el-dialog
    v-model="visible"
    title="任务到期提醒"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="notification-content">
      <!-- 逾期任务 -->
      <div v-if="overdueTasks.length > 0" class="task-section overdue-section">
        <div class="section-header">
          <el-icon class="warning-icon"><WarningFilled /></el-icon>
          <h3>逾期任务 ({{ overdueTasks.length }})</h3>
        </div>
        <div class="task-list">
          <div
            v-for="task in overdueTasks"
            :key="task.id"
            class="task-item overdue"
          >
            <div class="task-info">
              <div class="task-header">
                <el-tag :type="getPriorityType(task.priority)" size="small">
                  {{ getPriorityText(task.priority) }}
                </el-tag>
                <span class="task-title">{{ task.title }}</span>
              </div>
              <div class="task-deadline">
                截止时间: {{ formatDeadline(task.deadline) }}
              </div>
            </div>
            <div class="task-actions">
              <el-button
                type="primary"
                size="small"
                @click="handleComplete(task.id)"
              >
                完成
              </el-button>
              <el-button
                size="small"
                @click="handleView(task.id)"
              >
                查看
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 即将到期任务 -->
      <div v-if="upcomingTasks.length > 0" class="task-section upcoming-section">
        <div class="section-header">
          <el-icon class="info-icon"><Clock /></el-icon>
          <h3>即将到期 ({{ upcomingTasks.length }})</h3>
        </div>
        <div class="task-list">
          <div
            v-for="task in upcomingTasks"
            :key="task.id"
            class="task-item upcoming"
          >
            <div class="task-info">
              <div class="task-header">
                <el-tag :type="getPriorityType(task.priority)" size="small">
                  {{ getPriorityText(task.priority) }}
                </el-tag>
                <span class="task-title">{{ task.title }}</span>
              </div>
              <div class="task-deadline">
                截止时间: {{ formatDeadline(task.deadline) }}
              </div>
            </div>
            <div class="task-actions">
              <el-button
                type="primary"
                size="small"
                @click="handleComplete(task.id)"
              >
                完成
              </el-button>
              <el-button
                size="small"
                @click="handleView(task.id)"
              >
                查看
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 无待办任务 -->
      <div v-if="overdueTasks.length === 0 && upcomingTasks.length === 0" class="empty-state">
        <el-icon class="empty-icon"><SuccessFilled /></el-icon>
        <p>太棒了！当前没有需要提醒的任务</p>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-checkbox v-model="dontShowAgain">今天不再提醒</el-checkbox>
        <div>
          <el-button @click="handleClose">关闭</el-button>
          <el-button type="primary" @click="goToReminder">查看全部</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTaskStore } from '../stores/task'
import { ElMessage } from 'element-plus'
import { WarningFilled, Clock, SuccessFilled } from '@element-plus/icons-vue'

const router = useRouter()
const taskStore = useTaskStore()

const visible = defineModel<boolean>({ default: false })
const dontShowAgain = ref(false)

// 获取逾期任务（只显示前5个）
const overdueTasks = computed(() => {
  return taskStore.overdueTasks.slice(0, 5)
})

// 获取即将到期任务（只显示前5个）
const upcomingTasks = computed(() => {
  return taskStore.upcomingTasks.slice(0, 5)
})

// 监听 dontShowAgain 变化
watch(dontShowAgain, (value) => {
  if (value) {
    // 设置今天不再提醒的标记
    const today = new Date().toDateString()
    localStorage.setItem('notification_skip_date', today)
  }
})

// 格式化截止时间
const formatDeadline = (deadline: string) => {
  const date = new Date(deadline)
  const now = new Date()
  const diff = date.getTime() - now.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days < 0) return `逾期${Math.abs(days)}天`
  else if (days === 0) return '今天到期'
  else if (days === 1) return '明天到期'
  else return `${days}天后到期`
}

// 获取优先级类型
const getPriorityType = (priority: string) => {
  const map: Record<string, any> = {
    high: 'danger',
    medium: 'warning',
    low: 'info'
  }
  return map[priority] || 'info'
}

// 获取优先级文本
const getPriorityText = (priority: string) => {
  const map: Record<string, string> = {
    high: '高优先级',
    medium: '中优先级',
    low: '低优先级'
  }
  return map[priority] || priority
}

// 完成任务
const handleComplete = (taskId: number) => {
  taskStore.completeTask(taskId)
  ElMessage.success('任务已完成')
}

// 查看任务详情
const handleView = (_taskId: number) => {
  visible.value = false
  router.push('/tasks')
}

// 前往提醒页面
const goToReminder = () => {
  visible.value = false
  router.push('/reminder')
}

// 关闭对话框
const handleClose = () => {
  visible.value = false
}
</script>

<style scoped>
.notification-content {
  max-height: 500px;
  overflow-y: auto;
}

.task-section {
  margin-bottom: 24px;
}

.task-section:last-child {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  gap: 8px;
}

.section-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.warning-icon {
  color: #f56c6c;
  font-size: 20px;
}

.info-icon {
  color: #e6a23c;
  font-size: 20px;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  background-color: #f5f7fa;
  transition: all 0.3s;
}

.task-item.overdue {
  border-left: 4px solid #f56c6c;
  background-color: #fef0f0;
}

.task-item.upcoming {
  border-left: 4px solid #e6a23c;
  background-color: #fdf6ec;
}

.task-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.task-info {
  flex: 1;
  min-width: 0;
}

.task-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.task-title {
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-deadline {
  font-size: 12px;
  color: #909399;
}

.task-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #909399;
}

.empty-icon {
  font-size: 48px;
  color: #67c23a;
  margin-bottom: 16px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dialog-footer > div {
  display: flex;
  gap: 8px;
}
</style>
