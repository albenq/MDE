import { app, BrowserWindow, shell, protocol, net } from 'electron'
import { join, extname, dirname, resolve, normalize, basename } from 'path'
import { existsSync, readdirSync } from 'fs'
import { pathToFileURL } from 'url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerFileIPC } from './ipc/file'
import { registerWindowIPC } from './ipc/window'
import { registerExportIPC } from './ipc/export'
import { registerThemeIPC } from './ipc/theme'
import { registerAutosaveIPC } from './ipc/autosave'
import { registerConfigIPC, readConfigSync } from './ipc/config'
import { registerAppIPC } from './ipc/app'
import { createMenu } from './menu'
import { setMainLanguage, Language } from './i18n'
import { setPendingOpenFilePath } from './ipc/file'
import './ipc/index'

let mainWindow: BrowserWindow | null = null

// Windows 文件关联支持的扩展名
const MARKDOWN_EXTENSIONS = ['.md', '.markdown', '.mdown', '.mdx']

// 自定义协议：用于在预览中加载本地图片（绕过 file:// 的 CSP/安全限制）
// 必须在 app ready 之前注册
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'mde-asset',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
])

// 递归查找时跳过的目录（避免遍历 node_modules 等）
const SKIP_DIRS = new Set(['node_modules', '.git', '.svn', '.hg', 'dist', 'out', 'release'])

/**
 * 在目录下递归查找同名文件（Obsidian 附件可能存放在任意子目录）
 * @param rootDir 起始目录
 * @param target  目标文件名
 * @param depth   当前递归深度
 */
function findFileRecursive(rootDir: string, target: string, depth: number = 0): string | null {
  if (depth > 8) return null // 限制递归深度，防止性能问题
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
 * 注册 mde-asset:// 协议处理
 * 两种 URL 格式:
 *   1. mde-asset://local/<encodeURIComponent(绝对路径)>   - 精确路径
 *   2. mde-asset://find/<encodeURIComponent(md目录)>/<encodeURIComponent(相对路径)> - 递归查找
 */
function registerAssetProtocol(): void {
  protocol.handle('mde-asset', async (request) => {
    try {
      const url = new URL(request.url)
      const host = url.host // 'local' 或 'find'

      if (host === 'find') {
        // 格式: /<mdDir>/<relPath>，两者均经 encodeURIComponent
        const parts = url.pathname.slice(1).split('/')
        const mdDir = decodeURIComponent(parts[0] || '')
        const relPath = decodeURIComponent(parts.slice(1).join('/') || '')
        if (!mdDir || !relPath) {
          return new Response('Bad Request', { status: 400 })
        }
        // 1. 精确路径
        const exact = resolve(mdDir, relPath)
        if (existsSync(exact)) {
          return await net.fetch(pathToFileURL(exact).toString())
        }
        // 2. 相对子路径在 md 目录下递归查找（仅文件名部分）
        const fileName = basename(relPath)
        const found = findFileRecursive(mdDir, fileName)
        if (found) {
          return await net.fetch(pathToFileURL(found).toString())
        }
        return new Response('Not Found', { status: 404 })
      }

      // local 模式: 精确路径
      const rawPath = url.pathname.startsWith('/') ? url.pathname.slice(1) : url.pathname
      const filePath = normalize(decodeURIComponent(rawPath))
      if (!filePath || !existsSync(filePath)) {
        return new Response('Not Found', { status: 404 })
      }
      // 使用 net.fetch 读取本地文件（走 Chromium 网络栈，支持流式读取）
      return await net.fetch(pathToFileURL(filePath).toString())
    } catch (err) {
      console.error('[MDE] mde-asset 协议处理失败:', err)
      return new Response('Internal Server Error', { status: 500 })
    }
  })
}

/**
 * 从命令行参数中提取 markdown 文件路径（Windows 文件关联双击时 Windows 会
 * 将文件路径作为参数传入）。排除可执行文件本身。
 */
function getFilePathFromArgv(argv: string[]): string | null {
  for (const arg of argv.slice(1)) {
    if (arg.includes('electron') || arg.includes('MDE') || arg.endsWith('.exe')) continue
    if (MARKDOWN_EXTENSIONS.includes(extname(arg).toLowerCase()) && existsSync(arg)) {
      return arg
    }
  }
  return null
}

/** 记录并尝试将文件路径发送给渲染进程打开 */
function sendFilePathToRenderer(filePath: string): void {
  // 始终记录待打开路径，渲染进程挂载后拉取（兜底事件时序问题）
  setPendingOpenFilePath(filePath)
  if (!mainWindow) return
  if (mainWindow.webContents.isLoading()) {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow?.webContents.send('file:open-path', filePath)
    })
  } else {
    mainWindow.webContents.send('file:open-path', filePath)
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true)
  })

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false)
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// 单实例锁：确保双击 md 文件时复用已有实例，而不是启动多个进程
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    // 应用已运行时再次双击文件 → 聚焦窗口并打开新文件
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
    const filePath = getFilePathFromArgv(argv)
    if (filePath) {
      sendFilePathToRenderer(filePath)
    }
  })

  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.mde')

    registerAssetProtocol()

    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    registerFileIPC()
    registerWindowIPC()
    registerExportIPC()
    registerThemeIPC()
    registerAutosaveIPC()
    registerConfigIPC()
    registerAppIPC()

    // 启动时应用已保存的语言（在创建原生菜单之前）
    const config = readConfigSync()
    if (config?.language === 'zh' || config?.language === 'en' || config?.language === 'ja') {
      setMainLanguage(config.language as Language)
    }
    createMenu()

    createWindow()

    // 启动时携带文件路径（首次双击打开）
    const startupFilePath = getFilePathFromArgv(process.argv)
    if (startupFilePath) {
      sendFilePathToRenderer(startupFilePath)
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}

export { mainWindow }
