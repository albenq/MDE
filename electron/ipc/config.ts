import { ipcMain, app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

const CONFIG_FILE = 'mde.config'

function getConfigPath(): string {
  return join(app.getPath('userData'), CONFIG_FILE)
}

/** 同步读取配置文件（启动阶段使用，读取失败返回 null） */
export function readConfigSync(): Record<string, unknown> | null {
  const configPath = getConfigPath()
  try {
    if (existsSync(configPath)) {
      return JSON.parse(readFileSync(configPath, 'utf-8'))
    }
  } catch (err) {
    console.error('[Config] Load error:', err)
  }
  return null
}

export function registerConfigIPC(): void {
  ipcMain.handle(IPC_CHANNELS.CONFIG_LOAD, () => {
    return readConfigSync()
  })

  ipcMain.handle(IPC_CHANNELS.CONFIG_SAVE, (_event, config: Record<string, unknown>) => {
    const configPath = getConfigPath()
    try {
      writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8')
      return { success: true }
    } catch (err) {
      console.error('[Config] Save error:', err)
      return { success: false, error: String(err) }
    }
  })
}
