<template>
  <div class="calendar-container">
    <!-- 顶部导航 -->
    <div class="calendar-header">
      <div class="header-left">
        <el-button text @click="router.back()">
          <el-icon :size="20"><ArrowLeft /></el-icon>
          {{ t('common.back') }}
        </el-button>
        <h1>{{ t('calendar.title') }}</h1>
      </div>
      <div class="header-actions">
        <el-button @click="goToToday">{{ t('calendar.today') }}</el-button>
        <el-button type="primary" @click="showAddLogDialog">
          <el-icon><Plus /></el-icon>
          写日志
        </el-button>
      </div>
    </div>

    <!-- 日历主体 -->
    <div class="calendar-content">
      <div class="calendar-main">
        <!-- 月份切换 -->
        <div class="month-selector">
          <el-button-group>
            <el-button @click="previousMonth">
              <el-icon><ArrowLeft /></el-icon>
            </el-button>
            <el-button class="month-display">
              {{ currentMonthText }}
            </el-button>
            <el-button @click="nextMonth">
              <el-icon><ArrowRight /></el-icon>
            </el-button>
          </el-button-group>
        </div>

        <!-- 日历网格 -->
        <div class="calendar-grid">
          <!-- 星期标题 -->
          <div class="weekday-header">
            <div v-for="day in weekdays" :key="day" class="weekday">
              {{ day }}
            </div>
          </div>

          <!-- 日期单元格 -->
          <div class="days-grid">
            <div
              v-for="day in calendarDays"
              :key="day.date"
              class="day-cell"
              :class="{
                'is-today': day.isToday,
                'is-other-month': day.isOtherMonth,
                'has-log': day.hasLog,
                'is-selected': selectedDate === day.date
              }"
              @click="selectDate(day)"
            >
              <div class="day-number">{{ day.day }}</div>
              <div v-if="day.hasLog" class="log-indicator">
                <el-badge :value="day.logCount" :max="9" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 侧边栏 - 选中日期的日志 -->
      <div class="calendar-sidebar">
        <el-card class="log-detail-card">
          <template #header>
            <div class="card-header">
              <div>
                <el-icon><Document /></el-icon>
                <span>{{ selectedDateText }}</span>
              </div>
              <el-button
                v-if="selectedDateLog"
                text
                type="primary"
                @click="editLog"
              >
                编辑
              </el-button>
            </div>
          </template>

          <div v-if="selectedDateLog" class="log-detail">
            <h3 class="log-title">{{ selectedDateLog.title || '无标题' }}</h3>
            <div class="log-meta">
              <el-tag size="small">{{ selectedDateLog.wordCount }} 字</el-tag>
              <span class="log-time">
                {{ formatTime(selectedDateLog.created_at) }}
              </span>
            </div>
            <div class="log-content">
              {{ selectedDateLog.content }}
            </div>
            <div class="log-actions">
              <el-button type="primary" plain @click="editLog">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-popconfirm
                title="确定要删除这篇日志吗？"
                confirm-button-text="确定"
                cancel-button-text="取消"
                @confirm="deleteLog"
              >
                <template #reference>
                  <el-button type="danger" plain>
                    <el-icon><Delete /></el-icon>
                    删除
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
          </div>

          <el-empty
            v-else
            description="该日期暂无日志"
            :image-size="150"
          >
            <el-button type="primary" @click="showAddLogDialog">
              写一篇日志
            </el-button>
          </el-empty>
        </el-card>

        <!-- 月度统计 -->
        <el-card class="month-stats-card">
          <template #header>
            <div class="card-header">
              <el-icon><TrendCharts /></el-icon>
              <span>本月统计</span>
            </div>
          </template>

          <div class="month-stats">
            <div class="stat-item">
              <div class="stat-label">日志篇数</div>
              <div class="stat-value">{{ monthStats.count }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">总字数</div>
              <div class="stat-value">{{ monthStats.totalWords }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">平均字数</div>
              <div class="stat-value">{{ monthStats.avgWords }}</div>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 编辑日志对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="logForm" label-width="80px">
        <el-form-item label="日期">
          <el-date-picker
            v-model="logForm.date"
            type="date"
            placeholder="选择日期"
            format="YYYY年MM月DD日"
            value-format="YYYY/M/D"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="标题">
          <el-input
            v-model="logForm.title"
            placeholder="请输入日志标题"
          />
        </el-form-item>
        <el-form-item label="内容">
          <el-input
            v-model="logForm.content"
            type="textarea"
            :rows="10"
            placeholder="记录今天发生的事情、收获、感悟..."
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveLog">保存</el-button>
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
  ArrowRight,
  Document,
  Edit,
  Delete,
  Plus,
  TrendCharts
} from '@element-plus/icons-vue'
import { useLogStore } from '../stores/log'
import { useLocaleStore } from '../stores/locale'

const router = useRouter()
const logStore = useLogStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取翻译函数
const { t } = storeToRefs(localeStore)

// 当前显示的年月
const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth()) // 0-11

// 选中的日期
const selectedDate = ref('')

// 星期标题
const weekdays = ['日', '一', '二', '三', '四', '五', '六']

// 对话框
const dialogVisible = ref(false)
const dialogTitle = ref('新建日志')
const logForm = reactive({
  date: '',
  title: '',
  content: ''
})

// 当前月份文本
const currentMonthText = computed(() => {
  return `${currentYear.value}年${currentMonth.value + 1}月`
})

// 选中日期的文本
const selectedDateText = computed(() => {
  if (!selectedDate.value) return '请选择日期'
  const date = new Date(selectedDate.value)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
})

// 生成日历天数数据
const calendarDays = computed(() => {
  const days: any[] = []
  const firstDay = new Date(currentYear.value, currentMonth.value, 1)
  const lastDay = new Date(currentYear.value, currentMonth.value + 1, 0)
  const firstDayWeek = firstDay.getDay()
  const daysInMonth = lastDay.getDate()

  // 上个月的日期填充
  const prevMonthLastDay = new Date(currentYear.value, currentMonth.value, 0)
  const prevMonthDays = prevMonthLastDay.getDate()
  for (let i = firstDayWeek - 1; i >= 0; i--) {
    const day = prevMonthDays - i
    const date = new Date(currentYear.value, currentMonth.value - 1, day)
    days.push({
      day,
      date: formatDate(date),
      isOtherMonth: true,
      isToday: false,
      hasLog: hasLogOnDate(date),
      logCount: getLogCountOnDate(date)
    })
  }

  // 当前月的日期
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(currentYear.value, currentMonth.value, day)
    const isToday =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()

    days.push({
      day,
      date: formatDate(date),
      isOtherMonth: false,
      isToday,
      hasLog: hasLogOnDate(date),
      logCount: getLogCountOnDate(date)
    })
  }

  // 下个月的日期填充（填满6行）
  const remainingDays = 42 - days.length
  for (let day = 1; day <= remainingDays; day++) {
    const date = new Date(currentYear.value, currentMonth.value + 1, day)
    days.push({
      day,
      date: formatDate(date),
      isOtherMonth: true,
      isToday: false,
      hasLog: hasLogOnDate(date),
      logCount: getLogCountOnDate(date)
    })
  }

  return days
})

// 选中日期的日志
const selectedDateLog = computed(() => {
  if (!selectedDate.value) return null
  return logStore.logs.find(log => log.date === selectedDate.value) || null
})

// 月度统计
const monthStats = computed(() => {
  const monthLogs = logStore.logs.filter(log => {
    const logDate = new Date(log.created_at)
    return (
      logDate.getFullYear() === currentYear.value &&
      logDate.getMonth() === currentMonth.value
    )
  })

  const totalWords = monthLogs.reduce((sum, log) => sum + log.wordCount, 0)

  return {
    count: monthLogs.length,
    totalWords,
    avgWords: monthLogs.length > 0 ? Math.round(totalWords / monthLogs.length) : 0
  }
})

// 格式化日期为字符串
const formatDate = (date: Date) => {
  return date.toLocaleDateString('zh-CN')
}

// 检查某天是否有日志
const hasLogOnDate = (date: Date) => {
  const dateStr = formatDate(date)
  return logStore.logs.some(log => log.date === dateStr)
}

// 获取某天的日志数量
const getLogCountOnDate = (date: Date) => {
  const dateStr = formatDate(date)
  return logStore.logs.filter(log => log.date === dateStr).length
}

// 格式化时间
const formatTime = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 切换到上个月
const previousMonth = () => {
  if (currentMonth.value === 0) {
    currentYear.value--
    currentMonth.value = 11
  } else {
    currentMonth.value--
  }
}

// 切换到下个月
const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentYear.value++
    currentMonth.value = 0
  } else {
    currentMonth.value++
  }
}

// 回到今天
const goToToday = () => {
  const today = new Date()
  currentYear.value = today.getFullYear()
  currentMonth.value = today.getMonth()
  selectedDate.value = formatDate(today)
}

// 选择日期
const selectDate = (day: any) => {
  selectedDate.value = day.date
}

// 显示新建日志对话框
const showAddLogDialog = () => {
  dialogTitle.value = '新建日志'
  logForm.date = selectedDate.value || formatDate(new Date())
  logForm.title = ''
  logForm.content = ''
  dialogVisible.value = true
}

// 编辑日志
const editLog = () => {
  if (!selectedDateLog.value) return

  dialogTitle.value = '编辑日志'
  logForm.date = selectedDateLog.value.date
  logForm.title = selectedDateLog.value.title
  logForm.content = selectedDateLog.value.content
  dialogVisible.value = true
}

// 保存日志
const saveLog = () => {
  if (!logForm.content.trim()) {
    ElMessage.warning('请输入日志内容')
    return
  }

  if (dialogTitle.value === '新建日志') {
    // 检查该日期是否已有日志
    const existingLog = logStore.logs.find(log => log.date === logForm.date)
    if (existingLog) {
      ElMessage.warning('该日期已有日志，请选择编辑')
      return
    }

    logStore.addLog({
      title: logForm.title,
      content: logForm.content,
      date: logForm.date
    })
    ElMessage.success('日志创建成功')
  } else {
    // 更新日志
    if (selectedDateLog.value) {
      logStore.updateLog(selectedDateLog.value.id, {
        title: logForm.title,
        content: logForm.content,
        date: logForm.date
      })
      ElMessage.success('日志更新成功')
    }
  }

  dialogVisible.value = false
  selectedDate.value = logForm.date
}

// 删除日志
const deleteLog = () => {
  if (!selectedDateLog.value) return

  logStore.deleteLog(selectedDateLog.value.id)
  ElMessage.success('日志已删除')
  selectedDate.value = ''
}

// 初始化选中今天
goToToday()
</script>

<style scoped>
.calendar-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%);
}

/* 顶部导航 */
.calendar-header {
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
}

/* 日历内容 */
.calendar-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px 20px;
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 24px;
}

.calendar-main {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

/* 月份选择器 */
.month-selector {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.month-display {
  min-width: 160px;
  font-size: 16px;
  font-weight: 600;
}

/* 日历网格 */
.calendar-grid {
  width: 100%;
}

.weekday-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.weekday {
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  color: #666;
  padding: 12px 0;
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
}

.day-cell {
  aspect-ratio: 1;
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 8px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  background: #f8f9fa;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.day-cell:hover {
  background: #e9ecef;
  transform: scale(1.05);
}

.day-cell.is-today {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.day-cell.is-today .day-number {
  color: white;
  font-weight: 700;
}

.day-cell.is-other-month {
  opacity: 0.3;
}

.day-cell.has-log {
  background: #e7f0ff;
  border-color: #667eea;
}

.day-cell.is-today.has-log {
  border-color: white;
}

.day-cell.is-selected {
  border-color: #667eea;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.day-number {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.log-indicator {
  position: absolute;
  bottom: 4px;
  right: 4px;
}

/* 侧边栏 */
.calendar-sidebar {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.log-detail-card,
.month-stats-card {
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  gap: 8px;
}

.card-header > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 日志详情 */
.log-detail {
  padding: 8px 0;
}

.log-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0 0 12px 0;
}

.log-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.log-time {
  font-size: 13px;
  color: #999;
}

.log-content {
  font-size: 14px;
  line-height: 1.8;
  color: #666;
  white-space: pre-wrap;
  word-break: break-word;
  margin-bottom: 20px;
  max-height: 300px;
  overflow-y: auto;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
}

.log-actions {
  display: flex;
  gap: 12px;
}

/* 月度统计 */
.month-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  padding: 16px 0;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #667eea;
}

/* 响应式 */
@media (max-width: 1200px) {
  .calendar-content {
    grid-template-columns: 1fr;
  }

  .calendar-sidebar {
    order: 2;
  }

  .calendar-main {
    order: 1;
  }
}

@media (max-width: 768px) {
  .calendar-header {
    padding: 16px 20px;
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .day-cell {
    padding: 4px;
  }

  .day-number {
    font-size: 14px;
  }

  .month-stats {
    grid-template-columns: 1fr;
  }
}

/* Element Plus 样式覆盖 */
:deep(.el-card__header) {
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.el-badge__content) {
  background: #667eea;
}

/* 深色模式优化 */
html.dark .calendar-container {
  background: var(--bg-secondary);
}

html.dark .calendar-header {
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

html.dark .header-left h1 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .calendar-main {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .month-display {
  color: #ffffff !important;
  font-weight: 700 !important;
  background: var(--bg-tertiary);
}

html.dark .weekday {
  color: #d1d1d6 !important;
  font-weight: 700;
}

html.dark .day-cell {
  background: var(--bg-tertiary);
  border: 2px solid var(--border-color);
}

html.dark .day-cell:hover {
  background: var(--hover-bg);
}

html.dark .day-cell.is-today {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
}

html.dark .day-cell.has-log {
  background: rgba(102, 126, 234, 0.2);
  border-color: #667eea;
}

html.dark .day-number {
  color: #ffffff !important;
  font-weight: 600;
}

html.dark .card-header {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .card-header span {
  color: #ffffff !important;
}

html.dark .log-title {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .log-meta {
  color: #d1d1d6 !important;
}

html.dark .log-time {
  color: #98989d !important;
}

html.dark .log-content {
  background: var(--bg-tertiary);
  color: #d1d1d6;
  border: 1px solid var(--border-color);
}

html.dark .stat-label {
  color: #98989d !important;
}

html.dark .stat-value {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark :deep(.el-card__header) {
  background: var(--bg-tertiary) !important;
  border-bottom: 1px solid var(--border-color) !important;
  color: #ffffff !important;
}

html.dark :deep(.el-badge__content) {
  background: #667eea;
  color: #ffffff;
  font-weight: 700;
}
</style>
