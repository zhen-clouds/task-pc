import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '../api/auth'
import type { LoginRequest, RegisterRequest, User } from '../types/user'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(null)

  // 计算属性：是否已登录
  const isAuthenticated = computed(() => user.value !== null)

  // 登录
  function setUser(userData: User) {
    user.value = userData
    // 保存到 localStorage
    localStorage.setItem('user', JSON.stringify(userData))
  }

  // 用户登录（调用后端API）
  async function login(request: LoginRequest) {
    const response = await authApi.login(request)
    if (response.success && response.user) {
      setUser(response.user)
    }
    return response
  }

  // 用户注册（调用后端API）
  async function register(request: RegisterRequest) {
    const response = await authApi.register(request)
    if (response.success && response.user) {
      setUser(response.user)
    }
    return response
  }

  // 退出登录
  async function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    // 清空所有用户特定的数据
    try {
      const { useLogStore } = await import('./log')
      const logStore = useLogStore()
      logStore.clearLogs()
    } catch (error) {
      console.error('清除日志数据失败:', error)
    }
  }

  // 从 localStorage 恢复登录状态
  function restoreAuth() {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      user.value = JSON.parse(savedUser)
    }
  }

  // 更新头像
  function updateAvatar(avatarBase64: string) {
    if (user.value) {
      // 创建一个新对象来触发响应式更新
      user.value = {
        ...user.value,
        avatar: avatarBase64
      }
      localStorage.setItem('user', JSON.stringify(user.value))
    }
  }

  // 初始化时恢复认证状态
  restoreAuth()

  return {
    user,
    token,
    isAuthenticated,
    setUser,
    login,
    register,
    logout,
    restoreAuth,
    updateAvatar
  }
})
