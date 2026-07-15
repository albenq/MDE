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
   * 打印/导出为 PDF
   */
  async exportPDF(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!window.electronAPI) {
        return { success: false, error: 'electronAPI not available' }
      }

      const result = await window.electronAPI.exportPDF()
      return result
    } catch (err) {
      console.error('[ExportService] Error exporting PDF:', err)
      return { success: false, error: String(err) }
    }
  }
}
