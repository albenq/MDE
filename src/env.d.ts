/// <reference types="vite/client" />

interface ElectronAPI {
  openFile: () => Promise<{ canceled: boolean; content?: string; filePath?: string; error?: string }>
  saveFile: (content: string) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>
  saveFileAs: (content: string) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>
  getFileContent: () => Promise<{ content: string; filePath: string | null }>
  setFileContent: (content: string) => Promise<{ success: boolean }>
  getFilePath: () => Promise<{ filePath: string | null }>
  openFileByPath: (filePath: string) => Promise<{ success: boolean; content?: string; filePath?: string; error?: string }>
  getPendingOpenFilePath: () => Promise<{ filePath: string | null }>
  saveImage: (payload: {
    data: Uint8Array
    fileName: string
    mimeType: string
    docFilePath: string | null
  }) => Promise<{ success: boolean; filePath?: string; fileName?: string; relativePath?: string; error?: string }>

  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  isMaximized: () => Promise<boolean>

  exportHTML: (html: string) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>
  exportPDF: (html: string, filePath?: string | null) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>
  exportDocx: (html: string, filePath?: string | null) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>

  getTheme: () => Promise<{ theme: string }>
  setTheme: (theme: string) => Promise<{ success: boolean }>

  setAutosave: (enabled: boolean) => Promise<{ success: boolean }>
  getAutosave: () => Promise<{ enabled: boolean }>

  // 配置持久化
  loadConfig: () => Promise<Record<string, unknown> | null>
  saveConfig: (config: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>

  // 应用信息 & 外部链接
  getAppVersion: () => Promise<string>
  openExternal: (url: string) => Promise<void>

  // 语言切换（同步主进程原生菜单）
  setLanguage: (lang: string) => Promise<{ success: boolean }>

  // 检查更新
  checkForUpdates: () => Promise<{
    hasUpdate: boolean
    hasVersionUpdate?: boolean
    localVersion?: string
    remoteVersion?: string
    remoteDate?: string
    localDate?: string
    error?: string
  }>

  onMenuEvent: (channel: string, callback: (...args: unknown[]) => void) => void
  removeMenuListener: (channel: string) => void
  onFileChanged: (callback: (content: string, filePath: string) => void) => void
  onOpenFilePath: (callback: (filePath: string) => void) => void
}

interface Window {
  electronAPI: ElectronAPI
}
