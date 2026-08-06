import React from 'react'
import { useDocumentStore } from '../../store/document'
import { useEditorStore } from '../../store/editor'
import { getTimeString } from '../../utils/misc'
import { useT } from '../../i18n'

interface StatusBarProps {
  cursorLine: number
  cursorColumn: number
  wordCount: number
  charCount: number
  grammarStatus: string
}

export const StatusBar: React.FC<StatusBarProps> = ({
  cursorLine,
  cursorColumn,
  wordCount,
  charCount,
  grammarStatus
}) => {
  const { isDirty } = useDocumentStore()
  const { viewMode, theme, autosave, fontSize } = useEditorStore()
  const t = useT()
  const [timeStr, setTimeStr] = React.useState(getTimeString())

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(getTimeString())
    }, 30000)
    return () => clearInterval(timer)
  }, [])

  const viewModeLabel: Record<string, string> = {
    edit: t('statusbar.modeEdit'),
    preview: t('statusbar.modePreview'),
    split: t('statusbar.modeSplit')
  }

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        <span className="statusbar-item" title={t('statusbar.titleCursor')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          {t('statusbar.cursorPos', { line: cursorLine, column: cursorColumn })}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleWordCount')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {t('statusbar.wordCount', { words: wordCount, chars: charCount })}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleGrammar')}>
          {grammarStatus}
        </span>
      </div>

      <div className="statusbar-right">
        <span className="statusbar-item" title={t('statusbar.titleAutosave')}>
          {autosave ? t('statusbar.autosaveOn') : t('statusbar.autosavePaused')}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleFontSize')}>
          {fontSize}px
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleViewMode')}>
          {viewModeLabel[viewMode]}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleTheme')}>
          {theme === 'light' ? t('statusbar.lightTheme') : t('statusbar.darkTheme')}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleFileState')}>
          {isDirty ? t('statusbar.unsaved') : t('statusbar.saved')}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title={t('statusbar.titleTime')}>
          {timeStr}
        </span>
      </div>
    </div>
  )
}
