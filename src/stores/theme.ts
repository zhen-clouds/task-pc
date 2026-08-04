import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'auto'

export const useThemeStore = defineStore('theme', () => {
  const themeMode = ref<ThemeMode>('light')
  const actualTheme = ref<'light' | 'dark'>('light')

  // 从localStorage恢复主题设置
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme && ['light', 'dark', 'auto'].includes(savedTheme)) {
    themeMode.value = savedTheme as ThemeMode
  }

  // 检测系统主题
  const getSystemTheme = (): 'light' | 'dark' => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  }

  // 应用主题到DOM
  const applyTheme = (theme: 'light' | 'dark') => {
    actualTheme.value = theme
    const html = document.documentElement

    if (theme === 'dark') {
      html.classList.add('dark')
      html.setAttribute('data-theme', 'dark')
    } else {
      html.classList.remove('dark')
      html.setAttribute('data-theme', 'light')
    }
  }

  // 更新主题
  const updateTheme = () => {
    let theme: 'light' | 'dark'

    if (themeMode.value === 'auto') {
      theme = getSystemTheme()
    } else {
      theme = themeMode.value
    }

    applyTheme(theme)
  }

  // 设置主题模式
  const setThemeMode = (mode: ThemeMode) => {
    themeMode.value = mode
    localStorage.setItem('theme', mode)
    updateTheme()
  }

  // 监听系统主题变化
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (themeMode.value === 'auto') {
        applyTheme(e.matches ? 'dark' : 'light')
      }
    })
  }

  // 初始化主题
  updateTheme()

  // 监听主题模式变化
  watch(themeMode, updateTheme)

  return {
    themeMode,
    actualTheme,
    setThemeMode
  }
})
