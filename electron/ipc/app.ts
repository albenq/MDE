import { app, ipcMain, net, shell } from 'electron'
import { statSync } from 'fs'
import { IPC_CHANNELS } from '../../shared/ipc-channels'

export function registerAppIPC(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => {
    return app.getVersion()
  })

  ipcMain.handle(IPC_CHANNELS.APP_OPEN_EXTERNAL, (_event, url: string) => {
    shell.openExternal(url)
    return { success: true }
  })

  ipcMain.handle(IPC_CHANNELS.APP_CHECK_UPDATE, async () => {
    try {
      const version = app.getVersion()
      const fileName = `MDE Markdown Editor-${version}-portable-x64.exe`
      const localDate = statSync(process.execPath).mtime

      const apiUrl = `https://api.github.com/repos/albenq/MDE/commits?path=${encodeURIComponent(
        `release/${fileName}`
      )}&page=1&per_page=1`

      const response = await net.fetch(apiUrl, {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        }
      })

      if (!response.ok) {
        return { error: `GitHub API 请求失败: ${response.status} ${response.statusText}` }
      }

      const commits = (await response.json()) as Array<{
        commit?: {
          committer?: {
            date?: string
          }
        }
      }>

      if (!Array.isArray(commits) || commits.length === 0) {
        return { error: '未在 GitHub release 目录中找到当前版本的文件' }
      }

      const remoteDateString = commits[0]?.commit?.committer?.date
      if (!remoteDateString) {
        return { error: '无法获取远程提交时间' }
      }

      const remoteDate = new Date(remoteDateString)
      const hasUpdate = remoteDate.getTime() > localDate.getTime()

      return {
        hasUpdate,
        remoteDate: remoteDate.toLocaleString('zh-CN'),
        localDate: localDate.toLocaleString('zh-CN'),
        releaseUrl: 'https://github.com/albenq/MDE/tree/master/release',
        version,
        fileName
      }
    } catch (err) {
      return { error: String(err) }
    }
  })
}
