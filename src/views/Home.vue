<template>
  <div class="home-container">
    <!-- 顶部导航栏 -->
    <div class="home-header">
      <div class="header-left">
        <div class="logo-wrapper">
          <el-icon :size="32" color="#667eea"><Calendar /></el-icon>
          <h1>{{ t('home.title') }}</h1>
        </div>
      </div>
      <div class="user-info">
        <el-avatar :size="40" class="user-avatar" @click="router.push('/settings')" style="cursor: pointer;" :src="authStore.user?.avatar">
          {{ userInitial }}
        </el-avatar>
        <span class="username">{{ authStore.user?.username }}</span>
        <el-button type="danger" plain @click="handleLogout">{{ t('common.logout') }}</el-button>
      </div>
    </div>

    <!-- 欢迎区域 -->
    <div class="welcome-section">
      <div class="welcome-content">
        <h2 class="welcome-title">
          {{ t('home.welcome') }}，<span class="highlight">{{ authStore.user?.username }}</span>！
        </h2>
        <p class="welcome-subtitle">{{ t('home.welcomeSubtitle') }}</p>
      </div>
      <div class="welcome-decoration">
        <div class="decoration-circle circle-1"></div>
        <div class="decoration-circle circle-2"></div>
        <div class="decoration-circle circle-3"></div>
      </div>
    </div>

    <!-- 功能卡片 -->
    <div class="home-content">
      <div class="section-header">
        <h3>{{ t('home.coreFunctions') }}</h3>
        <p>{{ t('home.exploreFunctions') }}</p>
      </div>

      <div class="feature-grid">
        <div
          class="feature-card"
          v-for="(feature, index) in features"
          :key="index"
          @click="handleFeatureClick(feature)"
        >
          <div class="feature-icon" :style="{ background: feature.gradient }">
            <el-icon :size="32"><component :is="feature.icon" /></el-icon>
          </div>
          <div class="feature-content">
            <h4>{{ feature.title }}</h4>
            <p>{{ feature.description }}</p>
          </div>
          <div class="feature-action">
            <el-button text type="primary" :disabled="!feature.available">
              {{ feature.available ? t('common.useNow') : t('common.comingSoon') }}
              <el-icon class="action-icon"><ArrowRight /></el-icon>
            </el-button>
          </div>
        </div>
      </div>

      <!-- 日志板块 -->
      <div class="daily-log-section">
        <div class="section-header">
          <div>
            <h3>{{ t('home.dailyLog') }}</h3>
            <p>{{ t('home.recordEveryDay') }}</p>
          </div>
          <el-button type="primary" plain @click="showAllLogs">
            {{ t('common.viewAll') }}
            <el-icon class="ml-1"><ArrowRight /></el-icon>
          </el-button>
        </div>

        <div class="log-content-grid">
          <!-- 今日日志编辑器 -->
          <el-card class="log-editor-card">
            <template #header>
              <div class="log-card-header">
                <div class="log-date">
                  <el-icon><Calendar /></el-icon>
                  <span>{{ todayDate }}</span>
                </div>
                <el-tag :type="todayLog.saved ? 'success' : 'info'" size="small">
                  {{ todayLog.saved ? t('home.saved') : t('home.unsaved') }}
                </el-tag>
              </div>
            </template>

            <div class="log-editor">
              <el-input
                v-model="todayLog.title"
                placeholder="今天的标题..."
                size="large"
                class="log-title-input"
              />
              <el-input
                v-model="todayLog.content"
                type="textarea"
                :rows="8"
                placeholder="记录今天发生的事情、收获、感悟..."
                class="log-content-input"
              />
              <div class="log-actions">
                <el-button type="success" @click="generateDailyReport">
                  <el-icon><MagicStick /></el-icon>
                  一键生成日报
                </el-button>
                <el-button type="primary" @click="saveTodayLog">
                  <el-icon><Check /></el-icon>
                  保存日志
                </el-button>
                <el-button @click="clearTodayLog">
                  清空
                </el-button>
              </div>
            </div>
          </el-card>

          <!-- 最近日志列表 -->
          <el-card class="recent-logs-card">
            <template #header>
              <div class="log-card-header">
                <div>
                  <el-icon><Document /></el-icon>
                  <span>最近记录</span>
                </div>
              </div>
            </template>

            <div class="recent-logs">
              <el-empty
                v-if="recentLogs.length === 0"
                description="暂无日志记录"
                :image-size="120"
              >
                <el-button type="primary" @click="focusEditor">开始写第一篇日志</el-button>
              </el-empty>

              <div v-else class="log-list">
                <div
                  class="log-item"
                  v-for="log in recentLogs"
                  :key="log.id"
                  @click="viewLog(log)"
                >
                  <div class="log-item-header">
                    <h4>{{ log.title || '无标题' }}</h4>
                    <span class="log-item-date">{{ log.date }}</span>
                  </div>
                  <p class="log-item-preview">{{ log.preview }}</p>
                  <div class="log-item-footer">
                    <el-tag size="small">{{ log.wordCount }} 字</el-tag>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </div>
      </div>

      <!-- 统计卡片 -->
      <div class="stats-section">
        <div class="section-header">
          <h3>快速统计</h3>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
              <el-icon :size="24"><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ taskStore.stats.total }}</div>
              <div class="stat-label">总任务数</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
              <el-icon :size="24"><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ taskStore.stats.inProgress }}</div>
              <div class="stat-label">进行中</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
              <el-icon :size="24"><Check /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ taskStore.stats.completed }}</div>
              <div class="stat-label">已完成</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
              <el-icon :size="24"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ taskStore.stats.completionRate }}%</div>
              <div class="stat-label">完成率</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import {
  Document,
  Calendar,
  Bell,
  User,
  ArrowRight,
  Clock,
  Check,
  TrendCharts,
  MagicStick
} from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import { useLogStore } from '../stores/log'
import { useTaskStore } from '../stores/task'
import { useLocaleStore } from '../stores/locale'

const router = useRouter()
const authStore = useAuthStore()
const logStore = useLogStore()
const taskStore = useTaskStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取翻译函数
const { t } = storeToRefs(localeStore)

// 用户名首字母
const userInitial = computed(() => {
  return authStore.user?.username?.charAt(0).toUpperCase() || 'U'
})

// 功能列表
const features = computed(() => [
  {
    icon: Document,
    title: t.value('home.features.taskManagement.title'),
    description: t.value('home.features.taskManagement.description'),
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    available: true,
    route: '/tasks'
  },
  {
    icon: Calendar,
    title: t.value('home.features.calendar.title'),
    description: t.value('home.features.calendar.description'),
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    available: true,
    route: '/calendar'
  },
  {
    icon: Bell,
    title: t.value('home.features.reminder.title'),
    description: t.value('home.features.reminder.description'),
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    available: true,
    route: '/reminder'
  },
  {
    icon: User,
    title: t.value('home.features.settings.title'),
    description: t.value('home.features.settings.description'),
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    available: true,
    route: '/settings'
  }
])

// 今日日期
const todayDate = computed(() => {
  const now = new Date()
  return now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
})

// 今日日志
const todayLog = reactive({
  title: '',
  content: '',
  saved: false
})

// 最近日志列表
const recentLogs = computed(() => {
  return logStore.getRecentLogs(5).map(log => ({
    ...log,
    preview: log.content.substring(0, 100) + (log.content.length > 100 ? '...' : '')
  }))
})

// 加载今天已有的日志
onMounted(() => {
  // 确保日志数据已加载
  if (authStore.user) {
    logStore.loadLogs(true)
    console.log('✅ [HOME] Home页面加载，用户ID:', authStore.user.id)
  }

  const existingLog = logStore.getTodayLog
  if (existingLog) {
    todayLog.title = existingLog.title
    todayLog.content = existingLog.content
    todayLog.saved = true
  }
})

// 功能卡片点击事件
const handleFeatureClick = (feature: any) => {
  if (feature.available && feature.route) {
    router.push(feature.route)
  } else if (!feature.available) {
    ElMessage.info('该功能即将上线，敬请期待')
  }
}

// 保存今日日志
const saveTodayLog = () => {
  if (!todayLog.title.trim() && !todayLog.content.trim()) {
    ElMessage.warning('请输入日志内容')
    return
  }

  const today = new Date().toLocaleDateString('zh-CN')
  const existingLog = logStore.getTodayLog

  if (existingLog) {
    // 更新今天的日志
    logStore.updateLog(existingLog.id, {
      title: todayLog.title,
      content: todayLog.content
    })
    ElMessage.success('日志更新成功')
  } else {
    // 添加新日志
    logStore.addLog({
      title: todayLog.title,
      content: todayLog.content,
      date: today
    })
    ElMessage.success('日志保存成功')
  }

  todayLog.saved = true
}

// 清空今日日志
const clearTodayLog = () => {
  todayLog.title = ''
  todayLog.content = ''
  todayLog.saved = false
}

// 一键生成日报总结
const generateDailyReport = () => {
  try {
    // 调用 logStore 的自动生成方法
    const summary = logStore.generateDailySummary()

    // 设置今天的标题和内容
    const today = new Date().toLocaleDateString('zh-CN')
    todayLog.title = `${today} 工作日报`
    todayLog.content = summary
    todayLog.saved = false

    ElMessage.success('日报总结已自动生成，您可以继续编辑后保存')
  } catch (error) {
    console.error('生成日报失败:', error)
    ElMessage.error('生成日报失败，请稍后重试')
  }
}

// 查看日志详情
const viewLog = (log: any) => {
  ElMessage.info('日志详情功能开发中')
  console.log('查看日志:', log)
}

// 查看全部日志
const showAllLogs = () => {
  ElMessage.info('日志列表页面开发中')
}

// 聚焦编辑器
const focusEditor = () => {
  // 滚动到编辑器位置
  const editor = document.querySelector('.log-editor-card')
  editor?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

// 退出登录
const handleLogout = async () => {
  try {
    await authStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  } catch (error) {
    console.error('退出登录失败:', error)
    ElMessage.error('退出登录失败')
  }
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%);
}

/* 顶部导航栏 */
.home-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 20px 40px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(10px);
}

.header-left {
  display: flex;
  align-items: center;
}

.logo-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-wrapper h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  font-weight: 600;
}

.username {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

/* 欢迎区域 */
.welcome-section {
  position: relative;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60px 40px;
  overflow: hidden;
}

.welcome-content {
  position: relative;
  z-index: 2;
  max-width: 1200px;
  margin: 0 auto;
}

.welcome-title {
  font-size: 36px;
  font-weight: 700;
  color: white;
  margin: 0 0 12px 0;
  line-height: 1.3;
}

.welcome-title .highlight {
  position: relative;
  display: inline-block;
}

.welcome-title .highlight::after {
  content: '';
  position: absolute;
  bottom: 4px;
  left: 0;
  right: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 2px;
}

.welcome-subtitle {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

.welcome-decoration {
  position: absolute;
  top: 0;
  right: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.decoration-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  animation: float 20s infinite ease-in-out;
}

.circle-1 {
  width: 300px;
  height: 300px;
  top: -100px;
  right: -50px;
  animation-delay: 0s;
}

.circle-2 {
  width: 200px;
  height: 200px;
  top: 50%;
  right: 10%;
  animation-delay: 2s;
}

.circle-3 {
  width: 150px;
  height: 150px;
  bottom: -50px;
  right: 30%;
  animation-delay: 4s;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0) scale(1);
  }
  50% {
    transform: translateY(-30px) scale(1.05);
  }
}

/* 主内容区域 */
.home-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
}

.section-header {
  margin-bottom: 24px;
}

.section-header h3 {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  margin: 0 0 8px 0;
}

.section-header p {
  font-size: 14px;
  color: #666;
  margin: 0;
}

/* 功能卡片网格 */
.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 48px;
}

.feature-card {
  background: white;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.feature-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, transparent, rgba(102, 126, 234, 0.5), transparent);
  transform: translateX(-100%);
  transition: transform 0.6s;
}

.feature-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 28px rgba(102, 126, 234, 0.25);
}

.feature-card:hover::before {
  transform: translateX(100%);
}

.feature-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  color: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.feature-content h4 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0 0 8px 0;
}

.feature-content p {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  margin: 0 0 20px 0;
}

.feature-action {
  display: flex;
  align-items: center;
}

.action-icon {
  margin-left: 4px;
  transition: transform 0.3s;
}

.feature-card:hover .action-icon {
  transform: translateX(4px);
}

/* 日志板块 */
.daily-log-section {
  margin-bottom: 48px;
}

.daily-log-section .section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.log-content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.log-editor-card,
.recent-logs-card {
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.log-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.log-card-header > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.log-date {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #667eea;
}

.log-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.log-title-input {
  font-size: 16px;
  font-weight: 600;
}

.log-title-input :deep(.el-input__wrapper) {
  border: none;
  box-shadow: none;
  background: #f8f9fa;
  padding: 12px 16px;
}

.log-title-input :deep(.el-input__inner) {
  font-size: 16px;
  font-weight: 600;
}

.log-content-input :deep(.el-textarea__inner) {
  border: none;
  box-shadow: none;
  background: #f8f9fa;
  padding: 16px;
  font-size: 14px;
  line-height: 1.8;
  resize: none;
}

.log-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

/* 最近日志 */
.recent-logs {
  min-height: 400px;
  display: flex;
  flex-direction: column;
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.log-item {
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.log-item:hover {
  background: #e9ecef;
  transform: translateX(4px);
}

.log-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.log-item-header h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.log-item-date {
  font-size: 12px;
  color: #999;
}

.log-item-preview {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #666;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.log-item-footer {
  display: flex;
  justify-content: flex-start;
}

/* 工具类 */
.ml-1 {
  margin-left: 4px;
}

/* 统计卡片 */
.stats-section {
  margin-top: 48px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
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

/* 响应式设计 */
@media (max-width: 768px) {
  .home-header {
    padding: 16px 20px;
  }

  .logo-wrapper h1 {
    font-size: 18px;
  }

  .welcome-section {
    padding: 40px 20px;
  }

  .welcome-title {
    font-size: 28px;
  }

  .welcome-subtitle {
    font-size: 16px;
  }

  .feature-grid {
    grid-template-columns: 1fr;
  }

  .log-content-grid {
    grid-template-columns: 1fr;
  }

  .log-editor-card {
    order: 1;
  }

  .recent-logs-card {
    order: 2;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* 深色模式优化 */
html.dark .home-container {
  background: var(--bg-secondary);
}

html.dark .home-header {
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

html.dark .logo-wrapper h1 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

html.dark .username {
  color: #ffffff !important;
  font-weight: 600;
}

/* 首页按钮优化 - 最高优先级 */
html.dark .home-header .el-button--danger.is-plain {
  background-color: rgba(245, 108, 108, 0.15) !important;
  border-color: #f89898 !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .home-header .el-button--danger.is-plain span {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .home-header .el-button--danger.is-plain:hover {
  background-color: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #ffffff !important;
}

html.dark .welcome-section .el-button--primary {
  background-color: #409eff !important;
  border-color: #409eff !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4) !important;
}

html.dark .welcome-section .el-button--primary span {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .welcome-section .el-button--primary:hover {
  background-color: #66b1ff !important;
  border-color: #66b1ff !important;
  box-shadow: 0 6px 16px rgba(102, 177, 255, 0.5) !important;
}

html.dark .section-header h3 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .section-header p {
  color: #d1d1d6 !important;
}

html.dark .feature-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
}

html.dark .feature-card:hover {
  background: var(--bg-tertiary);
  box-shadow: 0 12px 28px rgba(102, 126, 234, 0.4);
}

html.dark .feature-content h4 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .feature-content p {
  color: #d1d1d6 !important;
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

html.dark .log-card-header {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .log-card-header span {
  color: #ffffff !important;
}

html.dark .log-item {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
}

html.dark .log-item:hover {
  background: var(--hover-bg);
}

html.dark .log-item-header h4 {
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .log-item-date {
  color: #98989d !important;
}

html.dark .log-item-preview {
  color: #d1d1d6 !important;
}

html.dark .log-title-input :deep(.el-input__wrapper) {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
}

html.dark .log-content-input :deep(.el-textarea__inner) {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  color: #ffffff;
}

html.dark :deep(.el-card__header) {
  background: var(--bg-tertiary) !important;
  border-bottom: 1px solid var(--border-color) !important;
}

/* 日志编辑器按钮优化 */
html.dark .log-actions .el-button--primary {
  background-color: #409eff !important;
  border-color: #409eff !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .log-actions .el-button--primary span {
  color: #ffffff !important;
  font-weight: 700 !important;
}


html.dark .log-actions .el-button--success {
  background-color: #67c23a !important;
  border-color: #67c23a !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .log-actions .el-button--success span {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8) !important;
}

html.dark .log-actions .el-button--success:hover {
  background-color: #85ce61 !important;
  border-color: #85ce61 !important;
}
</style>
