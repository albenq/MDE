import { ipcMain, app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

const CONFIG_FILE = 'mde.config'

function getConfigPath(): string {
  return join(app.getPath('userData'), CONFIG_FILE)
}

export function registerConfigIPC(): void {
  ipcMain.handle(IPC_CHANNELS.CONFIG_LOAD, () => {
    const configPath = getConfigPath()
    try {
      if (existsSync(configPath)) {
        const data = readFileSync(configPath, 'utf-8')
        return JSON.parse(data)
      }
    } catch (err) {
      console.error('[Config] Load error:', err)
    }
    return null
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
