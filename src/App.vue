<template>
  <el-config-provider :locale="locale" :key="currentLanguage">
    <router-view />
    <NotificationDialog v-model="showNotificationDialog" />
  </el-config-provider>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { ElConfigProvider } from 'element-plus'
import { useTaskStore } from './stores/task'
import { useLocaleStore } from './stores/locale'
import { notificationService } from './services/notification'
import NotificationDialog from './components/NotificationDialog.vue'

const taskStore = useTaskStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取响应式引用
const { locale, currentLanguage } = storeToRefs(localeStore)

// 添加 watch 来调试 locale 变化
watch(locale, (newLocale) => {
  console.log('🎨 App.vue - locale 已变化:', newLocale.name)
}, { immediate: true })

watch(currentLanguage, (newLang) => {
  console.log('🎨 App.vue - currentLanguage 已变化:', newLang)
}, { immediate: true })

const showNotificationDialog = ref(false)

// 检查是否应该显示通知对话框
const checkAndShowNotification = () => {
  // 检查是否有逾期或即将到期的任务
  const hasOverdue = taskStore.overdueTasks.length > 0
  const hasUpcoming = taskStore.upcomingTasks.length > 0

  if (hasOverdue || hasUpcoming) {
    // 检查今天是否已经设置不再提醒
    const skipDate = localStorage.getItem('notification_skip_date')
    const today = new Date().toDateString()

    if (skipDate !== today) {
      showNotificationDialog.value = true
    }
  }
}

onMounted(async () => {
  console.log('📱 App.vue onMounted 开始执行')

  // 请求通知权限
  console.log('🔔 准备请求通知权限...')
  try {
    await notificationService.requestPermission()
    console.log('🔔 通知权限请求完成')
  } catch (error) {
    console.error('🔔 通知权限请求失败:', error)
  }

  // 启动任务到期检查（每5分钟检查一次）
  console.log('⏰ 启动任务提醒系统...')
  taskStore.startTaskNotifications(5)

  // 检查日报提醒是否启用
  const dailyReminderEnabled = localStorage.getItem('daily_reminder_enabled')
  if (dailyReminderEnabled === null || dailyReminderEnabled === 'true') {
    // 启动日报提醒（默认启用）
    console.log('📝 启动日报提醒系统...')
    notificationService.startDailyReportReminder()
  } else {
    console.log('📝 日报提醒已被用户禁用，跳过启动')
  }

  // 延迟3秒后显示初始通知对话框（避免启动时立即弹出）
  setTimeout(() => {
    checkAndShowNotification()
  }, 3000)

  // 每30分钟检查一次是否需要显示应用内通知对话框
  const dialogCheckInterval = setInterval(() => {
    checkAndShowNotification()
  }, 30 * 60 * 1000)

  // 保存 interval ID 以便清理
  ;(window as any).__dialogCheckInterval = dialogCheckInterval

  console.log('✅ App.vue onMounted 完成')
})

onUnmounted(() => {
  // 停止任务到期检查
  taskStore.stopTaskNotifications()

  // 停止日报提醒
  notificationService.stopDailyReportReminder()

  // 清理对话框检查定时器
  if ((window as any).__dialogCheckInterval) {
    clearInterval((window as any).__dialogCheckInterval)
  }
})

// 这是应用的根组件，所有页面都通过 router-view 渲染
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  /* 浅色主题 */
  --bg-primary: #ffffff;
  --bg-secondary: #f8f9fa;
  --bg-tertiary: #e9ecef;
  --text-primary: #333333;
  --text-secondary: #666666;
  --text-tertiary: #999999;
  --border-color: #e0e0e0;
  --shadow: rgba(0, 0, 0, 0.1);
  --hover-bg: #f5f5f5;
}

html.dark {
  /* 深色主题 - 高对比度优化配色 */
  --bg-primary: #1c1c1e;      /* 主背景 - 稍微亮一点 */
  --bg-secondary: #0d0d0d;    /* 次要背景 - 更深 */
  --bg-tertiary: #2c2c2e;     /* 第三背景 - 更明显的层次 */
  --text-primary: #ffffff;    /* 主文字 - 纯白，最高对比度 */
  --text-secondary: #d1d1d6;  /* 次要文字 - 高对比度灰色 */
  --text-tertiary: #98989d;   /* 第三文字 - 中等对比度灰色 */
  --border-color: #38383a;    /* 边框 - 更明显 */
  --shadow: rgba(0, 0, 0, 0.6);
  --hover-bg: #3a3a3c;        /* 悬停背景 - 更明显的反馈 */
  --disabled-text: #636366;   /* 禁用文字 */
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: var(--bg-secondary);
  color: var(--text-primary);
  transition: background-color 0.3s ease, color 0.3s ease;
}

#app {
  width: 100%;
  min-height: 100vh;
}

/* Element Plus 深色主题适配 - 高对比度优化 */

/* 全局标题优化 */
html.dark h1,
html.dark h2,
html.dark h3,
html.dark h4,
html.dark h5,
html.dark h6 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

/* 卡片组件 */
html.dark .el-card {
  background-color: var(--bg-primary);
  border-color: var(--border-color);
  color: var(--text-primary);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.3);
}

html.dark .el-card__header {
  background-color: var(--bg-tertiary);
  border-bottom-color: var(--border-color);
  color: #ffffff !important;
  font-weight: 700;
}

html.dark .el-card__header * {
  color: #ffffff !important;
}

/* 输入框 */
html.dark .el-input__wrapper {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
  box-shadow: none;
}

html.dark .el-input__wrapper:hover {
  border-color: #409eff;
  background-color: #333336;
}

html.dark .el-input__wrapper.is-focus {
  border-color: #409eff;
  box-shadow: 0 0 0 1px #409eff inset;
  background-color: #333336;
}

html.dark .el-input__inner {
  color: #ffffff !important;
  font-weight: 500;
}

html.dark .el-input__inner::placeholder {
  color: var(--text-tertiary);
}

html.dark .el-input.is-disabled .el-input__inner {
  color: var(--disabled-text);
}

/* 按钮优化 - 最高优先级 */
html.dark .el-button {
  border-color: var(--border-color);
  background-color: var(--bg-tertiary);
  color: #ffffff !important;
  font-weight: 600 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

html.dark .el-button span {
  color: #ffffff !important;
}

html.dark .el-button:hover:not(.is-disabled) {
  background-color: var(--hover-bg);
  border-color: #66b1ff;
  color: #ffffff !important;
}

html.dark .el-button:hover:not(.is-disabled) span {
  color: #ffffff !important;
}

/* 主按钮 */
html.dark .el-button--primary {
  background-color: #409eff !important;
  border-color: #409eff !important;
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .el-button--primary span {
  color: #ffffff !important;
}

html.dark .el-button--primary:hover:not(.is-disabled) {
  background-color: #66b1ff !important;
  border-color: #66b1ff !important;
  color: #ffffff !important;
}

html.dark .el-button--primary:hover:not(.is-disabled) span {
  color: #ffffff !important;
}

/* 危险按钮 */
html.dark .el-button--danger {
  background-color: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .el-button--danger span {
  color: #ffffff !important;
}

html.dark .el-button--danger:hover:not(.is-disabled) {
  background-color: #f78989 !important;
  border-color: #f78989 !important;
  color: #ffffff !important;
}

html.dark .el-button--danger:hover:not(.is-disabled) span {
  color: #ffffff !important;
}

/* 警告按钮 */
html.dark .el-button--warning {
  background-color: #e6a23c !important;
  border-color: #e6a23c !important;
  color: #ffffff !important;
  font-weight: 700 !important;
}

html.dark .el-button--warning span {
  color: #ffffff !important;
}

html.dark .el-button--warning:hover:not(.is-disabled) {
  background-color: #ebb563 !important;
  border-color: #ebb563 !important;
  color: #ffffff !important;
}

html.dark .el-button--warning:hover:not(.is-disabled) span {
  color: #ffffff !important;
}

/* Plain按钮 */
html.dark .el-button.is-plain {
  background-color: transparent;
  border-color: var(--border-color);
  color: #ffffff !important;
}

html.dark .el-button.is-plain span {
  color: #ffffff !important;
}

html.dark .el-button--primary.is-plain {
  color: #66b1ff !important;
  border-color: #66b1ff;
}

html.dark .el-button--primary.is-plain span {
  color: #66b1ff !important;
}

html.dark .el-button--primary.is-plain:hover:not(.is-disabled) {
  background-color: rgba(64, 158, 255, 0.2);
  border-color: #66b1ff;
  color: #ffffff !important;
}

html.dark .el-button--primary.is-plain:hover:not(.is-disabled) span {
  color: #ffffff !important;
}

html.dark .el-button--danger.is-plain {
  color: #f89898 !important;
  border-color: #f89898;
}

html.dark .el-button--danger.is-plain span {
  color: #f89898 !important;
}

html.dark .el-button--warning.is-plain {
  color: #ebb563 !important;
  border-color: #ebb563;
}

html.dark .el-button--warning.is-plain span {
  color: #ebb563 !important;
}

/* Text按钮 */
html.dark .el-button.is-text {
  color: #66b1ff !important;
}

html.dark .el-button.is-text span {
  color: #66b1ff !important;
}

/* 对话框 */
html.dark .el-dialog {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

html.dark .el-dialog__header {
  border-bottom: 1px solid var(--border-color);
  background-color: var(--bg-tertiary);
}

html.dark .el-dialog__title {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .el-dialog__close {
  color: var(--text-secondary);
}

html.dark .el-dialog__close:hover {
  color: #ffffff;
}

html.dark .el-form-item__label {
  color: #d1d1d6 !important;
  font-weight: 600;
}

html.dark .el-select__wrapper {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
  box-shadow: none;
}

html.dark .el-select__wrapper:hover {
  border-color: #409eff;
}

html.dark .el-select__placeholder {
  color: var(--text-tertiary);
}

html.dark .el-select-dropdown {
  background-color: var(--bg-primary);
  border-color: var(--border-color);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
}

html.dark .el-select-dropdown__item {
  color: var(--text-primary);
}

html.dark .el-select-dropdown__item:hover {
  background-color: var(--hover-bg);
}

html.dark .el-select-dropdown__item.is-selected {
  color: #409eff;
  font-weight: 600;
}

html.dark .el-radio__label {
  color: var(--text-primary);
  font-weight: 500;
}

html.dark .el-radio__input.is-checked + .el-radio__label {
  color: #409eff;
}

html.dark .el-radio__inner {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
}

html.dark .el-radio__input.is-checked .el-radio__inner {
  background-color: #409eff;
  border-color: #409eff;
}

html.dark .el-switch__core {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
}

html.dark .el-switch.is-checked .el-switch__core {
  background-color: #409eff;
  border-color: #409eff;
}

html.dark .el-time-picker {
  background-color: var(--bg-primary);
  border-color: var(--border-color);
}

html.dark .el-picker-panel {
  background-color: var(--bg-primary);
  border-color: var(--border-color);
  color: var(--text-primary);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
}

html.dark .el-picker-panel__footer {
  background-color: var(--bg-tertiary);
  border-top-color: var(--border-color);
}

html.dark .el-date-picker__header-label,
html.dark .el-time-spinner__item {
  color: var(--text-primary);
}

html.dark .el-divider {
  background-color: var(--border-color);
}

html.dark .el-avatar {
  background-color: var(--bg-tertiary);
  color: var(--text-primary);
  border: 2px solid var(--border-color);
}

html.dark .el-alert {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
}

html.dark .el-alert__title {
  color: var(--text-primary);
  font-weight: 600;
}

html.dark .el-alert__description {
  color: var(--text-secondary);
}

html.dark .el-alert--warning {
  background-color: rgba(230, 162, 60, 0.15);
  border-color: rgba(230, 162, 60, 0.4);
}

html.dark .el-alert--warning .el-alert__title {
  color: #ebb563;
}

html.dark .el-alert--error {
  background-color: rgba(245, 108, 108, 0.15);
  border-color: rgba(245, 108, 108, 0.4);
}

html.dark .el-alert--error .el-alert__title {
  color: #f89898;
}

html.dark .el-upload {
  border-color: var(--border-color);
  background-color: var(--bg-tertiary);
}

html.dark .el-upload:hover {
  border-color: #409eff;
}

html.dark .el-message {
  background-color: var(--bg-primary);
  border-color: var(--border-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

html.dark .el-message__content {
  color: var(--text-primary);
  font-weight: 500;
}

html.dark .el-table {
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

html.dark .el-table th,
html.dark .el-table tr {
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

html.dark .el-table--striped .el-table__body tr.el-table__row--striped td {
  background-color: var(--bg-tertiary);
}

html.dark .el-table__body tr:hover > td {
  background-color: var(--hover-bg);
}

html.dark .el-table td,
html.dark .el-table th.is-leaf {
  border-bottom-color: var(--border-color);
}

html.dark .el-table--border::after,
html.dark .el-table--group::after,
html.dark .el-table::before {
  background-color: var(--border-color);
}

/* 滚动条美化 - 深色主题 */
html.dark ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

html.dark ::-webkit-scrollbar-track {
  background: var(--bg-secondary);
  border-radius: 5px;
}

html.dark ::-webkit-scrollbar-thumb {
  background: #555;
  border-radius: 5px;
  border: 2px solid var(--bg-secondary);
}

html.dark ::-webkit-scrollbar-thumb:hover {
  background: #666;
}

html.dark ::-webkit-scrollbar-thumb:active {
  background: #777;
}

/* 文本选择颜色优化 */
html.dark ::selection {
  background-color: rgba(64, 158, 255, 0.3);
  color: var(--text-primary);
}

html.dark ::-moz-selection {
  background-color: rgba(64, 158, 255, 0.3);
  color: var(--text-primary);
}

/* 只禁用时间选择器内部的 tooltip，不影响下拉面板 */
.el-time-panel .el-tooltip__popper,
.el-picker-panel .el-tooltip__popper {
  display: none !important;
  visibility: hidden !important;
}

/* 确保时间选择器的交互正常 */
.el-time-spinner__arrow {
  cursor: pointer !important;
}

.el-time-spinner__item {
  cursor: pointer !important;
}

/* 禁用状态优化 */
html.dark .is-disabled,
html.dark .is-disabled * {
  color: var(--disabled-text) !important;
}

/* 链接颜色优化 */
html.dark a {
  color: #66b1ff;
}

html.dark a:hover {
  color: #409eff;
}

/* Textarea优化 */
html.dark .el-textarea__inner {
  background-color: var(--bg-tertiary);
  border-color: var(--border-color);
  color: var(--text-primary);
}

html.dark .el-textarea__inner:hover {
  border-color: #409eff;
}

html.dark .el-textarea__inner:focus {
  border-color: #409eff;
  background-color: #333336;
}
</style>
