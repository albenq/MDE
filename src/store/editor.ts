import { create } from 'zustand'

export type ViewMode = 'edit' | 'preview' | 'split'
export type EditorTheme = 'light' | 'dark'

interface EditorState {
  /** 视图模式 */
  viewMode: ViewMode
  /** 主题 */
  theme: EditorTheme
  /** 是否显示侧边栏 */
  showSidebar: boolean
  /** 是否显示目录 */
  showToc: boolean
  /** 是否自动保存 */
  autosave: boolean
  /** 编辑区字体大小 */
  fontSize: number
  /** 是否显示行号 */
  showLineNumbers: boolean
  /** 是否自动换行 */
  wordWrap: boolean
  /** 工具栏格式按钮状态 */
  boldActive: boolean
  italicActive: boolean
  codeActive: boolean
  linkActive: boolean

  // Actions
  setViewMode: (mode: ViewMode) => void
  setTheme: (theme: EditorTheme) => void
  toggleSidebar: () => void
  toggleToc: () => void
  setAutosave: (enabled: boolean) => void
  setFontSize: (size: number) => void
  setShowLineNumbers: (show: boolean) => void
  setWordWrap: (wrap: boolean) => void
  setBoldActive: (active: boolean) => void
  setItalicActive: (active: boolean) => void
  setCodeActive: (active: boolean) => void
  setLinkActive: (active: boolean) => void
  toggleViewMode: () => void
  exportState: () => Partial<EditorState>
  importState: (state: Partial<EditorState>) => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  viewMode: 'split',
  theme: 'light',
  showSidebar: true,
  showToc: false,
  autosave: true,
  fontSize: 16,
  showLineNumbers: true,
  wordWrap: true,
  boldActive: false,
  italicActive: false,
  codeActive: false,
  linkActive: false,

  setViewMode: (viewMode: ViewMode) => set({ viewMode }),

  setTheme: (theme: EditorTheme) => set({ theme }),

  toggleSidebar: () => set((state) => ({ showSidebar: !state.showSidebar })),

  toggleToc: () => set((state) => ({ showToc: !state.showToc })),

  setAutosave: (autosave: boolean) => set({ autosave }),

  setFontSize: (fontSize: number) => set({ fontSize }),

  setShowLineNumbers: (showLineNumbers: boolean) => set({ showLineNumbers }),

  setWordWrap: (wordWrap: boolean) => set({ wordWrap }),

  setBoldActive: (boldActive: boolean) => set({ boldActive }),
  setItalicActive: (italicActive: boolean) => set({ italicActive }),
  setCodeActive: (codeActive: boolean) => set({ codeActive }),
  setLinkActive: (linkActive: boolean) => set({ linkActive }),

  toggleViewMode: () =>
    set((state) => {
      const modes: ViewMode[] = ['edit', 'split', 'preview']
      const currentIndex = modes.indexOf(state.viewMode)
      return { viewMode: modes[(currentIndex + 1) % modes.length] }
    }),

  exportState: () => {
    const { viewMode, theme, showSidebar, autosave, fontSize, showLineNumbers, wordWrap } = get()
    return { viewMode, theme, showSidebar, autosave, fontSize, showLineNumbers, wordWrap }
  },

  importState: (state: Partial<EditorState>) => {
    set(state)
  }
}))
