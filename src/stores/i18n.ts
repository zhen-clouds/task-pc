import type { LocaleType } from './locale'
import zhCN from '../locales/zh-CN'
import enUS from '../locales/en-US'

const messages = {
  'zh-CN': zhCN,
  'en-US': enUS
}

export function useI18n(currentLanguage: LocaleType) {
  const t = (key: string): string => {
    const keys = key.split('.')
    let value: any = messages[currentLanguage]

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k]
      } else {
        return key // 如果找不到翻译，返回 key 本身
      }
    }

    return typeof value === 'string' ? value : key
  }

  return { t }
}
