import { app, ipcMain, net, shell } from 'electron'
import { statSync } from 'fs'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { mt, setMainLanguage, getMainLanguage, Language } from '../i18n'
import { applyMenu } from '../menu'

/** 根据主进程当前语言返回 locale */
function getLocale(): string {
  const lang = getMainLanguage()
  return lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja-JP' : 'en-US'
}

/** 版本号逐段比较：a > b 返回 1，a < b 返回 -1，相等返回 0 */
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0
    const vb = pb[i] ?? 0
    if (va > vb) return 1
    if (va < vb) return -1
  }
  return 0
}

/** release 目录中携带版本号的安装包文件名（nsis 与 portable 两种形态） */
const VERSION_FILE_REGEX = /^MDE Markdown Editor-(\d+\.\d+\.\d+)(?:-portable)?-x64\.exe$/i

interface ReleaseFile {
  name: string
  version: string
}

/** 从 GitHub release 目录拉取文件列表并解析版本，按版本升序返回 */
async function fetchReleaseFiles(): Promise<ReleaseFile[]> {
  const apiUrl = 'https://api.github.com/repos/albenq/MDE/contents/release'
  const response = await net.fetch(apiUrl, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  })
  if (!response.ok) {
    throw new Error(mt('native.updateGitHubError', { status: `${response.status} ${response.statusText}` }))
  }
  const items = (await response.json()) as Array<{ name?: string }>
  if (!Array.isArray(items)) {
    throw new Error(mt('native.updateNotFound'))
  }
  const files: ReleaseFile[] = []
  for (const item of items) {
    const name = item?.name
    if (!name) continue
    const match = VERSION_FILE_REGEX.exec(name)
    if (match) {
      files.push({ name, version: match[1] })
    }
  }
  if (files.length === 0) {
    throw new Error(mt('native.updateNotFound'))
  }
  files.sort((x, y) => compareVersions(x.version, y.version))
  return files
}

/** 获取指定文件在 GitHub 上的最新提交时间；文件无提交记录时返回 null（视为无时间更新） */
async function fetchFileCommitDate(fileName: string): Promise<Date | null> {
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
    throw new Error(mt('native.updateGitHubError', { status: `${response.status} ${response.statusText}` }))
  }
  const commits = (await response.json()) as Array<{
    commit?: {
      committer?: {
        date?: string
      }
    }
  }>
  if (!Array.isArray(commits) || commits.length === 0) {
    return null
  }
  const dateString = commits[0]?.commit?.committer?.date
  if (!dateString) {
    throw new Error(mt('native.updateNoRemoteTime'))
  }
  return new Date(dateString)
}

export function registerAppIPC(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => {
    return app.getVersion()
  })

  ipcMain.handle(IPC_CHANNELS.APP_OPEN_EXTERNAL, (_event, url: string) => {
    shell.openExternal(url)
    return { success: true }
  })

  // 语言切换：更新主进程语言并重建原生菜单
  ipcMain.handle(IPC_CHANNELS.APP_SET_LANGUAGE, (_event, lang: string) => {
    if (lang === 'zh' || lang === 'en' || lang === 'ja') {
      setMainLanguage(lang as Language)
      applyMenu()
      return { success: true }
    }
    return { success: false, error: `Unsupported language: ${lang}` }
  })

  ipcMain.handle(IPC_CHANNELS.APP_CHECK_UPDATE, async () => {
    try {
      const version = app.getVersion()
      const localDate = statSync(process.execPath).mtime

      // 1. 获取远程 release 目录中的全部安装包并解析出版本列表（升序）
      const files = await fetchReleaseFiles()
      const latest = files[files.length - 1]
      const remoteVersion = latest.version

      // 2. 版本差异比较：远程最高版本是否高于本地版本
      const hasVersionUpdate = compareVersions(remoteVersion, version) > 0

      // 3. 时间比较：优先检查"应关注"的目标文件
      //    - 存在版本更新 → 检查最新版本文件的提交时间
      //    - 无版本更新 → 检查本地同名版本文件是否被重新提交
      const target = hasVersionUpdate ? latest : files.find((f) => f.version === version)

      let hasTimeUpdate = false
      let remoteDate: Date | null = null
      if (target) {
        try {
          remoteDate = await fetchFileCommitDate(target.name)
          hasTimeUpdate = !!remoteDate && remoteDate.getTime() > localDate.getTime()
        } catch (err) {
          // 时间查询失败：有版本更新时忽略（版本差异已足以提示），否则上报错误
          if (!hasVersionUpdate) {
            return { error: String(err) }
          }
        }
      }

      const hasUpdate = hasVersionUpdate || hasTimeUpdate

      return {
        hasUpdate,
        hasVersionUpdate,
        localVersion: version,
        remoteVersion,
        remoteDate: remoteDate ? remoteDate.toLocaleString(getLocale()) : undefined,
        localDate: localDate.toLocaleString(getLocale()),
        releaseUrl: 'https://github.com/albenq/MDE/tree/master/release',
        version,
        fileName: target?.name
      }
    } catch (err) {
      return { error: String(err) }
    }
  })
}
