import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import type { Language } from 'element-plus/es/locale'
import { useI18n } from './i18n'

export type LocaleType = 'zh-CN' | 'en-US'

export const useLocaleStore = defineStore('locale', () => {
  // 从localStorage读取初始语言设置
  const savedLanguage = localStorage.getItem('language') as LocaleType || 'zh-CN'
  console.log('📦 Locale Store 初始化，当前语言:', savedLanguage)

  const currentLanguage = ref<LocaleType>(savedLanguage)
  const locale = ref<Language>(savedLanguage === 'en-US' ? en : zhCn)

  // i18n 翻译函数
  const t = computed(() => {
    return useI18n(currentLanguage.value).t
  })

  // 切换语言
  const setLanguage = (lang: LocaleType) => {
    console.log('🌐 [setLanguage] 开始切换语言:', lang)
    console.log('🌐 [setLanguage] 切换前 currentLanguage:', currentLanguage.value)

    currentLanguage.value = lang
    locale.value = lang === 'en-US' ? en : zhCn
    localStorage.setItem('language', lang)

    console.log('🌐 [setLanguage] 切换后 currentLanguage:', currentLanguage.value)
    console.log('🌐 [setLanguage] localStorage 中的语言:', localStorage.getItem('language'))
    console.log('🌐 [setLanguage] locale.value.name:', locale.value.name)
  }

  return {
    currentLanguage,
    locale,
    t,
    setLanguage
  }
})
