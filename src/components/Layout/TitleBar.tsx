import React, { useState, useEffect } from 'react'
import { useDocumentStore } from '../../store/document'
import { AppMenu } from './AppMenu'
import { useT } from '../../i18n'

interface TitleBarProps {
  onToggleSidebar: () => void
  onSearch: () => void
  onClose?: () => void
}

export const TitleBar: React.FC<TitleBarProps> = ({ onToggleSidebar, onSearch, onClose }) => {
  const { title, filePath, isDirty } = useDocumentStore()
  const t = useT()
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    const checkMaximized = async (): Promise<void> => {
      if (window.electronAPI) {
        const result = await window.electronAPI.isMaximized()
        setIsMaximized(result)
      }
    }
    checkMaximized()

    const handleMaximize = (): void => setIsMaximized(true)
    const handleUnmaximize = (): void => setIsMaximized(false)

    window.addEventListener('resize', () => {
      // Electron window state changes are handled via IPC
    })

    return () => {
      window.removeEventListener('resize', () => {})
    }
  }, [])

  const handleMinimize = (): void => {
    window.electronAPI?.minimizeWindow()
  }

  const handleMaximizeToggle = (): void => {
    window.electronAPI?.maximizeWindow()
  }

  const handleClose = (): void => {
    if (onClose) {
      onClose()
    } else {
      window.electronAPI?.closeWindow()
    }
  }

  const displayTitle = isDirty ? `${title} ●` : title

  return (
    <div className="titlebar" data-tauri-drag-region>
      <div className="titlebar-drag">
        <AppMenu onSearch={onSearch} />
        <button className="titlebar-btn" onClick={onToggleSidebar} title={t('titlebar.toggleSidebar')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="9" y1="3" x2="9" y2="21" />
          </svg>
        </button>
      </div>

      <div className="titlebar-title">
        <span className="titlebar-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4caf50" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <path d="M8 13h8" stroke="#4caf50" />
            <path d="M8 17h5" stroke="#4caf50" />
            <path d="M10 9H8" stroke="#4caf50" />
            <path d="M14 13l-4 4v-2.5L14 10.5 16.5 13z" stroke="#4caf50" fill="#4caf50" fillOpacity="0.3" />
          </svg>
        </span>
        <span className="titlebar-text">{displayTitle}</span>
        {filePath && <span className="titlebar-path" title={filePath}>{filePath}</span>}
      </div>

      <div className="titlebar-controls">
        <button className="titlebar-btn" onClick={handleMinimize} title={t('titlebar.minimize')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button className="titlebar-btn" onClick={handleMaximizeToggle} title={isMaximized ? t('titlebar.restore') : t('titlebar.maximize')}>
          {isMaximized ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3v3a2 2 0 0 1-2 2H3m0 0v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3m0 0h3a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v3z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
          )}
        </button>
        <button className="titlebar-btn titlebar-btn-close" onClick={handleClose} title={t('titlebar.close')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
