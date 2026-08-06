import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile, mkdtemp, rm, readFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join, basename, extname, resolve, normalize, dirname } from 'path'
import { existsSync, readdirSync } from 'fs'
import { pathToFileURL } from 'url'
import HTMLtoDOCX from '@turbodocx/html-to-docx'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { mt } from '../i18n'

// 递归查找时跳过的目录（与 main.ts 保持一致）
const SKIP_DIRS = new Set(['node_modules', '.git', '.svn', '.hg', 'dist', 'out', 'release'])

/**
 * 在目录下递归查找同名文件（与 main.ts 的 findFileRecursive 一致）
 */
function findFileRecursive(rootDir: string, target: string, depth: number = 0): string | null {
  if (depth > 8) return null
  let entries: import('fs').Dirent[]
  try {
    entries = readdirSync(rootDir, { withFileTypes: true })
  } catch {
    return null
  }
  for (const entry of entries) {
    const full = join(rootDir, entry.name)
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      const found = findFileRecursive(full, target, depth + 1)
      if (found) return found
    } else if (entry.name.toLowerCase() === target.toLowerCase()) {
      return full
    }
  }
  return null
}

/**
 * 将 mde-asset:// URL 解析为本地文件路径
 * 格式:
 *   mde-asset://local/<encodeURIComponent(绝对路径)>
 *   mde-asset://find/<encodeURIComponent(md目录)>/<encodeURIComponent(相对路径)>
 */
function resolveAssetPath(url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.host
    if (host === 'find') {
      const parts = parsed.pathname.slice(1).split('/')
      const mdDir = decodeURIComponent(parts[0] || '')
      const relPath = decodeURIComponent(parts.slice(1).join('/') || '')
      if (!mdDir || !relPath) return null
      const exact = resolve(mdDir, relPath)
      if (existsSync(exact)) return exact
      const fileName = basename(relPath)
      return findFileRecursive(mdDir, fileName)
    }
    // local 模式
    const rawPath = parsed.pathname.startsWith('/') ? parsed.pathname.slice(1) : parsed.pathname
    const filePath = normalize(decodeURIComponent(rawPath))
    return existsSync(filePath) ? filePath : null
  } catch {
    return null
  }
}

/**
 * 将 HTML 中的 mde-asset:// 图片 URL 替换为 data URI（便于嵌入 docx）
 * 同时也处理 file:// 与绝对路径图片
 */
async function inlineLocalImages(html: string): Promise<string> {
  const IMG_RE = /<img\s[^>]*?src="([^"]+)"/g
  let result = html
  let match: RegExpExecArray | null

  while ((match = IMG_RE.exec(html)) !== null) {
    const src = match[1]
    let filePath: string | null = null

    if (src.startsWith('mde-asset://')) {
      filePath = resolveAssetPath(src)
    } else if (src.startsWith('file://')) {
      try {
        filePath = decodeURIComponent(new URL(src).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
        if (!existsSync(filePath)) filePath = null
      } catch {
        filePath = null
      }
    } else if (/^[a-zA-Z]:[\\/]/.test(src) || src.startsWith('\\\\')) {
      // Windows 绝对路径
      if (existsSync(src)) filePath = src
    }

    if (filePath && existsSync(filePath)) {
      try {
        const data = await readFile(filePath)
        const mime = getMimeType(filePath)
        const dataUri = `data:${mime};base64,${data.toString('base64')}`
        result = result.replace(match[0], match[0].replace(`src="${src}"`, `src="${dataUri}"`))
      } catch (err) {
        console.warn('[ExportIPC] 图片内联失败:', filePath, err)
      }
    }
  }
  return result
}

/** 根据扩展名推断 MIME 类型（常见图片格式） */
function getMimeType(filePath: string): string {
  const ext = extname(filePath).toLowerCase()
  const map: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.ico': 'image/x-icon',
    '.tiff': 'image/tiff',
    '.avif': 'image/avif'
  }
  return map[ext] || 'application/octet-stream'
}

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

/**
 * 根据 md 文件路径生成默认 DOCX 保存路径
 * 规则: 与 md 文件同目录、同名（扩展名改为 .docx）
 */
function defaultDocxPath(filePath: string | null): string {
  if (!filePath) return 'untitled.docx'
  const dir = filePath.slice(0, filePath.length - basename(filePath).length)
  const name = basename(filePath, extname(filePath))
  return join(dir, `${name}.docx`)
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
      title: mt('native.exportPdfTitle'),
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

  ipcMain.handle(IPC_CHANNELS.EXPORT_DOCX, async (_event, html: string, filePath: string | null) => {
    // 1. 弹出保存对话框，默认路径 = md 文件同目录同名 .docx
    const result = await dialog.showSaveDialog({
      title: mt('native.exportWordTitle'),
      filters: [{ name: mt('native.wordDoc'), extensions: ['docx'] }],
      defaultPath: defaultDocxPath(filePath)
    })

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true }
    }

    try {
      // 2. 将本地图片（mde-asset:// / file:// / 绝对路径）内联为 data URI
      //    html-to-docx 无法访问自定义协议，内联后可嵌入 docx
      const htmlWithInlineImages = await inlineLocalImages(html)

      // 3. 转换为 docx（页面样式保持默认白色，不继承应用暗黑主题）
      const docxBuffer = await HTMLtoDOCX(htmlWithInlineImages, null, {
        title: basename(result.filePath, extname(result.filePath)),
        creator: 'MDE Markdown Editor',
        font: '微软雅黑',
        fontSize: 22, // HIP (half-points): 22 = 11pt
        margins: {
          top: 1440,
          right: 1800,
          bottom: 1440,
          left: 1800
        },
        table: {
          borderOptions: {
            size: 4,
            color: '000000'
          }
        },
        preprocessing: {
          skipHTMLMinify: true
        }
      })

      // 4. 写入目标文件（Buffer | ArrayBuffer）
      const buf = docxBuffer instanceof Buffer ? docxBuffer : Buffer.from(docxBuffer as ArrayBuffer)
      await writeFile(result.filePath, buf)
      return { success: true, filePath: result.filePath }
    } catch (err) {
      console.error('[ExportIPC] DOCX 导出失败:', err)
      return { success: false, error: String(err) }
    }
  })
}
