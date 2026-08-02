/**
 * 导出服务
 */
export const exportService = {
  /**
   * 导出为 HTML
   */
  async exportHTML(html: string): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      if (!window.electronAPI) {
        console.warn('[ExportService] electronAPI not available')
        return { success: false, error: 'electronAPI not available' }
      }

      const result = await window.electronAPI.exportHTML(html)
      return result
    } catch (err) {
      console.error('[ExportService] Error exporting HTML:', err)
      return { success: false, error: String(err) }
    }
  },

  /**
   * 导出为 PDF（html: 完整 HTML 文档，filePath: 当前 md 文件路径，用于默认保存位置）
   */
  async exportPDF(
    html: string,
    filePath?: string | null
  ): Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }> {
    try {
      if (!window.electronAPI) {
        return { success: false, error: 'electronAPI not available' }
      }

      const result = await window.electronAPI.exportPDF(html, filePath ?? null)
      return result
    } catch (err) {
      console.error('[ExportService] Error exporting PDF:', err)
      return { success: false, error: String(err) }
    }
  },

  /**
   * 导出为 Word 文档（html: 渲染后的 body 内容，filePath: 当前 md 文件路径，用于默认保存位置）
   */
  async exportDocx(
    html: string,
    filePath?: string | null
  ): Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }> {
    try {
      if (!window.electronAPI) {
        return { success: false, error: 'electronAPI not available' }
      }

      const result = await window.electronAPI.exportDocx(html, filePath ?? null)
      return result
    } catch (err) {
      console.error('[ExportService] Error exporting DOCX:', err)
      return { success: false, error: String(err) }
    }
  }
}
