import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile, mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join, basename, extname } from 'path'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

/**
 * 根据 md 文件路径生成默认 PDF 保存路径
 * 规则: 与 md 文件同目录、同名（扩展名改为 .pdf）
 * 例如: C:\docs\笔记.md → C:\docs\笔记.pdf
 */
function defaultPdfPath(filePath: string | null): string {
  if (!filePath) return 'untitled.pdf'
  const dir = filePath.slice(0, filePath.length - basename(filePath).length)
  const name = basename(filePath, extname(filePath))
  return join(dir, `${name}.pdf`)
}

export function registerExportIPC(): void {
  ipcMain.handle(IPC_CHANNELS.EXPORT_HTML, async (_event, html: string) => {
    const result = await dialog.showSaveDialog({
      filters: [{ name: 'HTML', extensions: ['html'] }],
      defaultPath: 'export.html'
    })

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true }
    }

    try {
      const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MDE Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; line-height: 1.7; color: #1a1a2e; }
    pre { background: #f5f5f5; padding: 1rem; border-radius: 6px; overflow-x: auto; }
    code { background: #f0f0f0; padding: 0.2em 0.4em; border-radius: 3px; font-size: 0.9em; }
    pre code { background: none; padding: 0; }
    img { max-width: 100%; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; }
    blockquote { border-left: 4px solid #4a90d9; margin: 0; padding: 0.5em 1em; background: #f9f9f9; }
  </style>
</head>
<body>${html}</body>
</html>`
      await writeFile(result.filePath, fullHtml, 'utf-8')
      return { success: true, filePath: result.filePath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC_CHANNELS.EXPORT_PDF, async (_event, html: string, filePath: string | null) => {
    // 1. 弹出保存对话框，默认路径 = md 文件同目录同名 .pdf
    const result = await dialog.showSaveDialog({
      title: '导出为 PDF',
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
      defaultPath: defaultPdfPath(filePath)
    })

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true }
    }

    let tempDir: string | null = null
    let printWindow: BrowserWindow | null = null
    try {
      // 2. 将 HTML 写入临时文件，用隐藏窗口加载（保证 mde-asset:// 本地图片可访问）
      tempDir = await mkdtemp(join(tmpdir(), 'mde-pdf-'))
      const htmlFile = join(tempDir, 'export.html')
      await writeFile(htmlFile, html, 'utf-8')

      printWindow = new BrowserWindow({
        show: false,
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false
        }
      })

      await printWindow.loadFile(htmlFile)

      // 3. 等待所有图片/资源加载完成
      await new Promise<void>((resolve) => {
        const check = (): void => {
          printWindow?.webContents.executeJavaScript(
            'document.readyState === "complete" && Array.from(document.images).every(i => i.complete)'
          ).then((ready: unknown) => {
            if (ready) {
              resolve()
            } else {
              setTimeout(check, 100)
            }
          }).catch(() => resolve())
        }
        check()
      })

      // 4. 打印为 PDF（无边框、保留背景色）
      const pdfData = await printWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: { marginType: 'default' }
      })

      // 5. 写入目标文件
      await writeFile(result.filePath, pdfData)
      return { success: true, filePath: result.filePath }
    } catch (err) {
      console.error('[ExportIPC] PDF 导出失败:', err)
      return { success: false, error: String(err) }
    } finally {
      printWindow?.destroy()
      if (tempDir) {
        rm(tempDir, { recursive: true, force: true }).catch(() => {})
      }
    }
  })
}
