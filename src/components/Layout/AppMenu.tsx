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
import { useT, LANGUAGES, useI18nStore } from '../../i18n'

export interface AppMenuProps {
  onSearch: () => void
}

interface UpdateCheckResult {
  hasUpdate: boolean
  hasVersionUpdate?: boolean
  localVersion?: string
  remoteVersion?: string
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

  const t = useT()
  const language = useI18nStore((s) => s.language)
  const setLanguage = useI18nStore((s) => s.setLanguage)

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
        setUpdateResult({ hasUpdate: false, error: t('menu.updateUnavailable') })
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
    { label: t('menu.newFile'), shortcut: 'Ctrl+N', action: () => fileService.newDocument() },
    { label: t('menu.openFile'), shortcut: 'Ctrl+O', action: () => fileService.open() },
    { label: t('menu.save'), shortcut: 'Ctrl+S', action: () => fileService.save() },
    { label: t('menu.saveAs'), shortcut: 'Ctrl+Shift+S', action: () => fileService.saveAs() },
    { divider: true },
    { label: t('menu.editMode'), active: viewMode === 'edit', action: () => setViewMode('edit') },
    { label: t('menu.splitMode'), active: viewMode === 'split', action: () => setViewMode('split') },
    { label: t('menu.previewMode'), active: viewMode === 'preview', action: () => setViewMode('preview') },
    { divider: true },
    { label: t('menu.toggleTheme'), active: theme === 'dark', action: handleThemeToggle },
    { divider: true },
    ...LANGUAGES.map((lang) => ({
      label: lang.native,
      active: language === lang.value,
      action: () => setLanguage(lang.value)
    })),
    { divider: true },
    { label: t('menu.searchReplace'), shortcut: 'Ctrl+F', action: onSearch },
    { label: t('menu.toc'), active: showToc, action: toggleToc },
    { divider: true },
    { label: t('menu.autosave'), active: autosave, action: () => setAutosave(!autosave) },
    { label: t('menu.wordWrap'), active: wordWrap, action: () => setWordWrap(!wordWrap) },
    { divider: true },
    { label: t('menu.exportHtml'), action: () => exportCurrentHTML() },
    { label: t('menu.exportPdf'), action: () => exportCurrentPDF() },
    { label: t('menu.exportWord'), action: () => exportCurrentDocx() },
    { divider: true },
    { label: t('menu.zoomOut'), action: handleZoomOut },
    { label: t('menu.zoomIn'), action: handleZoomIn },
    { divider: true },
    { label: t('menu.checkUpdates'), action: handleCheckUpdates },
    { label: t('menu.about'), action: () => setAboutOpen(true) }
  ]

  return (
    <>
      <div className="app-menu" ref={containerRef}>
        <button
          className="app-menu-btn"
          onClick={() => setOpen((prev) => !prev)}
          title={t('menu.menuButton')}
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

      <Dialog open={aboutOpen} onClose={() => setAboutOpen(false)} title={t('menu.about')}>
        <div className="about-content">
          <div className="about-logo">MDE</div>
          <p className="about-version">MDE Markdown Editor</p>
          <p className="about-version">{t('menu.version', { version: appVersion })}</p>
          <p className="about-author">{t('menu.author', { author: 'Alben Q' })}</p>
          <p className="about-desc">{t('menu.aboutDesc')}</p>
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

      <Dialog open={updateOpen} onClose={() => setUpdateOpen(false)} title={t('menu.checkUpdates')}>
        <div className="update-content">
          {updateLoading ? (
            <div className="update-loading">
              <span className="preview-spinner" />
              <span>{t('menu.checkingUpdates')}</span>
            </div>
          ) : updateResult?.error ? (
            <p className="update-error">{t('menu.updateFailed', { error: updateResult.error })}</p>
          ) : updateResult?.hasUpdate ? (
            <div>
              {updateResult.hasVersionUpdate ? (
                <p className="update-info">
                  {t('menu.updateNewVersion', { version: updateResult.remoteVersion || t('common.unknown') })}
                </p>
              ) : (
                <p className="update-info">{t('menu.updateByCommit')}</p>
              )}
              {updateResult.localVersion && updateResult.remoteVersion && (
                <p className="update-meta">
                  {t('menu.updateCurrentVersion', { version: updateResult.localVersion })} ·{' '}
                  {t('menu.updateLatestVersion', { version: updateResult.remoteVersion })}
                </p>
              )}
              <p className="update-meta">{t('menu.updateRemoteDate', { date: updateResult.remoteDate || t('common.unknown') })}</p>
              <p className="update-meta">{t('menu.updateLocalDate', { date: updateResult.localDate || t('common.unknown') })}</p>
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
            <p className="update-ok">{t('menu.upToDate')}</p>
          )}
        </div>
      </Dialog>
    </>
  )
}
