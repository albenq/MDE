import { useDocumentStore } from '../store/document'

export interface FileResult {
  success: boolean
  content?: string
  filePath?: string
  canceled?: boolean
  error?: string
}

/**
 * 文件服务 - 封装 electronAPI 文件操作
 */
export const fileService = {
  /**
   * 打开文件对话框并读取文件
   */
  async open(): Promise<FileResult> {
    try {
      if (!window.electronAPI) {
        console.warn('[FileService] electronAPI not available (running in browser?)')
        return { success: false, error: 'electronAPI not available' }
      }

      const result = await window.electronAPI.openFile()
      if (!result.canceled && result.content !== undefined) {
        const store = useDocumentStore.getState()
        store.setContent(result.content)
        store.setFilePath(result.filePath || null)
        store.setIsDirty(false)
      }

      return {
        success: !result.canceled,
        content: result.content,
        filePath: result.filePath,
        canceled: result.canceled,
        error: result.error
      }
    } catch (err) {
      console.error('[FileService] Error opening file:', err)
      return { success: false, error: String(err) }
    }
  },

  /**
   * 保存文件（另存为当前无路径时）
   */
  async save(content?: string): Promise<FileResult> {
    try {
      if (!window.electronAPI) {
        console.warn('[FileService] electronAPI not available')
        return { success: false, error: 'electronAPI not available' }
      }

      const docContent = content ?? useDocumentStore.getState().content
      const { filePath } = useDocumentStore.getState()

      if (!filePath) {
        return await this.saveAs(docContent)
      }

      const result = await window.electronAPI.saveFile(docContent)
      if (result.success) {
        useDocumentStore.getState().setIsDirty(false)
      }

      return result
    } catch (err) {
      console.error('[FileService] Error saving file:', err)
      return { success: false, error: String(err) }
    }
  },

  /**
   * 另存为
   */
  async saveAs(content?: string): Promise<FileResult> {
    try {
      if (!window.electronAPI) {
        console.warn('[FileService] electronAPI not available')
        return { success: false, error: 'electronAPI not available' }
      }

      const docContent = content ?? useDocumentStore.getState().content
      const result = await window.electronAPI.saveFileAs(docContent)

      if (result.success && result.filePath) {
        const store = useDocumentStore.getState()
        store.setFilePath(result.filePath)
        store.setIsDirty(false)
      }

      return result
    } catch (err) {
      console.error('[FileService] Error saving file as:', err)
      return { success: false, error: String(err) }
    }
  },

  /**
   * 新建文档
   */
  newDocument(): void {
    useDocumentStore.getState().newDocument()
  }
}
