<template>
  <div class="settings-container">
    <!-- 顶部导航 -->
    <div class="settings-header">
      <div class="header-left">
        <el-button text @click="router.back()">
          <el-icon :size="20"><ArrowLeft /></el-icon>
          {{ t('common.back') }}
        </el-button>
        <h1>{{ t('settings.title') }}</h1>
      </div>
    </div>

    <!-- 设置内容 -->
    <div class="settings-content">
      <!-- 个人信息卡片 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <el-icon><User /></el-icon>
            <span>{{ t('settings.profile.title') }}</span>
          </div>
        </template>

        <div class="profile-section">
          <!-- 头像 -->
          <div class="avatar-section">
            <el-avatar :size="80" class="user-avatar-large" :src="userInfo.avatar">
              {{ userInitial }}
            </el-avatar>
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              accept="image/*"
              :on-change="handleAvatarChange"
            >
              <el-button type="primary" plain size="small" class="change-avatar-btn">
                {{ t('settings.profile.changeAvatar') }}
              </el-button>
            </el-upload>
          </div>

          <!-- 用户信息表单 -->
          <div class="info-form">
            <el-form label-width="120px" label-position="left">
              <el-form-item :label="t('settings.profile.username')">
                <el-input
                  v-model="userInfo.username"
                  disabled
                  :placeholder="t('settings.profile.username')"
                />
              </el-form-item>
              <el-form-item :label="t('settings.profile.email')">
                <el-input
                  v-model="userInfo.email"
                  :placeholder="t('settings.profile.noEmail')"
                  disabled
                />
              </el-form-item>
              <el-form-item :label="t('settings.profile.registrationDate')">
                <el-input
                  :value="formatDate(userInfo.created_at)"
                  disabled
                />
              </el-form-item>
            </el-form>
          </div>
        </div>
      </el-card>

      <!-- 日报总结卡片 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <el-icon><Document /></el-icon>
            <span>日报总结</span>
          </div>
        </template>

        <div class="daily-summary">
          <div class="summary-stats">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                <el-icon><Edit /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ dailyStats.totalLogs }}</div>
                <div class="stat-label">总日志数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
                <el-icon><Calendar /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ dailyStats.continuousDays }}</div>
                <div class="stat-label">连续天数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
                <el-icon><TrendCharts /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ dailyStats.thisMonth }}</div>
                <div class="stat-label">本月记录</div>
              </div>
            </div>
          </div>

          <el-divider />

          <div class="summary-settings">
            <el-form label-width="120px">
              <el-form-item label="日报提醒">
                <el-switch v-model="dailySettings.reminder" />
              </el-form-item>
              <el-form-item label="提醒时间">
                <el-time-picker
                  v-model="dailySettings.reminderTime"
                  :disabled="!dailySettings.reminder"
                  placeholder="选择时间"
                  format="HH:mm"
                  :clearable="false"
                  :editable="false"
                  class="no-tooltip-picker"
                  @change="handleReminderTimeChange"
                />
              </el-form-item>
              <el-form-item label="自动总结">
                <el-switch v-model="dailySettings.autoSummary" />
              </el-form-item>
            </el-form>
          </div>
        </div>
      </el-card>

      <!-- 系统设置卡片 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <el-icon><Setting /></el-icon>
            <span>{{ t('settings.system.title') }}</span>
          </div>
        </template>

        <div class="system-settings">
          <el-form label-width="120px">
            <el-form-item :label="t('settings.system.theme')">
              <el-radio-group v-model="systemSettings.theme">
                <el-radio label="light">{{ t('settings.system.themeLight') }}</el-radio>
                <el-radio label="dark">{{ t('settings.system.themeDark') }}</el-radio>
                <el-radio label="auto">{{ t('settings.system.themeAuto') }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item :label="t('settings.system.language')">
              <el-select v-model="currentLanguage" :placeholder="t('settings.system.selectLanguage')" @change="handleLanguageChange">
                <el-option :label="t('settings.system.languageZhCN')" value="zh-CN" />
                <el-option :label="t('settings.system.languageEnUS')" value="en-US" />
              </el-select>
            </el-form-item>
            <el-form-item :label="t('settings.system.notification')">
              <el-switch v-model="systemSettings.notification" />
            </el-form-item>
            <el-form-item label="系统诊断">
              <el-button @click="showDiagnostics">
                <el-icon><View /></el-icon>
                查看提醒系统状态
              </el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-card>

      <!-- 系统诊断对话框 -->
      <el-dialog
        v-model="diagnosticsDialogVisible"
        title="系统诊断"
        width="600px"
      >
        <div class="diagnostics-content">
          <el-alert
            :title="diagnosticsData.permissionGranted ? '✅ 通知权限已授予' : '❌ 通知权限未授予'"
            :type="diagnosticsData.permissionGranted ? 'success' : 'error'"
            :closable="false"
            show-icon
            style="margin-bottom: 20px;"
          />

          <el-descriptions :column="1" border>
            <el-descriptions-item label="日报提醒状态">
              <el-tag :type="diagnosticsData.dailyReportEnabled ? 'success' : 'info'">
                {{ diagnosticsData.dailyReportEnabled ? '已启用' : '已禁用' }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="提醒时间">
              {{ diagnosticsData.reminderTimeStr }}
            </el-descriptions-item>
            <el-descriptions-item label="下次提醒">
              {{ diagnosticsData.nextReminderTimeStr }}
            </el-descriptions-item>
            <el-descriptions-item label="任务提醒统计">
              已设置 {{ diagnosticsData.scheduledTasksCount }} 个任务提醒
            </el-descriptions-item>
            <el-descriptions-item label="localStorage 设置">
              <div style="font-size: 12px; color: #666;">
                daily_reminder_enabled: {{ diagnosticsData.localStorageReminder || '未设置' }}<br>
                daily_report_time: {{ diagnosticsData.localStorageTime || '未设置' }}
              </div>
            </el-descriptions-item>
          </el-descriptions>

          <div style="margin-top: 16px; padding: 12px; background: #f5f7fa; border-radius: 4px;">
            <p style="margin: 0; font-size: 13px; color: #666;">
              💡 提示：如果提醒未按预期工作，请检查：<br>
              1. 通知权限是否已授予<br>
              2. 日报提醒是否已启用<br>
              3. 系统时间是否正确<br>
              4. 浏览器/应用是否允许后台运行
            </p>
          </div>
        </div>
      </el-dialog>

      <!-- 关于我们卡片 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <el-icon><InfoFilled /></el-icon>
            <span>关于我们</span>
          </div>
        </template>

        <div class="about-section">
          <div class="about-logo">
            <el-icon :size="60" color="#667eea"><Calendar /></el-icon>
          </div>
          <h3 class="about-title">任务规划系统</h3>
          <p class="about-version">版本 1.0.0</p>
          <p class="about-description">
            一个简洁高效的任务规划与日志管理系统，帮助您更好地管理时间，提高工作效率。
          </p>

          <el-divider />

          <div class="about-links">
            <el-button text type="primary">
              <el-icon><Link /></el-icon>
              官方网站
            </el-button>
            <el-button text type="primary">
              <el-icon><ChatDotRound /></el-icon>
              用户反馈
            </el-button>
            <el-button text type="primary">
              <el-icon><Document /></el-icon>
              使用文档
            </el-button>
          </div>

          <div class="about-footer">
            <p>© 2026 任务规划系统. All rights reserved.</p>
          </div>
        </div>
      </el-card>

      <!-- 危险操作卡片 -->
      <el-card class="settings-card danger-card">
        <template #header>
          <div class="card-header">
            <el-icon><Warning /></el-icon>
            <span>危险操作</span>
          </div>
        </template>

        <div class="danger-section">
          <div class="danger-item">
            <div class="danger-info">
              <h4>修改密码</h4>
              <p>定期修改密码以保护账户安全</p>
            </div>
            <el-button type="warning" plain @click="showChangePasswordDialog">修改密码</el-button>
          </div>

          <el-divider />

          <div class="danger-item">
            <div class="danger-info">
              <h4>清空数据</h4>
              <p>清空所有任务和日志数据（不可恢复）</p>
            </div>
            <el-button type="danger" plain @click="showClearDataDialog">清空数据</el-button>
          </div>

          <el-divider />

          <div class="danger-item">
            <div class="danger-info">
              <h4>注销账户</h4>
              <p>永久删除账户及所有数据（不可恢复）</p>
            </div>
            <el-button type="danger" @click="showDeleteAccountDialog">注销账户</el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 修改密码对话框 -->
    <el-dialog
      v-model="changePasswordDialogVisible"
      title="修改密码"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="changePasswordFormRef"
        :model="changePasswordForm"
        :rules="changePasswordRules"
        label-width="100px"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="changePasswordForm.oldPassword"
            type="password"
            placeholder="请输入旧密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="changePasswordForm.newPassword"
            type="password"
            placeholder="请输入新密码（至少6位）"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="changePasswordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="changePasswordDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="changingPassword" @click="handleChangePassword">
          确认修改
        </el-button>
      </template>
    </el-dialog>

    <!-- 清空数据确认对话框 -->
    <el-dialog
      v-model="clearDataDialogVisible"
      title="清空数据"
      width="500px"
      :close-on-click-modal="false"
    >
      <div style="padding: 20px 0;">
        <el-alert
          title="警告"
          type="warning"
          :closable="false"
          show-icon
          style="margin-bottom: 20px;"
        >
          <template #default>
            此操作将永久删除所有任务和日志数据，且无法恢复！
          </template>
        </el-alert>
        <p style="margin: 20px 0; font-size: 14px; color: #666;">
          请输入 <strong style="color: #f56c6c;">确认清空</strong> 以继续：
        </p>
        <el-input
          v-model="clearDataConfirmText"
          placeholder="请输入：确认清空"
        />
      </div>
      <template #footer>
        <el-button @click="clearDataDialogVisible = false">取消</el-button>
        <el-button
          type="danger"
          :loading="clearingData"
          :disabled="clearDataConfirmText !== '确认清空'"
          @click="handleClearData"
        >
          确认清空
        </el-button>
      </template>
    </el-dialog>

    <!-- 注销账号确认对话框 -->
    <el-dialog
      v-model="deleteAccountDialogVisible"
      title="注销账号"
      width="500px"
      :close-on-click-modal="false"
    >
      <div style="padding: 20px 0;">
        <el-alert
          title="危险操作"
          type="error"
          :closable="false"
          show-icon
          style="margin-bottom: 20px;"
        >
          <template #default>
            此操作将永久删除您的账号及所有数据，且无法恢复！
          </template>
        </el-alert>
        <el-form
          ref="deleteAccountFormRef"
          :model="deleteAccountForm"
          :rules="deleteAccountRules"
          label-width="80px"
          style="margin-top: 20px;"
        >
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="deleteAccountForm.password"
              type="password"
              placeholder="请输入密码以确认注销"
              show-password
            />
          </el-form-item>
          <el-form-item label="确认文本" prop="confirmText">
            <el-input
              v-model="deleteAccountForm.confirmText"
              placeholder="请输入：永久注销"
            />
            <div style="margin-top: 8px; font-size: 12px; color: #999;">
              请输入"永久注销"以确认
            </div>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="deleteAccountDialogVisible = false">取消</el-button>
        <el-button
          type="danger"
          :loading="deletingAccount"
          :disabled="deleteAccountForm.confirmText !== '永久注销'"
          @click="handleDeleteAccount"
        >
          确认注销
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  User,
  ArrowLeft,
  Document,
  Setting,
  InfoFilled,
  Warning,
  Calendar,
  Edit,
  TrendCharts,
  Link,
  ChatDotRound,
  View
} from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import { useLogStore } from '../stores/log'
import { useTaskStore } from '../stores/task'
import { useThemeStore } from '../stores/theme'
import { useLocaleStore, type LocaleType } from '../stores/locale'
import { notificationService } from '../services/notification'
import * as authApi from '../api/auth'

const router = useRouter()
const authStore = useAuthStore()
const logStore = useLogStore()
const themeStore = useThemeStore()
const localeStore = useLocaleStore()

// 从 localeStore 提取响应式引用
const { currentLanguage, t } = storeToRefs(localeStore)

// 用户信息
const userInfo = computed(() => ({
  username: authStore.user?.username || '',
  email: authStore.user?.email || '',
  avatar: authStore.user?.avatar || '',
  created_at: authStore.user?.created_at || null
}))

// 用户名首字母
const userInitial = computed(() => {
  return authStore.user?.username?.charAt(0).toUpperCase() || 'U'
})

// 日报统计 - 从 store 读取
const dailyStats = computed(() => logStore.stats)

// 日报设置
const dailySettings = reactive({
  reminder: true, // 默认开启日报提醒
  reminderTime: null as Date | null, // 提醒时间（Date对象）
  autoSummary: true // 默认开启自动总结
})

// 标记是否正在初始化（避免初始化时触发提示）
let isInitializing = true

// 初始化日报提醒时间
const initDailySettings = () => {
  const reminderTime = notificationService.getDailyReportTime()

  // 创建一个今天的Date对象，设置为指定的时分
  const today = new Date()
  today.setHours(reminderTime.hour, reminderTime.minute, 0, 0)
  dailySettings.reminderTime = today

  // 从 localStorage 加载设置
  const savedReminder = localStorage.getItem('daily_reminder_enabled')
  if (savedReminder !== null) {
    dailySettings.reminder = savedReminder === 'true'
  }

  const savedAutoSummary = localStorage.getItem('daily_auto_summary')
  if (savedAutoSummary !== null) {
    dailySettings.autoSummary = savedAutoSummary === 'true'
  }

  // 初始化完成后，允许显示提示
  setTimeout(() => {
    isInitializing = false
  }, 500)
}

// 监听日报提醒开关变化
watch(() => dailySettings.reminder, (enabled) => {
  localStorage.setItem('daily_reminder_enabled', enabled.toString())

  if (enabled) {
    // 如果开启了提醒，启动日报提醒
    notificationService.startDailyReportReminder()
    if (!isInitializing) {
      ElMessage.success('日报提醒已开启')
    }
  } else {
    // 如果关闭了提醒，停止日报提醒
    notificationService.stopDailyReportReminder()
    if (!isInitializing) {
      ElMessage.success('日报提醒已关闭')
    }
  }
})

// 监听日报提醒时间变化
watch(() => dailySettings.reminderTime, (newTime) => {
  if (!newTime || isInitializing) return

  // 从Date对象中提取小时和分钟
  const hour = newTime.getHours()
  const minute = newTime.getMinutes()

  if (isNaN(hour) || isNaN(minute)) {
    console.error('无效的时间格式:', newTime)
    return
  }

  // 更新通知服务的提醒时间（不显示提示）
  notificationService.setDailyReportTime(hour, minute)
})

// 处理时间选择器的change事件（只在点击确定时触发）
const handleReminderTimeChange = (newTime: Date | null) => {
  if (!newTime || isInitializing) return

  const hour = newTime.getHours()
  const minute = newTime.getMinutes()
  const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`

  // 只在这里显示提示
  ElMessage.success(`日报提醒时间已设置为 ${timeStr}`)
}

// 监听自动总结开关变化
watch(() => dailySettings.autoSummary, (enabled) => {
  if (isInitializing) return

  localStorage.setItem('daily_auto_summary', enabled.toString())
  ElMessage.success(enabled ? '自动总结已开启' : '自动总结已关闭')
})

// 初始化日报设置
initDailySettings()

// 系统设置
const systemSettings = reactive({
  theme: themeStore.themeMode,
  notification: true
})

// 监听主题变化并同步到store
watch(() => systemSettings.theme, (newTheme) => {
  if (isInitializing) return
  themeStore.setThemeMode(newTheme)
})

// 监听语言变化
const handleLanguageChange = (newLanguage: LocaleType) => {
  console.log('⚙️ Settings.vue - handleLanguageChange 触发:', newLanguage)
  console.log('🌐 Settings.vue - 调用 localeStore.setLanguage:', newLanguage)
  localeStore.setLanguage(newLanguage)
  // 切换后立即获取新的翻译函数
  const message = newLanguage === 'en-US' ? 'Language changed to English' : '语言已切换为中文'
  ElMessage.success(message)
}


// 系统诊断相关
const diagnosticsDialogVisible = ref(false)
const diagnosticsData = reactive({
  permissionGranted: false,
  dailyReportEnabled: false,
  reminderTimeStr: '',
  nextReminderTimeStr: '',
  scheduledTasksCount: 0,
  localStorageReminder: '',
  localStorageTime: ''
})

// 显示诊断信息
const showDiagnostics = () => {
  // 获取通知权限状态
  diagnosticsData.permissionGranted = notificationService.getPermissionStatus()

  // 获取日报提醒状态
  const dailyStatus = notificationService.getDailyReportStatus()
  diagnosticsData.dailyReportEnabled = dailyStatus.enabled
  diagnosticsData.reminderTimeStr = `${dailyStatus.reminderTime.hour.toString().padStart(2, '0')}:${dailyStatus.reminderTime.minute.toString().padStart(2, '0')}`

  if (dailyStatus.nextReminderTime) {
    diagnosticsData.nextReminderTimeStr = dailyStatus.nextReminderTime.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  } else {
    diagnosticsData.nextReminderTimeStr = '未设置（提醒已禁用）'
  }

  // 获取任务提醒统计
  const taskStats = notificationService.getTaskNotificationStats()
  diagnosticsData.scheduledTasksCount = taskStats.scheduledCount

  // 获取 localStorage 数据
  diagnosticsData.localStorageReminder = localStorage.getItem('daily_reminder_enabled') || '未设置（默认开启）'
  diagnosticsData.localStorageTime = localStorage.getItem('daily_report_time') || '未设置（默认18:00）'

  // 打印诊断信息到控制台
  console.log('📊 系统诊断信息:')
  console.log('  通知权限:', diagnosticsData.permissionGranted ? '✅ 已授予' : '❌ 未授予')
  console.log('  日报提醒状态:', diagnosticsData.dailyReportEnabled ? '✅ 已启用' : '❌ 已禁用')
  console.log('  提醒时间:', diagnosticsData.reminderTimeStr)
  console.log('  下次提醒:', diagnosticsData.nextReminderTimeStr)
  console.log('  已设置任务提醒数:', diagnosticsData.scheduledTasksCount)
  console.log('  localStorage - daily_reminder_enabled:', diagnosticsData.localStorageReminder)
  console.log('  localStorage - daily_report_time:', diagnosticsData.localStorageTime)

  diagnosticsDialogVisible.value = true
}

// 格式化日期
const formatDate = (date: any) => {
  if (!date) return '未知'
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// 头像上传相关
const handleAvatarChange = (file: any) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    const base64 = e.target?.result as string
    // 限制图片大小（2MB）
    if (base64.length > 2 * 1024 * 1024 * 1.37) { // base64比原文件大约37%
      ElMessage.error('图片大小不能超过2MB')
      return
    }
    authStore.updateAvatar(base64)
    ElMessage.success('头像更新成功')
  }
  reader.readAsDataURL(file.raw)
}

// 修改密码相关
const changePasswordDialogVisible = ref(false)
const changePasswordFormRef = ref<FormInstance>()
const changingPassword = ref(false)
const changePasswordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (_rule: any, value: any, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== changePasswordForm.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const changePasswordRules: FormRules = {
  oldPassword: [
    { required: true, message: '请输入旧密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const showChangePasswordDialog = () => {
  changePasswordDialogVisible.value = true
  // 重置表单
  changePasswordForm.oldPassword = ''
  changePasswordForm.newPassword = ''
  changePasswordForm.confirmPassword = ''
}

const handleChangePassword = async () => {
  if (!changePasswordFormRef.value) return

  await changePasswordFormRef.value.validate(async (valid) => {
    if (!valid) return

    if (!authStore.user?.id) {
      ElMessage.error('用户信息不存在')
      return
    }

    changingPassword.value = true

    try {
      const response = await authApi.changePassword({
        user_id: authStore.user.id,
        old_password: changePasswordForm.oldPassword,
        new_password: changePasswordForm.newPassword
      })

      if (response.success) {
        ElMessage.success('密码修改成功，请重新登录')
        changePasswordDialogVisible.value = false
        // 退出登录
        setTimeout(async () => {
          try {
            await authStore.logout()
            router.push('/login')
          } catch (error) {
            console.error('退出登录失败:', error)
          }
        }, 1500)
      } else {
        ElMessage.error(response.message || '密码修改失败')
      }
    } catch (error) {
      console.error('修改密码失败:', error)
      ElMessage.error('密码修改失败，请稍后重试')
    } finally {
      changingPassword.value = false
    }
  })
}

// 清空数据相关
const clearDataDialogVisible = ref(false)
const clearDataConfirmText = ref('')
const clearingData = ref(false)

const showClearDataDialog = () => {
  clearDataDialogVisible.value = true
  clearDataConfirmText.value = ''
}

const handleClearData = async () => {
  if (clearDataConfirmText.value !== '确认清空') {
    ElMessage.warning('请输入正确的确认文本')
    return
  }

  if (!authStore.user?.id) {
    ElMessage.error('用户信息不存在')
    return
  }

  clearingData.value = true

  try {
    const response = await authApi.clearUserData({
      user_id: authStore.user.id
    })

    if (response.success) {
      // 清空 localStorage 中的所有数据
      localStorage.removeItem('tasks')
      localStorage.removeItem('daily_logs')

      // 清空 store 中的数据
      const taskStore = useTaskStore()
      taskStore.clearTasks()
      logStore.clearLogs()

      ElMessage.success('数据清空成功')
      clearDataDialogVisible.value = false

      // 延迟刷新页面，让用户看到成功提示
      setTimeout(() => {
        window.location.reload()
      }, 1000)
    } else {
      ElMessage.error(response.message || '数据清空失败')
    }
  } catch (error) {
    console.error('清空数据失败:', error)
    ElMessage.error('数据清空失败，请稍后重试')
  } finally {
    clearingData.value = false
  }
}

// 注销账号相关
const deleteAccountDialogVisible = ref(false)
const deleteAccountFormRef = ref<FormInstance>()
const deletingAccount = ref(false)
const deleteAccountForm = reactive({
  password: '',
  confirmText: ''
})

const validateDeleteConfirmText = (_rule: any, value: any, callback: any) => {
  if (value === '') {
    callback(new Error('请输入确认文本'))
  } else if (value !== '永久注销') {
    callback(new Error('确认文本不正确'))
  } else {
    callback()
  }
}

const deleteAccountRules: FormRules = {
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ],
  confirmText: [
    { required: true, validator: validateDeleteConfirmText, trigger: 'blur' }
  ]
}

const showDeleteAccountDialog = () => {
  deleteAccountDialogVisible.value = true
  deleteAccountForm.password = ''
  deleteAccountForm.confirmText = ''
}

const handleDeleteAccount = async () => {
  if (!deleteAccountFormRef.value) return

  await deleteAccountFormRef.value.validate(async (valid) => {
    if (!valid) return

    if (!authStore.user?.id) {
      ElMessage.error('用户信息不存在')
      return
    }

    deletingAccount.value = true

    try {
      const response = await authApi.deleteAccount({
        user_id: authStore.user.id,
        password: deleteAccountForm.password
      })

      if (response.success) {
        ElMessage.success('账号已注销')
        deleteAccountDialogVisible.value = false

        // 清空所有本地数据
        localStorage.clear()

        // 延迟跳转到登录页
        setTimeout(async () => {
          try {
            await authStore.logout()
            router.push('/login')
          } catch (error) {
            console.error('退出登录失败:', error)
          }
        }, 1500)
      } else {
        ElMessage.error(response.message || '注销失败')
      }
    } catch (error) {
      console.error('注销账号失败:', error)
      ElMessage.error('注销账号失败，请稍后重试')
    } finally {
      deletingAccount.value = false
    }
  })
}
</script>

<style scoped>
.settings-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%);
}

/* 顶部导航 */
.settings-header {
  background: white;
  padding: 20px 40px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: 1200px;
  margin: 0 auto;
}

.header-left h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #333;
}

/* 设置内容 */
.settings-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 20px;
}

.settings-card {
  margin-bottom: 24px;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

/* 个人信息 */
.profile-section {
  display: flex;
  gap: 40px;
  align-items: flex-start;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.user-avatar-large {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  font-size: 32px;
  font-weight: 600;
}

.change-avatar-btn {
  width: 100%;
}

.info-form {
  flex: 1;
}

/* 日报总结 */
.daily-summary {
  padding: 8px 0;
}

.summary-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #666;
}

.summary-settings {
  margin-top: 24px;
}

/* 系统设置 */
.system-settings {
  padding: 8px 0;
}

/* 关于我们 */
.about-section {
  text-align: center;
  padding: 24px;
}

.about-logo {
  margin-bottom: 16px;
}

.about-title {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  margin: 0 0 8px 0;
}

.about-version {
  font-size: 14px;
  color: #999;
  margin: 0 0 16px 0;
}

.about-description {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  max-width: 500px;
  margin: 0 auto 24px;
}

.about-links {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin: 24px 0;
  flex-wrap: wrap;
}

.about-footer {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #eee;
}

.about-footer p {
  margin: 0;
  font-size: 13px;
  color: #999;
}

/* 危险操作 */
.danger-card {
  border: 1px solid #fee;
}

.danger-section {
  padding: 8px 0;
}

.danger-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
}

.danger-info h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.danger-info p {
  margin: 0;
  font-size: 13px;
  color: #999;
}

/* 响应式 */
@media (max-width: 768px) {
  .settings-header {
    padding: 16px 20px;
  }

  .profile-section {
    flex-direction: column;
    gap: 24px;
  }

  .avatar-section {
    width: 100%;
  }

  .summary-stats {
    grid-template-columns: 1fr;
  }

  .danger-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .danger-item button {
    width: 100%;
  }
}

/* Element Plus 样式覆盖 */
:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-card__header) {
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}

/* 深色模式下的Settings页面优化 */
:root.dark .settings-header h1,
html.dark .settings-header h1 {
  color: #ffffff !important;
  font-weight: 700 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

html.dark .card-header {
  color: #ffffff !important;
}

html.dark .card-header span {
  color: #ffffff !important;
  font-weight: 600;
}

html.dark .danger-info h4 {
  color: #ffffff !important;
  font-weight: 600;
}

html.dark .danger-info p {
  color: #d1d1d6 !important;
}

html.dark .about-title {
  color: #ffffff !important;
  font-weight: 700;
}

html.dark .stat-value {
  color: #ffffff !important;
  font-weight: 700;
}

html.dark .stat-label {
  color: #d1d1d6 !important;
}

html.dark .settings-container {
  background: var(--bg-secondary);
}

html.dark .settings-header {
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

html.dark .danger-card {
  border: 1px solid rgba(245, 108, 108, 0.3);
  background: var(--bg-primary);
}

html.dark :deep(.el-card__header) {
  background: var(--bg-tertiary) !important;
  border-bottom: 1px solid var(--border-color) !important;
}

html.dark :deep(.el-form-item__label) {
  color: #d1d1d6 !important;
  font-weight: 600;
}


</style>
