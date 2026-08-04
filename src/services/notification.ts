import { sendNotification, isPermissionGranted, requestPermission } from '@tauri-apps/plugin-notification'

export interface NotificationOptions {
  title: string
  body: string
  icon?: string
}

/**
 * 通知服务类
 * 用于发送系统通知和管理通知状态
 */
export class NotificationService {
  private notifiedTasks: Set<number> = new Set()
  private checkInterval: number | null = null
  private permissionGranted: boolean = false
  // 存储每个任务的定时器
  private taskTimers: Map<number, number> = new Map()
  // 日报提醒定时器
  private dailyReportTimer: number | null = null
  // 日报提醒时间配置（默认18:00）
  private dailyReportTime: { hour: number; minute: number } = { hour: 18, minute: 0 }

  /**
   * 请求通知权限
   */
  async requestPermission(): Promise<boolean> {
    try {
      console.log('正在请求通知权限...')

      // 检查是否已授权
      let permissionGranted = await isPermissionGranted()
      console.log('当前通知权限状态:', permissionGranted ? '已授予' : '未授予')

      // 如果未授权，则请求权限
      if (!permissionGranted) {
        console.log('请求用户授予通知权限...')
        const permission = await requestPermission()
        console.log('用户响应:', permission)
        permissionGranted = permission === 'granted'
      }

      this.permissionGranted = permissionGranted

      if (permissionGranted) {
        console.log('✅ 通知权限已授予，可以发送系统通知')
      } else {
        console.warn('❌ 通知权限被拒绝，无法发送系统通知')
        console.warn('请在系统设置中为此应用启用通知权限：')
        console.warn('macOS: 系统设置 > 通知 > task-pc')
        console.warn('Windows: 设置 > 系统 > 通知 > task-pc')
      }

      return permissionGranted
    } catch (error) {
      console.error('❌ 请求通知权限失败:', error)
      return false
    }
  }

  /**
   * 发送系统通知
   */
  async sendNotification(options: NotificationOptions): Promise<void> {
    try {
      console.log(`📢 sendNotification 被调用:`)
      console.log(`  标题: ${options.title}`)
      console.log(`  内容: ${options.body}`)
      console.log(`  当前权限状态: ${this.permissionGranted}`)

      // 确保有通知权限
      if (!this.permissionGranted) {
        console.log(`⚠️ 权限未授予，尝试重新请求...`)
        const granted = await this.requestPermission()
        if (!granted) {
          console.warn('❌ 无法发送通知：权限未授予')
          console.warn('💡 请在系统设置中为此应用启用通知权限')
          return
        }
      }

      console.log(`🚀 调用 Tauri sendNotification API...`)
      await sendNotification({
        title: options.title,
        body: options.body,
        icon: options.icon
      })

      console.log(`✅ 通知已成功发送: ${options.title}`)
    } catch (error) {
      console.error('❌ 发送通知失败:', error)
      console.error('错误详情:', JSON.stringify(error, null, 2))
    }
  }

  /**
   * 发送任务到期通知
   */
  async sendTaskDueNotification(taskTitle: string, taskId: number): Promise<void> {
    console.log(`🔔 准备发送任务到期通知:`)
    console.log(`  任务ID: ${taskId}`)
    console.log(`  任务标题: ${taskTitle}`)
    console.log(`  是否已通知过: ${this.notifiedTasks.has(taskId)}`)

    // 避免重复通知同一个任务
    if (this.notifiedTasks.has(taskId)) {
      console.log(`⚠️ 该任务已通知过，跳过`)
      return
    }

    console.log(`📤 正在发送通知...`)
    await this.sendNotification({
      title: '任务到期提醒',
      body: `任务"${taskTitle}"已到期，请及时处理！`
    })

    this.notifiedTasks.add(taskId)
    console.log(`✅ 任务到期通知已发送并记录`)
  }

  /**
   * 发送任务即将到期通知
   */
  async sendTaskUpcomingNotification(taskTitle: string, daysLeft: number, taskId: number): Promise<void> {
    // 避免重复通知同一个任务
    if (this.notifiedTasks.has(taskId)) {
      return
    }

    await this.sendNotification({
      title: '任务即将到期',
      body: `任务"${taskTitle}"将在${daysLeft}天后到期，请注意！`
    })

    this.notifiedTasks.add(taskId)
  }

  /**
   * 清除已通知的任务记录
   * 当任务完成或删除时调用
   */
  clearNotifiedTask(taskId: number): void {
    this.notifiedTasks.delete(taskId)
    // 同时取消该任务的定时器
    this.cancelTaskNotification(taskId)
  }

  /**
   * 清除所有已通知的任务记录
   */
  clearAllNotified(): void {
    this.notifiedTasks.clear()
    // 同时取消所有定时器
    this.cancelAllTaskNotifications()
  }

  /**
   * 检查任务是否已通知
   */
  isTaskNotified(taskId: number): boolean {
    return this.notifiedTasks.has(taskId)
  }

  /**
   * 为任务安排精确的通知
   * @param taskId 任务ID
   * @param taskTitle 任务标题
   * @param deadline 截止时间（ISO字符串）
   */
  scheduleTaskNotification(taskId: number, taskTitle: string, deadline: string): void {
    // 先取消该任务已有的定时器
    this.cancelTaskNotification(taskId)

    const deadlineTime = new Date(deadline).getTime()
    const now = Date.now()
    const timeUntilDeadline = deadlineTime - now

    console.log(`⏰ 为任务设置提醒:`)
    console.log(`  任务ID: ${taskId}`)
    console.log(`  任务标题: ${taskTitle}`)
    console.log(`  截止时间: ${new Date(deadline).toLocaleString()}`)
    console.log(`  当前时间: ${new Date(now).toLocaleString()}`)
    console.log(`  剩余时间: ${Math.round(timeUntilDeadline / 1000)} 秒`)

    // 如果截止时间已经过了，立即发送通知
    if (timeUntilDeadline <= 0) {
      console.log(`⚠️ 任务已逾期，立即发送通知`)
      this.sendTaskDueNotification(taskTitle, taskId)
      return
    }

    // 如果截止时间在未来，设置定时器
    const timerId = window.setTimeout(() => {
      console.log(`⏰ 定时器触发！任务"${taskTitle}"已到期，准备发送通知...`)
      this.sendTaskDueNotification(taskTitle, taskId)
      this.taskTimers.delete(taskId)
    }, timeUntilDeadline)

    this.taskTimers.set(taskId, timerId)

    const deadlineDate = new Date(deadline)
    console.log(`✅ 已为任务"${taskTitle}"设置精确提醒，将在 ${deadlineDate.toLocaleString()} 准时提醒`)
  }

  /**
   * 取消任务的通知定时器
   */
  cancelTaskNotification(taskId: number): void {
    const timerId = this.taskTimers.get(taskId)
    if (timerId !== undefined) {
      clearTimeout(timerId)
      this.taskTimers.delete(taskId)
      console.log(`已取消任务 ${taskId} 的定时提醒`)
    }
  }

  /**
   * 取消所有任务的通知定时器
   */
  cancelAllTaskNotifications(): void {
    this.taskTimers.forEach((timerId) => {
      clearTimeout(timerId)
    })
    this.taskTimers.clear()
    console.log('已取消所有任务的定时提醒')
  }

  /**
   * 开始定时检查
   */
  startPeriodicCheck(callback: () => void, intervalMinutes: number = 5): void {
    this.stopPeriodicCheck()

    // 立即执行一次
    callback()

    // 设置定时检查（转换为毫秒）
    this.checkInterval = window.setInterval(callback, intervalMinutes * 60 * 1000)

    console.log(`任务提醒检查已启动，每${intervalMinutes}分钟检查一次`)
  }

  /**
   * 停止定时检查
   */
  stopPeriodicCheck(): void {
    if (this.checkInterval !== null) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
      console.log('任务提醒检查已停止')
    }
  }

  /**
   * 发送日报提醒通知
   */
  async sendDailyReportNotification(): Promise<void> {
    await this.sendNotification({
      title: '📝 日报提醒',
      body: '该写今天的工作日报啦！点击查看自动生成的总结。'
    })
    console.log('已发送日报提醒通知')
  }

  /**
   * 设置日报提醒时间
   * @param hour 小时（0-23）
   * @param minute 分钟（0-59）
   */
  setDailyReportTime(hour: number, minute: number): void {
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      console.error('无效的时间设置')
      return
    }

    this.dailyReportTime = { hour, minute }

    // 保存到 localStorage
    localStorage.setItem('daily_report_time', JSON.stringify(this.dailyReportTime))

    // 重新启动日报提醒
    this.startDailyReportReminder()

    console.log(`日报提醒时间已设置为 ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
  }

  /**
   * 获取日报提醒时间
   */
  getDailyReportTime(): { hour: number; minute: number } {
    // 尝试从 localStorage 加载
    const saved = localStorage.getItem('daily_report_time')
    if (saved) {
      try {
        this.dailyReportTime = JSON.parse(saved)
      } catch (error) {
        console.error('加载日报提醒时间失败:', error)
      }
    }
    return this.dailyReportTime
  }

  /**
   * 计算到下一次提醒的毫秒数
   */
  private calculateNextReminderDelay(): number {
    const now = new Date()
    const target = new Date()

    target.setHours(this.dailyReportTime.hour, this.dailyReportTime.minute, 0, 0)

    // 如果今天的提醒时间已过，则设置为明天
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1)
    }

    const delay = target.getTime() - now.getTime()
    return delay
  }

  /**
   * 检查今天是否已填写日报
   */
  private hasTodayLog(): boolean {
    const today = new Date().toLocaleDateString('zh-CN')
    const logs = localStorage.getItem('daily_logs')

    if (!logs) return false

    try {
      const logsArray = JSON.parse(logs)
      return logsArray.some((log: { date: string }) => log.date === today)
    } catch (error) {
      console.error('检查日报失败:', error)
      return false
    }
  }

  /**
   * 启动日报提醒
   */
  startDailyReportReminder(): void {
    // 先停止现有的提醒
    this.stopDailyReportReminder()

    // 从 localStorage 加载提醒时间
    this.getDailyReportTime()

    const scheduleNext = () => {
      const delay = this.calculateNextReminderDelay()
      const targetTime = new Date(Date.now() + delay)

      console.log(`已设置日报提醒，将在 ${targetTime.toLocaleString()} 提醒`)

      this.dailyReportTimer = window.setTimeout(() => {
        // 检查今天是否已填写日报
        if (!this.hasTodayLog()) {
          this.sendDailyReportNotification()
        } else {
          console.log('今日日报已填写，跳过提醒')
        }

        // 设置明天的提醒
        scheduleNext()
      }, delay)
    }

    scheduleNext()
  }

  /**
   * 停止日报提醒
   */
  stopDailyReportReminder(): void {
    if (this.dailyReportTimer !== null) {
      clearTimeout(this.dailyReportTimer)
      this.dailyReportTimer = null
      console.log('日报提醒已停止')
    }
  }

  /**
   * 获取日报提醒状态
   */
  getDailyReportStatus(): {
    enabled: boolean
    nextReminderTime: Date | null
    reminderTime: { hour: number; minute: number }
  } {
    const enabled = this.dailyReportTimer !== null
    let nextReminderTime: Date | null = null

    if (enabled) {
      const delay = this.calculateNextReminderDelay()
      nextReminderTime = new Date(Date.now() + delay)
    }

    return {
      enabled,
      nextReminderTime,
      reminderTime: this.dailyReportTime
    }
  }

  /**
   * 获取通知权限状态
   */
  getPermissionStatus(): boolean {
    return this.permissionGranted
  }

  /**
   * 获取任务提醒统计
   */
  getTaskNotificationStats(): {
    scheduledCount: number
    notifiedCount: number
  } {
    return {
      scheduledCount: this.taskTimers.size,
      notifiedCount: this.notifiedTasks.size
    }
  }
}

// 导出单例实例
export const notificationService = new NotificationService()
