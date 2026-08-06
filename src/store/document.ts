import { create } from 'zustand'
import { t } from '../i18n'

// Yjs 协作功能将在 P2 阶段实现
// import * as Y from 'yjs'

interface DocumentState {
  /** 当前文档内容 */
  content: string
  /** 文件路径 */
  filePath: string | null
  /** 是否已修改 */
  isDirty: boolean
  /** 文档标题（从内容提取） */
  title: string
  /** 是否正在加载 */
  isLoading: boolean

  // Actions
  setContent: (content: string) => void
  setFilePath: (path: string | null) => void
  setIsDirty: (dirty: boolean) => void
  setLoading: (loading: boolean) => void
  newDocument: () => void
  extractTitle: (content: string) => string
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  content: '',
  filePath: null,
  isDirty: false,
  title: t('common.untitled'),
  isLoading: false,

  setContent: (content: string) => {
    const title = get().extractTitle(content)
    set({ content, title, isDirty: true })
  },

  setFilePath: (filePath: string | null) => {
    set({ filePath })
  },

  setIsDirty: (isDirty: boolean) => {
    set({ isDirty })
  },

  setLoading: (isLoading: boolean) => {
    set({ isLoading })
  },

  newDocument: () => {
    set({
      content: '',
      filePath: null,
      isDirty: false,
      title: t('common.untitled')
    })
  },

  extractTitle: (content: string): string => {
    const match = content.match(/^#\s+(.+)$/m)
    if (match) {
      return match[1].trim()
    }
    const firstLine = content.split('\n')[0]?.trim()
    return firstLine || t('common.untitled')
  }
}))

/**
 * 生成一个唯一 ID
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}
