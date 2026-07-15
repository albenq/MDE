import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

let currentTheme: string = 'light'

export function registerThemeIPC(): void {
  ipcMain.handle(IPC_CHANNELS.THEME_GET, () => {
    return { theme: currentTheme }
  })

  ipcMain.handle(IPC_CHANNELS.THEME_SET, (_event, theme: string) => {
    currentTheme = theme
    return { success: true }
  })
}

export { currentTheme }
