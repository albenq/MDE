import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'

const electronAPI = {
  // 文件操作
  openFile: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN),
  saveFile: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE, content),
  saveFileAs: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE_AS, content),
  getFileContent: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_CONTENT),
  setFileContent: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SET_CONTENT, content),
  getFilePath: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_PATH),
  openFileByPath: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN_PATH, filePath),
  getPendingOpenFilePath: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_PENDING_PATH),
  saveImage: (payload: { data: Uint8Array; fileName: string; mimeType: string; docFilePath: string | null }) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE_IMAGE, payload),

  // 窗口操作
  minimizeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE),
  isMaximized: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_IS_MAXIMIZED),

  // 导出
  exportHTML: (html: string) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_HTML, html),
  exportPDF: (html: string, filePath?: string | null) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_PDF, html, filePath),
  exportDocx: (html: string, filePath?: string | null) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_DOCX, html, filePath),

  // 主题
  getTheme: () => ipcRenderer.invoke(IPC_CHANNELS.THEME_GET),
  setTheme: (theme: string) => ipcRenderer.invoke(IPC_CHANNELS.THEME_SET, theme),

  // 自动保存
  setAutosave: (enabled: boolean) => ipcRenderer.invoke(IPC_CHANNELS.AUTOSAVE_SET, enabled),
  getAutosave: () => ipcRenderer.invoke(IPC_CHANNELS.AUTOSAVE_GET),

  // 配置持久化
  loadConfig: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_LOAD),
  saveConfig: (config: Record<string, unknown>) => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_SAVE, config),

  // 应用信息
  getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
  openExternal: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_OPEN_EXTERNAL, url),
  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.APP_CHECK_UPDATE),
  setLanguage: (lang: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_SET_LANGUAGE, lang),

  // 菜单事件监听
  onMenuEvent: (channel: string, callback: (...args: unknown[]) => void) => {
    const validChannels = Object.values(IPC_CHANNELS).filter(c => c.startsWith('menu:'))
    if (validChannels.includes(channel as typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS])) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args))
    }
  },
  removeMenuListener: (channel: string) => {
    ipcRenderer.removeAllListeners(channel)
  },

  // 文件变化监听
  onFileChanged: (callback: (content: string, filePath: string) => void) => {
    ipcRenderer.on('file:changed', (_event, content, filePath) => callback(content, filePath))
  },

  // 文件关联双击打开监听 (Windows)
  onOpenFilePath: (callback: (filePath: string) => void) => {
    ipcRenderer.on(IPC_CHANNELS.FILE_OPEN_PATH, (_event, filePath) => callback(filePath))
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
