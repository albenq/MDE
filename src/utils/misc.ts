import { t, useI18nStore } from '../i18n'

/**
 * 从文件名中提取标题
 */
export function getTitleFromPath(filePath: string | null): string {
  if (!filePath) return t('common.untitled')
  const name = filePath.split(/[/\\]/).pop() || t('common.untitled')
  return name.replace(/\.(md|markdown|mdown)$/i, '')
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** 根据当前界面语言返回对应的 locale 标识 */
function getLocale(): string {
  const lang = useI18nStore.getState().language
  return lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja-JP' : 'en-US'
}

/**
 * 获取当前时间字符串
 */
export function getTimeString(): string {
  const now = new Date()
  return now.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' })
}

/**
 * 获取格式化日期
 */
export function getDateString(): string {
  const now = new Date()
  return now.toLocaleDateString(getLocale(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}
