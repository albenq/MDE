import { useCallback } from 'react'
import { create } from 'zustand'
import { zh } from './zh'
import { en } from './en'
import { ja } from './ja'

/** 支持的语言代码 */
export type Language = 'zh' | 'en' | 'ja'

export interface LanguageOption {
  value: Language
  /** 菜单显示名（使用该语言自身的名称） */
  native: string
}

/** 语言选项，菜单中始终显示各语言的自称 */
export const LANGUAGES: LanguageOption[] = [
  { value: 'zh', native: '中文' },
  { value: 'en', native: 'English' },
  { value: 'ja', native: '日本語' }
]

type MessageParams = Record<string, string | number>

/** 全部字典，key 必须一致 */
const dictionaries: Record<Language, Record<string, string>> = { zh, en, ja }

interface I18nState {
  language: Language
  setLanguage: (lang: Language) => void
}

export const useI18nStore = create<I18nState>((set) => ({
  language: 'zh',
  setLanguage: (language: Language) => set({ language })
}))

/** 渲染消息：从字典取值并替换 {param} 占位符 */
function format(key: string, params?: MessageParams, lang: Language = 'zh'): string {
  let str = dictionaries[lang][key] ?? key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.split(`{${k}}`).join(String(v))
    }
  }
  return str
}

/**
 * 命令式翻译函数（非 React 环境使用：services / stores / 普通模块）。
 * 每次调用实时读取当前语言。
 */
export function t(key: string, params?: MessageParams): string {
  return format(key, params, useI18nStore.getState().language)
}

/**
 * React Hook：订阅语言变化，语言切换时自动触发组件重渲染。
 * 用法：const t = useT();  t('menu.newFile')
 */
export function useT(): (key: string, params?: MessageParams) => string {
  const language = useI18nStore((s) => s.language)
  return useCallback((key: string, params?: MessageParams) => format(key, params, language), [language])
}
