import { ipcMain, dialog } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

// 当前打开的文件状态
let currentFilePath: string | null = null
let currentFileContent: string = ''

export function registerFileIPC(): void {
  ipcMain.handle(IPC_CHANNELS.FILE_OPEN, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mdx'] },
        { name: '所有文件', extensions: ['*'] }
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
}

async function saveAs(content: string) {
  const result = await dialog.showSaveDialog({
    filters: [
      { name: 'Markdown', extensions: ['md'] },
      { name: '所有文件', extensions: ['*'] }
    ],
    defaultPath: currentFilePath || 'untitled.md'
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
