import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

let autosaveEnabled: boolean = true

export function registerAutosaveIPC(): void {
  ipcMain.handle(IPC_CHANNELS.AUTOSAVE_SET, (_event, enabled: boolean) => {
    autosaveEnabled = enabled
    return { success: true }
  })

  ipcMain.handle(IPC_CHANNELS.AUTOSAVE_GET, () => {
    return { enabled: autosaveEnabled }
  })
}

export { autosaveEnabled }
