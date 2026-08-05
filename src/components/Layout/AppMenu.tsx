import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useEditorStore } from '../../store/editor'
import { fileService } from '../../services/file-service'
import {
  exportCurrentHTML,
  exportCurrentPDF,
  exportCurrentDocx
} from '../../services/export-helper'
import { Dialog } from '../common/Dialog'
import { APP_VERSION, GITHUB_URL, RELEASE_URL } from '../../constants/app'

export interface AppMenuProps {
  onSearch: () => void
}

interface UpdateCheckResult {
  hasUpdate: boolean
  remoteDate?: string
  localDate?: string
  error?: string
}

interface MenuItemConfig {
  label: string
  shortcut?: string
  active?: boolean
  action?: () => void
}

export const AppMenu: React.FC<AppMenuProps> = ({ onSearch }) => {
  const [open, setOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null)
  const [appVersion, setAppVersion] = useState<string>(APP_VERSION)
  const containerRef = useRef<HTMLDivElement>(null)

  const {
    viewMode,
    setViewMode,
    theme,
    setTheme,
    showToc,
    toggleToc,
    autosave,
    setAutosave,
    wordWrap,
    setWordWrap,
    fontSize,
    setFontSize
  } = useEditorStore()

  // 获取真实应用版本号
  useEffect(() => {
    if (!window.electronAPI?.getAppVersion) return
    window.electronAPI
      .getAppVersion()
      .then((version) => {
        if (typeof version === 'string' && version) {
          setAppVersion(version)
        }
      })
      .catch(() => {})
  }, [])

  // 点击外部或按 Esc 关闭菜单
  useEffect(() => {
    if (!open) return

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const closeThen = useCallback((action: () => void) => {
    setOpen(false)
    // 延迟一帧执行，避免菜单未收起时弹出对话框导致焦点异常
    requestAnimationFrame(() => action())
  }, [])

  const handleThemeToggle = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    if (window.electronAPI) {
      window.electronAPI.setTheme(newTheme)
    }
  }, [theme, setTheme])

  const handleZoomIn = useCallback(() => {
    setFontSize(Math.min(40, fontSize + 1))
  }, [fontSize, setFontSize])

  const handleZoomOut = useCallback(() => {
    setFontSize(Math.max(10, fontSize - 1))
  }, [fontSize, setFontSize])

  const handleCheckUpdates = useCallback(async () => {
    setUpdateOpen(true)
    setUpdateLoading(true)
    setUpdateResult(null)

    try {
      if (!window.electronAPI?.checkForUpdates) {
        setUpdateResult({ hasUpdate: false, error: '检查更新功能不可用' })
        return
      }
      const result = await window.electronAPI.checkForUpdates()
      setUpdateResult(result)
    } catch (err) {
      setUpdateResult({ hasUpdate: false, error: String(err) })
    } finally {
      setUpdateLoading(false)
    }
  }, [])

  const openExternal = useCallback((url: string) => {
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url)
    } else {
      window.open(url, '_blank')
    }
  }, [])

  const menuItems: (MenuItemConfig | { divider: true })[] = [
    { label: '新建文件', shortcut: 'Ctrl+N', action: () => fileService.newDocument() },
    { label: '打开文件', shortcut: 'Ctrl+O', action: () => fileService.open() },
    { label: '保存', shortcut: 'Ctrl+S', action: () => fileService.save() },
    { label: '另存为', shortcut: 'Ctrl+Shift+S', action: () => fileService.saveAs() },
    { divider: true },
    { label: '编辑模式', active: viewMode === 'edit', action: () => setViewMode('edit') },
    { label: '分屏模式', active: viewMode === 'split', action: () => setViewMode('split') },
    { label: '预览模式', active: viewMode === 'preview', action: () => setViewMode('preview') },
    { divider: true },
    { label: '切换主题', active: theme === 'dark', action: handleThemeToggle },
    { divider: true },
    { label: '搜索/替换', shortcut: 'Ctrl+F', action: onSearch },
    { label: '目录', active: showToc, action: toggleToc },
    { divider: true },
    { label: '自动保存', active: autosave, action: () => setAutosave(!autosave) },
    { label: '自动换行', active: wordWrap, action: () => setWordWrap(!wordWrap) },
    { divider: true },
    { label: '导出 HTML', action: () => exportCurrentHTML() },
    { label: '导出 PDF', action: () => exportCurrentPDF() },
    { label: '导出 Word', action: () => exportCurrentDocx() },
    { divider: true },
    { label: '缩小字体', action: handleZoomOut },
    { label: '放大字体', action: handleZoomIn },
    { divider: true },
    { label: '检查更新', action: handleCheckUpdates },
    { label: '关于 MDE', action: () => setAboutOpen(true) }
  ]

  return (
    <>
      <div className="app-menu" ref={containerRef}>
        <button
          className="app-menu-btn"
          onClick={() => setOpen((prev) => !prev)}
          title="菜单"
          aria-haspopup="true"
          aria-expanded={open}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {open && (
          <div className="app-menu-dropdown">
            {menuItems.map((item, index) => {
              if ('divider' in item) {
                return <div key={index} className="app-menu-divider" />
              }

              return (
                <button
                  key={index}
                  className={`app-menu-item ${item.active ? 'active' : ''}`}
                  onClick={() => item.action && closeThen(item.action)}
                >
                  <span className="app-menu-check" aria-hidden="true">
                    {item.active ? '✓' : ''}
                  </span>
                  <span className="app-menu-label">{item.label}</span>
                  {item.shortcut && (
                    <span className="app-menu-shortcut">{item.shortcut}</span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <Dialog open={aboutOpen} onClose={() => setAboutOpen(false)} title="关于 MDE">
        <div className="about-content">
          <div className="about-logo">MDE</div>
          <p className="about-version">MDE Markdown Editor</p>
          <p className="about-version">版本：{appVersion}</p>
          <p className="about-author">作者：Alben Q</p>
          <p className="about-desc">
            全功能桌面端 Markdown 编辑器，基于 Electron + React + CodeMirror 构建。
          </p>
          <a
            className="modal-link"
            href={GITHUB_URL}
            onClick={(e) => {
              e.preventDefault()
              openExternal(GITHUB_URL)
            }}
          >
            {GITHUB_URL}
          </a>
        </div>
      </Dialog>

      <Dialog open={updateOpen} onClose={() => setUpdateOpen(false)} title="检查更新">
        <div className="update-content">
          {updateLoading ? (
            <div className="update-loading">
              <span className="preview-spinner" />
              <span>正在检查更新...</span>
            </div>
          ) : updateResult?.error ? (
            <p className="update-error">检查更新失败：{updateResult.error}</p>
          ) : updateResult?.hasUpdate ? (
            <div>
              <p className="update-info">发现新版本，可前往下载。</p>
              <p className="update-meta">远程版本日期：{updateResult.remoteDate || '未知'}</p>
              <p className="update-meta">当前版本日期：{updateResult.localDate || '未知'}</p>
              <a
                className="modal-link"
                href={RELEASE_URL}
                onClick={(e) => {
                  e.preventDefault()
                  openExternal(RELEASE_URL)
                }}
              >
                {RELEASE_URL}
              </a>
            </div>
          ) : (
            <p className="update-ok">已是最新版本</p>
          )}
        </div>
      </Dialog>
    </>
  )
}
