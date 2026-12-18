import { ipcMain, dialog } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { dirname, join, relative, sep } from 'path'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { resolveImageExtension, buildImageSaveName } from '../../shared/image-utils'
import { mt } from '../i18n'
import { getSuggestedDocumentName } from '../../shared/document-name'

// 当前打开的文件状态
let currentFilePath: string | null = null
let currentFileContent: string = ''
// 待打开的文件路径（渲染进程挂载后拉取，兜底事件时序问题）
let pendingOpenFilePath: string | null = null

export function setPendingOpenFilePath(filePath: string | null): void {
  pendingOpenFilePath = filePath
}

export function registerFileIPC(): void {
  ipcMain.handle(IPC_CHANNELS.FILE_OPEN, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mdx'] },
        { name: mt('native.allFiles'), extensions: ['*'] }
      ]
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true }
    }

    const filePath = result.filePaths[0]
    try {
      const content = await readFile(filePath, 'utf-8')
      currentFilePath = filePath
      currentFileContent = content
      return { canceled: false, content, filePath }
    } catch (err) {
      return { canceled: true, error: String(err) }
    }
  })

  ipcMain.handle(IPC_CHANNELS.FILE_SAVE, async (_event, content: string) => {
    if (!currentFilePath) {
      // 如果没打开文件，走另存为
      return await saveAs(content)
    }
    try {
      await writeFile(currentFilePath, content, 'utf-8')
      currentFileContent = content
      return { success: true, filePath: currentFilePath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC_CHANNELS.FILE_SAVE_AS, async (_event, content: string) => {
    return await saveAs(content)
  })

  ipcMain.handle(IPC_CHANNELS.FILE_GET_CONTENT, () => {
    return { content: currentFileContent, filePath: currentFilePath }
  })

  ipcMain.handle(IPC_CHANNELS.FILE_SET_CONTENT, (_event, content: string) => {
    currentFileContent = content
    return { success: true }
  })

  ipcMain.handle(IPC_CHANNELS.FILE_GET_PATH, () => {
    return { filePath: currentFilePath }
  })

  // 通过文件路径打开（Windows 文件关联双击触发）
  ipcMain.handle(IPC_CHANNELS.FILE_OPEN_PATH, async (_event, filePath: string) => {
    if (!filePath) {
      return { success: false, error: 'filePath is required' }
    }
    try {
      const content = await readFile(filePath, 'utf-8')
      currentFilePath = filePath
      currentFileContent = content
      return { success: true, content, filePath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // 渲染进程挂载后拉取待打开文件（兜底启动时序）
  ipcMain.handle(IPC_CHANNELS.FILE_GET_PENDING_PATH, () => {
    const filePath = pendingOpenFilePath
    pendingOpenFilePath = null
    return { filePath }
  })

  // 保存粘贴/拖放的图片到当前文档所在目录
  ipcMain.handle(
    IPC_CHANNELS.FILE_SAVE_IMAGE,
    async (
      _event,
      payload: { data: Uint8Array; fileName: string; mimeType: string; docFilePath: string | null }
    ) => {
      try {
        if (!payload?.data || payload.data.byteLength === 0) {
          return { success: false, error: 'empty image data' }
        }
        if (!payload.docFilePath) {
          return { success: false, error: 'no document file path' }
        }

        const ext = resolveImageExtension(payload.mimeType, payload.fileName, payload.data)
        if (!ext) {
          return { success: false, error: `unsupported image type: ${payload.mimeType}` }
        }

        const docDir = dirname(payload.docFilePath)
        const fileName = buildImageSaveName(ext, (name) => existsSync(join(docDir, name)))
        const filePath = join(docDir, fileName)
        await writeFile(filePath, Buffer.from(payload.data))

        // Markdown 链接使用相对路径（正斜杠分隔），预览通过 mde-asset:// 协议解析
        const relativePath = relative(docDir, filePath).split(sep).join('/')

        return { success: true, filePath, fileName, relativePath }
      } catch (err) {
        return { success: false, error: String(err) }
      }
    }
  )
}

async function saveAs(content: string) {
  const result = await dialog.showSaveDialog({
    filters: [
      { name: 'Markdown', extensions: ['md'] },
      { name: mt('native.allFiles'), extensions: ['*'] }
    ],
    defaultPath: currentFilePath
      ? join(dirname(currentFilePath), getSuggestedDocumentName(content))
      : getSuggestedDocumentName(content)
  })

  if (result.canceled || !result.filePath) {
    return { success: false, canceled: true }
  }

  try {
    await writeFile(result.filePath, content, 'utf-8')
    currentFilePath = result.filePath
    currentFileContent = content
    return { success: true, filePath: result.filePath }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

export { currentFilePath, currentFileContent }
