import React from 'react'
import { useDocumentStore } from '../../store/document'
import { useEditorStore } from '../../store/editor'
import { getTimeString } from '../../utils/misc'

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
  const [timeStr, setTimeStr] = React.useState(getTimeString())

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(getTimeString())
    }, 30000)
    return () => clearInterval(timer)
  }, [])

  const viewModeLabel: Record<string, string> = {
    edit: '编辑',
    preview: '预览',
    split: '分屏'
  }

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        <span className="statusbar-item" title="光标位置">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          第 {cursorLine} 行，第 {cursorColumn} 列
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="字数统计">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {wordCount} 词 / {charCount} 字
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="语法">
          {grammarStatus}
        </span>
      </div>

      <div className="statusbar-right">
        <span className="statusbar-item" title="自动保存">
          {autosave ? '⚡ 自动保存' : '⏸ 暂停保存'}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="字体大小">
          {fontSize}px
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="视图模式">
          {viewModeLabel[viewMode]}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="主题">
          {theme === 'light' ? '☀️ 亮色' : '🌙 暗色'}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="文件状态">
          {isDirty ? '● 未保存' : '✓ 已保存'}
        </span>
        <span className="statusbar-divider" />
        <span className="statusbar-item" title="时间">
          {timeStr}
        </span>
      </div>
    </div>
  )
}
