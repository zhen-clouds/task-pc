import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useTaskStore } from './task'
import { useAuthStore } from './auth'

export interface DailyLog {
  id: number
  title: string
  content: string
  date: string
  created_at: string
  wordCount: number
}

export const useLogStore = defineStore('log', () => {
  // 日志列表
  const logs = ref<DailyLog[]>([])

  // 从 localStorage 加载数据
  const loadLogs = (forceReload: boolean = false) => {
    const authStore = useAuthStore()
    if (!authStore.user) {
      // 只有在强制重新加载或者当前日志为空时才清空
      if (forceReload || logs.value.length === 0) {
        logs.value = []
      }
      return
    }
    const userId = authStore.user.id
    const key = `daily_logs_${userId}`
    const savedLogs = localStorage.getItem(key)
    if (savedLogs) {
      try {
        logs.value = JSON.parse(savedLogs)
        console.log('✅ [LOG STORE] 日志加载成功，共', logs.value.length, '条记录')
      } catch (error) {
        console.error('加载日志失败:', error)
        logs.value = []
      }
    } else {
      logs.value = []
    }
  }

  // 保存到 localStorage
  const saveLogs = () => {
    const authStore = useAuthStore()
    if (!authStore.user) return
    const userId = authStore.user.id
    const key = `daily_logs_${userId}`
    localStorage.setItem(key, JSON.stringify(logs.value))
  }

  // 添加日志
  const addLog = (log: Omit<DailyLog, 'id' | 'created_at' | 'wordCount'>) => {
    const newLog: DailyLog = {
      id: Date.now(),
      title: log.title,
      content: log.content,
      date: log.date,
      created_at: new Date().toISOString(),
      wordCount: log.content.length
    }

    logs.value.unshift(newLog)
    saveLogs()
    return newLog
  }

  // 更新日志
  const updateLog = (id: number, updates: Partial<DailyLog>) => {
    const index = logs.value.findIndex(log => log.id === id)
    if (index !== -1) {
      logs.value[index] = {
        ...logs.value[index],
        ...updates,
        wordCount: updates.content ? updates.content.length : logs.value[index].wordCount
      }
      saveLogs()
      return logs.value[index]
    }
    return null
  }

  // 删除日志
  const deleteLog = (id: number) => {
    const index = logs.value.findIndex(log => log.id === id)
    if (index !== -1) {
      logs.value.splice(index, 1)
      saveLogs()
      return true
    }
    return false
  }

  // 清空所有日志
  const clearLogs = () => {
    logs.value = []
    saveLogs()
  }

  // 获取今天的日志
  const getTodayLog = computed(() => {
    const today = new Date().toLocaleDateString('zh-CN')
    return logs.value.find(log => log.date === today) || null
  })

  // 获取最近的日志
  const getRecentLogs = (limit: number = 5) => {
    return logs.value.slice(0, limit)
  }

  // 统计数据
  const stats = computed(() => {
    const now = new Date()
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    // 计算连续天数
    let continuousDays = 0
    if (logs.value.length > 0) {
      const sortedLogs = [...logs.value].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )

      const today = new Date()
      today.setHours(0, 0, 0, 0)

      for (let i = 0; i < sortedLogs.length; i++) {
        const logDate = new Date(sortedLogs[i].created_at)
        logDate.setHours(0, 0, 0, 0)

        const expectedDate = new Date(today)
        expectedDate.setDate(today.getDate() - i)
        expectedDate.setHours(0, 0, 0, 0)

        if (logDate.getTime() === expectedDate.getTime()) {
          continuousDays++
        } else {
          break
        }
      }
    }

    return {
      totalLogs: logs.value.length,
      continuousDays,
      thisMonth: logs.value.filter(log => log.created_at.startsWith(thisMonth)).length
    }
  })

  /**
   * 自动生成今日日报总结
   * @returns 生成的日报内容字符串
   */
  const generateDailySummary = (): string => {
    const taskStore = useTaskStore()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // 获取今日完成的任务
    const todayCompleted = taskStore.tasks.filter(task => {
      if (task.status !== 'Completed' || !task.completed_at) return false
      const completedDate = new Date(task.completed_at)
      completedDate.setHours(0, 0, 0, 0)
      return completedDate.getTime() === today.getTime()
    })

    // 获取今日新增的任务
    const todayCreated = taskStore.tasks.filter(task => {
      const createdDate = new Date(task.created_at)
      createdDate.setHours(0, 0, 0, 0)
      return createdDate.getTime() === today.getTime()
    })

    // 获取今日进行中的任务
    const todayInProgress = taskStore.tasks.filter(task => {
      if (task.status !== 'InProgress') return false
      // 检查是否是今天更新为进行中的
      const updatedDate = new Date(task.updated_at)
      updatedDate.setHours(0, 0, 0, 0)
      return updatedDate.getTime() === today.getTime()
    })

    // 获取逾期任务
    const overdueTasks = taskStore.overdueTasks

    // 统计数据
    const totalTasks = taskStore.tasks.length
    const completedCount = taskStore.completedTasks.length
    const completionRate = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0

    // 生成日报内容
    let summary = `# ${today.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })} 工作日报\n\n`

    // 今日完成任务
    summary += `## ✅ 今日完成任务（${todayCompleted.length}项）\n\n`
    if (todayCompleted.length > 0) {
      todayCompleted.forEach((task, index) => {
        const priority = task.priority === 'High' ? '🔴' : task.priority === 'Medium' ? '🟡' : '🟢'
        summary += `${index + 1}. ${priority} ${task.title}\n`
      })
      summary += '\n'
    } else {
      summary += '暂无完成的任务\n\n'
    }

    // 今日新增任务
    summary += `## 🚀 今日新增任务（${todayCreated.length}项）\n\n`
    if (todayCreated.length > 0) {
      todayCreated.forEach((task, index) => {
        const priority = task.priority === 'High' ? '🔴' : task.priority === 'Medium' ? '🟡' : '🟢'
        const status = task.status === 'Completed' ? '✅' : task.status === 'InProgress' ? '⏳' : '📋'
        summary += `${index + 1}. ${priority} ${status} ${task.title}\n`
      })
      summary += '\n'
    } else {
      summary += '暂无新增任务\n\n'
    }

    // 今日进行中的任务
    summary += `## ⏳ 今日进行中任务（${todayInProgress.length}项）\n\n`
    if (todayInProgress.length > 0) {
      todayInProgress.forEach((task, index) => {
        const priority = task.priority === 'High' ? '🔴' : task.priority === 'Medium' ? '🟡' : '🟢'
        summary += `${index + 1}. ${priority} ${task.title}\n`
      })
      summary += '\n'
    } else {
      summary += '暂无进行中任务\n\n'
    }

    // 逾期任务提醒
    if (overdueTasks.length > 0) {
      summary += `## ⚠️ 逾期任务提醒（${overdueTasks.length}项）\n\n`
      overdueTasks.forEach((task, index) => {
        const priority = task.priority === 'High' ? '🔴' : task.priority === 'Medium' ? '🟡' : '🟢'
        const deadline = new Date(task.deadline).toLocaleDateString('zh-CN')
        summary += `${index + 1}. ${priority} ${task.title}（截止：${deadline}）\n`
      })
      summary += '\n'
    }

    // 统计数据
    summary += `## 📊 今日任务统计\n\n`
    summary += `- 总任务数：${totalTasks}项\n`
    summary += `- 已完成：${completedCount}项\n`
    summary += `- 今日完成：${todayCompleted.length}项\n`
    summary += `- 进行中：${taskStore.inProgressTasks.length}项\n`
    summary += `- 待办中：${taskStore.pendingTasks.length}项\n`
    summary += `- 总体完成率：${completionRate}%\n\n`

    // 个人总结
    summary += `## 📝 今日总结\n\n`
    summary += `<!-- 在此处填写您的工作总结、心得体会和明日计划 -->\n`
    summary += `\n\n`

    return summary
  }

  /**
   * 一键创建今日日报（如果不存在）
   */
  const createTodayLogWithSummary = () => {
    // 检查今天是否已有日报
    if (getTodayLog.value) {
      return {
        success: false,
        message: '今日日报已存在',
        log: getTodayLog.value
      }
    }

    // 生成日报内容
    const content = generateDailySummary()
    const today = new Date().toLocaleDateString('zh-CN')

    // 创建日报
    const newLog = addLog({
      title: `${today} 工作日报`,
      content: content,
      date: today
    })

    return {
      success: true,
      message: '日报生成成功',
      log: newLog
    }
  }

  return {
    logs,
    addLog,
    updateLog,
    deleteLog,
    clearLogs,
    loadLogs,
    getTodayLog,
    getRecentLogs,
    stats,
    generateDailySummary,
    createTodayLogWithSummary
  }
})
