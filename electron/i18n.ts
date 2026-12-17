import { zh } from '../src/i18n/zh'
import { en } from '../src/i18n/en'
import { ja } from '../src/i18n/ja'

export type Language = 'zh' | 'en' | 'ja'
export const LANGUAGES: { value: Language; native: string }[] = [
  { value: 'zh', native: '中文' },
  { value: 'en', native: 'English' },
  { value: 'ja', native: '日本語' }
]
let language: Language = 'zh'
export function setMainLanguage(value: Language): void {
  if (LANGUAGES.some((entry) => entry.value === value)) language = value
}
export function getMainLanguage(): Language { return language }
export function mt(key: string, params?: Record<string, string | number>): string {
  const dictionaries: Record<Language, Record<string, string>> = { zh, en, ja }
  let message = dictionaries[language][key] ?? key
  for (const [name, value] of Object.entries(params ?? {})) {
    message = message.split(`{${name}}`).join(String(value))
  }
  return message
}
