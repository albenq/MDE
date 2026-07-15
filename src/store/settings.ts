import { create } from 'zustand'

interface SettingsState {
  /** 字体族 */
  fontFamily: string
  /** 行高 */
  lineHeight: number
  /** 自动保存间隔(ms) */
  autosaveInterval: number
  /** 预览延迟(ms) */
  previewDebounce: number
  /** 是否检查拼写 */
  spellcheck: boolean
  /** 是否启用 Emoji */
  enableEmoji: boolean

  // Actions
  setFontFamily: (font: string) => void
  setLineHeight: (height: number) => void
  setAutosaveInterval: (interval: number) => void
  setPreviewDebounce: (debounce: number) => void
  setSpellcheck: (check: boolean) => void
  setEnableEmoji: (enable: boolean) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Noto Sans SC', monospace",
  lineHeight: 1.7,
  autosaveInterval: 2000,
  previewDebounce: 300,
  spellcheck: false,
  enableEmoji: true,

  setFontFamily: (fontFamily: string) => set({ fontFamily }),
  setLineHeight: (lineHeight: number) => set({ lineHeight }),
  setAutosaveInterval: (autosaveInterval: number) => set({ autosaveInterval }),
  setPreviewDebounce: (previewDebounce: number) => set({ previewDebounce }),
  setSpellcheck: (spellcheck: boolean) => set({ spellcheck }),
  setEnableEmoji: (enableEmoji: boolean) => set({ enableEmoji })
}))
