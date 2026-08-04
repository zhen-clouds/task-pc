import { invoke } from '@tauri-apps/api/core'

export interface Task {
  id: number
  user_id: string
  title: string
  description: string
  status: 'Pending' | 'InProgress' | 'Completed'
  priority: 'Low' | 'Medium' | 'High'
  deadline: string
  created_at: string
  updated_at: string
  completed_at?: string
}

export interface CreateTaskRequest {
  user_id: string
  title: string
  description: string
  status: Task['status']
  priority: Task['priority']
  deadline: string
}

export interface UpdateTaskRequest {
  id: number
  user_id: string
  title?: string
  description?: string
  status?: Task['status']
  priority?: Task['priority']
  deadline?: string
}

export interface DeleteTaskRequest {
  id: number
  user_id: string
}

export interface GetTasksRequest {
  user_id: string
}

export interface TaskResponse {
  success: boolean
  message: string
  task?: Task
  tasks?: Task[]
}

// 创建任务
export async function createTask(request: CreateTaskRequest): Promise<TaskResponse> {
  try {
    console.log('[TASKS API] 开始创建任务:', request)
    console.log('[TASKS API] 请求数据类型检查:')
    console.log('[TASKS API]  - request 类型:', typeof request)
    console.log('[TASKS API]  - request:', JSON.stringify(request, null, 2))
    console.log('[TASKS API]  - status 类型:', typeof request.status, '值:', request.status)
    console.log('[TASKS API]  - priority 类型:', typeof request.priority, '值:', request.priority)
    console.log('[TASKS API]  - deadline 类型:', typeof request.deadline, '值:', request.deadline)

    console.log('[TASKS API] 调用 invoke create_task...')

    // 添加超时控制
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error('请求超时，请检查网络连接'))
      }, 30000) // 30秒超时
    })

    const invokePromise = invoke('create_task', { request })

    // 竞态处理：超时或invoke完成
    const result = await Promise.race([invokePromise, timeoutPromise])
    console.log('[TASKS API] invoke 返回:', result)

    const response = result as TaskResponse
    if (!response.success) {
      console.error('[TASKS API] 创建任务业务失败:', response.message)
      throw new Error(response.message || '创建任务失败')
    }

    console.log('[TASKS API] ✅ 任务创建成功')
    return response
  } catch (error) {
    console.error('[TASKS API] ❌ 创建任务异常:', error)
    console.error('[TASKS API] 异常类型:', typeof error)
    console.error('[TASKS API] 异常详情:', error)

    if (error && typeof error === 'object' && 'message' in error) {
      console.error('[TASKS API] 错误消息:', (error as any).message)
    }

    const errorMessage = error instanceof Error ? error.message : String(error)

    // 特殊处理"Request interrupted by user"错误
    if (errorMessage.includes('interrupted') || errorMessage.includes('aborted')) {
      throw new Error('请求被中断，请检查网络连接或稍后重试')
    }

    throw new Error(`创建任务失败: ${errorMessage}`)
  }
}

// 获取用户的所有任务
export async function getTasks(userId: string): Promise<TaskResponse> {
  try {
    console.log('[TASKS API] 开始获取任务列表, userId:', userId)
    const result = await invoke('get_tasks', { request: { user_id: userId } })
    console.log('[TASKS API] 获取任务响应:', result)

    const response = result as TaskResponse
    if (!response.success) {
      console.error('[TASKS API] 获取任务业务失败:', response.message)
      throw new Error(response.message || '获取任务列表失败')
    }

    return response
  } catch (error) {
    console.error('[TASKS API] 获取任务异常:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    throw new Error(`获取任务列表失败: ${errorMessage}`)
  }
}

// 更新任务
export async function updateTask(request: UpdateTaskRequest): Promise<TaskResponse> {
  try {
    console.log('[TASKS API] 开始更新任务:', request)
    const result = await invoke('edit_task_item', { request })
    console.log('[TASKS API] 更新任务响应:', result)

    const response = result as TaskResponse
    if (!response.success) {
      console.error('[TASKS API] 更新任务业务失败:', response.message)
      throw new Error(response.message || '更新任务失败')
    }

    return response
  } catch (error) {
    console.error('[TASKS API] 更新任务异常:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    throw new Error(`更新任务失败: ${errorMessage}`)
  }
}

// 删除任务
export async function deleteTask(request: DeleteTaskRequest): Promise<TaskResponse> {
  try {
    console.log('[TASKS API] 开始删除任务:', request)
    const result = await invoke('delete_task_item', { request })
    console.log('[TASKS API] 删除任务响应:', result)

    const response = result as TaskResponse
    if (!response.success) {
      console.error('[TASKS API] 删除任务业务失败:', response.message)
      throw new Error(response.message || '删除任务失败')
    }

    return response
  } catch (error) {
    console.error('[TASKS API] 删除任务异常:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    throw new Error(`删除任务失败: ${errorMessage}`)
  }
}
