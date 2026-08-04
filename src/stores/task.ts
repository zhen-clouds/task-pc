import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { notificationService } from '../services/notification'
import { createTask, getTasks, updateTask, deleteTask, type CreateTaskRequest, type UpdateTaskRequest, type DeleteTaskRequest } from '../api/tasks'
import { useAuthStore } from './auth'

export type TaskStatus = 'Pending' | 'InProgress' | 'Completed'
export type TaskPriority = 'Low' | 'Medium' | 'High'

export interface Task {
  id: number
  user_id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  deadline: string
  created_at: string
  updated_at: string
  completed_at?: string
}

export const useTaskStore = defineStore('task', () => {
  // 任务列表
  const tasks = ref<Task[]>([])

  // 加载用户任务
  const loadTasks = async () => {
    const authStore = useAuthStore()
    if (!authStore.user) {
      console.log('⚠️ [TASK STORE] 用户未登录，跳过加载任务')
      tasks.value = []
      return
    }

    try {
      console.log('🔄 [TASK STORE] 开始加载任务列表...')
      const response = await getTasks(authStore.user.id)
      if (response.success && response.tasks) {
        tasks.value = response.tasks as Task[]
        console.log(`✅ [TASK STORE] 已加载 ${tasks.value.length} 个任务`)
        console.log('✅ [TASK STORE] 任务列表:', tasks.value.map(t => ({ id: t.id, title: t.title })))
      } else {
        console.error('❌ [TASK STORE] 获取任务失败:', response.message)
        tasks.value = []
        throw new Error(response.message || '获取任务失败')
      }
    } catch (error) {
      console.error('❌ [TASK STORE] 加载任务失败:', error)
      tasks.value = []
      const errorMessage = error instanceof Error ? error.message : String(error)
      // 重新抛出错误，以便UI可以显示
      throw new Error(`无法加载任务: ${errorMessage}`)
    }
  }

  // 添加任务
  const addTask = async (taskData: Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    console.log('📝 [TASK STORE] addTask 被调用')
    console.log('📝 [TASK STORE] 任务数据:', taskData)

    const authStore = useAuthStore()
    if (!authStore.user) {
      console.error('❌ [TASK STORE] 用户未登录')
      throw new Error('用户未登录')
    }

    console.log('📝 [TASK STORE] 当前用户:', authStore.user)

    try {
      const request: CreateTaskRequest = {
        user_id: authStore.user.id,
        title: taskData.title,
        description: taskData.description,
        status: taskData.status,
        priority: taskData.priority,
        deadline: taskData.deadline
      }

      console.log('📝 [TASK STORE] 准备创建任务请求:', request)
      console.log('📝 [TASK STORE] 状态类型:', typeof taskData.status, '- 值:', taskData.status)
      console.log('📝 [TASK STORE] 优先级类型:', typeof taskData.priority, '- 值:', taskData.priority)
      console.log('📝 [TASK STORE] 截止时间类型:', typeof taskData.deadline, '- 值:', taskData.deadline)

      console.log('📝 [TASK STORE] 调用 createTask API...')
      const response = await createTask(request)
      console.log('📝 [TASK STORE] API 响应:', response)

      if (response.success) {
        console.log('✅ [TASK STORE] API 调用成功')
        // 直接将新任务添加到本地列表开头，无需重新加载整个列表
        if (response.task) {
          console.log('✅ [TASK STORE] 新建任务ID:', response.task.id, '标题:', response.task.title)
          // 性能优化：将新任务添加到列表开头，而不是重新加载所有任务
          tasks.value.unshift(response.task)
          console.log('✅ [TASK STORE] 任务创建流程完成，当前任务数:', tasks.value.length)
        } else {
          console.log('⚠️ [TASK STORE] API成功但未返回任务数据，刷新任务列表')
          // 如果API没有返回任务数据，才需要重新加载
          await loadTasks()
        }

        return true
      } else {
        console.error('❌ [TASK STORE] API 返回失败:', response.message)
        throw new Error(response.message || '创建任务失败')
      }
    } catch (error) {
      console.error('❌ [TASK STORE] 添加任务失败:', error)
      if (error instanceof Error) {
        console.error('❌ [TASK STORE] 错误堆栈:', error.stack)
      }
      throw error
    }
  }

  // 更新任务
  const updateTaskItem = async (id: number, updates: Partial<Task>) => {
    const authStore = useAuthStore()
    if (!authStore.user) {
      throw new Error('用户未登录')
    }

    try {
      const request: UpdateTaskRequest = {
        id,
        user_id: authStore.user.id,
        title: updates.title,
        description: updates.description,
        status: updates.status,
        priority: updates.priority,
        deadline: updates.deadline
      }

      const response = await updateTask(request)
      if (response.success) {
        // 性能优化：直接更新本地列表，而不是重新加载所有任务
        if (response.task) {
          const index = tasks.value.findIndex(t => t.id === response.task!.id)
          if (index !== -1) {
            tasks.value[index] = response.task
            console.log('✅ [TASK STORE] 任务更新成功（本地优化）')
          } else {
            // 如果本地没找到，刷新列表
            await loadTasks()
          }
        } else {
          // 如果API没有返回任务数据，才需要重新加载
          await loadTasks()
        }

        return true
      } else {
        throw new Error(response.message || '更新任务失败')
      }
    } catch (error) {
      console.error('❌ [TASK STORE] 更新任务失败:', error)
      throw error
    }
  }

  // 删除任务
  const deleteTaskItem = async (id: number) => {
    const authStore = useAuthStore()
    if (!authStore.user) {
      throw new Error('用户未登录')
    }

    try {
      const request: DeleteTaskRequest = {
        id,
        user_id: authStore.user.id
      }

      const response = await deleteTask(request)
      if (response.success) {
        // 性能优化：直接删除本地任务，而不是重新加载所有任务
        const index = tasks.value.findIndex(t => t.id === id)
        if (index !== -1) {
          tasks.value.splice(index, 1)
          console.log('✅ [TASK STORE] 任务删除成功（本地优化），剩余任务数:', tasks.value.length)
        }

        notificationService.clearNotifiedTask(id)
        return true
      } else {
        throw new Error(response.message || '删除任务失败')
      }
    } catch (error) {
      console.error('❌ [TASK STORE] 删除任务失败:', error)
      throw error
    }
  }

  // 完成任务
  const completeTask = async (id: number) => {
    return await updateTaskItem(id, { status: 'Completed' })
  }

  // 清空所有任务
  const clearTasks = () => {
    tasks.value = []
    notificationService.clearAllNotified()
  }

  // 待办任务
  const pendingTasks = computed(() => {
    return tasks.value.filter(task => task.status === 'Pending')
  })

  // 进行中的任务
  const inProgressTasks = computed(() => {
    return tasks.value.filter(task => task.status === 'InProgress')
  })

  // 已完成的任务
  const completedTasks = computed(() => {
    return tasks.value.filter(task => task.status === 'Completed')
  })

  // 即将到期的任务（3天内）
  const upcomingTasks = computed(() => {
    const now = new Date()
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

    return tasks.value.filter(task => {
      if (task.status === 'Completed') return false
      const deadline = new Date(task.deadline)
      return deadline >= now && deadline <= threeDaysLater
    })
  })

  // 已逾期的任务
  const overdueTasks = computed(() => {
    const now = new Date()
    return tasks.value.filter(task => {
      if (task.status === 'Completed') return false
      const deadline = new Date(task.deadline)
      return deadline < now
    })
  })

  // 统计数据
  const stats = computed(() => {
    return {
      total: tasks.value.length,
      pending: pendingTasks.value.length,
      inProgress: inProgressTasks.value.length,
      completed: completedTasks.value.length,
      upcoming: upcomingTasks.value.length,
      overdue: overdueTasks.value.length,
      completionRate: tasks.value.length > 0
        ? Math.round((completedTasks.value.length / tasks.value.length) * 100)
        : 0
    }
  })

  // 按优先级排序的任务
  const tasksByPriority = computed(() => {
    const priorityOrder = { High: 0, Medium: 1, Low: 2 }
    return [...tasks.value].sort((a, b) => {
      // 先按状态排序（未完成的在前）
      if (a.status === 'Completed' && b.status !== 'Completed') return 1
      if (a.status !== 'Completed' && b.status === 'Completed') return -1

      // 再按优先级排序
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      }

      // 最后按截止时间排序
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    })
  })

  // 初始化时延迟加载任务，避免在数据库初始化前调用
  let isInitialized = false
  const initializeTasks = async () => {
    if (!isInitialized) {
      isInitialized = true
      console.log('🔄 [TASK STORE] 延迟初始化任务列表...')
      try {
        await loadTasks()
      } catch (error) {
        console.error('❌ [TASK STORE] 初始加载失败:', error)
        isInitialized = false
      }
    }
  }

  // 在应用启动后尝试加载任务，但只在用户已登录的情况下
  // 这样可以避免在用户登录前就加载任务列表
  setTimeout(() => {
    const authStore = useAuthStore()
    if (authStore.user) {
      console.log('🔄 [TASK STORE] 应用启动后检测到用户已登录，开始加载任务...')
      initializeTasks()
    } else {
      console.log('⚠️ [TASK STORE] 应用启动后用户未登录，暂不加载任务列表')
    }
  }, 2000)

  /**
   * 检查任务到期情况并发送通知
   */
  const checkTasksAndNotify = async () => {
    const now = new Date()

    // 检查未完成的任务
    for (const task of tasks.value) {
      if (task.status === 'Completed') continue
      if (notificationService.isTaskNotified(task.id)) continue

      const deadline = new Date(task.deadline)
      const timeDiff = deadline.getTime() - now.getTime()
      const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24))

      // 任务已逾期
      if (timeDiff < 0) {
        await notificationService.sendTaskDueNotification(task.title, task.id)
      }
      // 任务即将到期（1天内）
      else if (daysLeft <= 1) {
        await notificationService.sendTaskUpcomingNotification(task.title, daysLeft, task.id)
      }
    }
  }

  /**
   * 启动任务到期检查
   * @param _intervalMinutes 检查间隔（分钟），默认5分钟（当前未使用）
   */
  const startTaskNotifications = (_intervalMinutes: number = 5) => {
    // 不再使用定期检查，而是为每个任务设置精确定时器
    // notificationService.startPeriodicCheck(checkTasksAndNotify, intervalMinutes)

    // 为所有未完成的任务设置精确提醒
    scheduleAllTaskNotifications()
  }

  /**
   * 停止任务到期检查
   */
  const stopTaskNotifications = () => {
    // 取消所有定时器
    notificationService.cancelAllTaskNotifications()
  }

  /**
   * 为所有未完成的任务设置精确提醒
   */
  const scheduleAllTaskNotifications = () => {
    console.log('正在为所有未完成的任务设置精确提醒...')
    let count = 0

    for (const task of tasks.value) {
      if (task.status !== 'Completed' && !notificationService.isTaskNotified(task.id)) {
        notificationService.scheduleTaskNotification(task.id, task.title, task.deadline)
        count++
      }
    }

    console.log(`已为 ${count} 个任务设置精确提醒`)
  }

  return {
    tasks,
    addTask,
    updateTask: updateTaskItem,
    deleteTask: deleteTaskItem,
    completeTask,
    clearTasks,
    loadTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    upcomingTasks,
    overdueTasks,
    stats,
    tasksByPriority,
    checkTasksAndNotify,
    startTaskNotifications,
    stopTaskNotifications
  }
})
