import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile } from 'fs/promises'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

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

  ipcMain.handle(IPC_CHANNELS.EXPORT_PDF, async () => {
    const window = BrowserWindow.getFocusedWindow()
    if (window) {
      window.webContents.print({
        printBackground: true
      })
    }
    return { success: true }
  })
}
