import React, { useCallback } from 'react'
import { useEditorStore, ViewMode } from '../../store/editor'
import { useDocumentStore } from '../../store/document'

interface ToolBarProps {
  onNewFile: () => void
  onOpenFile: () => void
  onSaveFile: () => void
  onSaveAs: () => void
  onSearch: () => void
  onToggleToc: () => void
  onExportHTML: () => void
  onExportPDF: () => void
  onExportDocx: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

export const ToolBar: React.FC<ToolBarProps> = ({ onNewFile, onOpenFile, onSaveFile, onSaveAs, onSearch, onToggleToc, onExportHTML, onExportPDF, onExportDocx, onZoomIn, onZoomOut }) => {
  const {
    viewMode,
    setViewMode,
    theme,
    setTheme,
    showToc,
    autosave,
    setAutosave,
    wordWrap,
    setWordWrap
  } = useEditorStore()

  const { isDirty } = useDocumentStore()

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode)
  }, [setViewMode])

  const handleThemeToggle = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    if (window.electronAPI) {
      window.electronAPI.setTheme(newTheme)
    }
  }, [theme, setTheme])

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        {/* 文件操作 */}
        <button className="toolbar-btn" onClick={onNewFile} title="新建文件 (Ctrl+N)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="12" y1="18" x2="12" y2="12" />
            <line x1="9" y1="15" x2="15" y2="15" />
          </svg>
        </button>
        <button className="toolbar-btn" onClick={onOpenFile} title="打开文件 (Ctrl+O)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </button>
        <button className="toolbar-btn" onClick={onSaveFile} title="保存文件 (Ctrl+S)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
        </button>
        <button className="toolbar-btn" onClick={onSaveAs} title="另存为... (Ctrl+Shift+S)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="7 3 7 8 15 8" />
            <path d="M17 17l-5-5-5 5" />
            <path d="M12 12v9" />
          </svg>
        </button>

        <div className="toolbar-divider" />

        {/* 视图模式切换 */}
        <div className="toolbar-btn-group">
          <button
            className={`toolbar-btn ${viewMode === 'edit' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('edit')}
            title="编辑模式"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button
            className={`toolbar-btn ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('split')}
            title="分屏模式"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="12" y1="3" x2="12" y2="21" />
            </svg>
          </button>
          <button
            className={`toolbar-btn ${viewMode === 'preview' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('preview')}
            title="预览模式"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* 主题切换 */}
        <button className="toolbar-btn" onClick={handleThemeToggle} title={theme === 'light' ? '切换暗色主题' : '切换亮色主题'}>
          {theme === 'light' ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>

        <div className="toolbar-divider" />

        {/* 搜索 */}
        <button className="toolbar-btn" onClick={onSearch} title="搜索/替换 (Ctrl+F)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </button>

        {/* 目录 */}
        <button className={`toolbar-btn ${showToc ? 'active' : ''}`} onClick={onToggleToc} title="目录">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
        </button>

        <div className="toolbar-divider" />

        {/* 自动保存 */}
        <button
          className={`toolbar-btn ${autosave ? 'active' : ''}`}
          onClick={() => setAutosave(!autosave)}
          title={autosave ? '自动保存已开启' : '自动保存已关闭'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
        </button>

        {/* 自动换行 */}
        <button
          className={`toolbar-btn ${wordWrap ? 'active' : ''}`}
          onClick={() => setWordWrap(!wordWrap)}
          title={wordWrap ? '自动换行：开启' : '自动换行：关闭'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h8" />
            <path d="M17 17l3-3-3-3" />
          </svg>
        </button>

        {/* 导出 HTML */}
        <button className="toolbar-btn" onClick={onExportHTML} title="导出 HTML">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </button>

        {/* 导出 PDF - PDF 文件图标（红底白字） */}
        <button className="toolbar-btn" onClick={onExportPDF} title="导出 PDF">
          <svg width="16" height="18" viewBox="0 0 24 26" fill="none">
            {/* 文件外形（圆角矩形，红色填充） */}
            <path
              d="M5 2.5 A2.5 2.5 0 0 1 7.5 0 L16.5 0 A2.5 2.5 0 0 1 19 2.5 L19 3 L20 3 A2 2 0 0 1 22 5 L22 23 A2 2 0 0 1 20 25 L4 25 A2 2 0 0 1 2 23 L2 5 A2 2 0 0 1 4 3 L5 3 Z"
              fill="#E53935"
            />
            {/* 左上角折角（模拟文件页角） */}
            <path d="M16.5 0 L19 3 L20 3 L19 3 L19 0 Z" fill="#C62828" opacity="0.6" />
            {/* PDF 文字 */}
            <text x="12" y="17" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF" fontFamily="Arial, sans-serif">PDF</text>
          </svg>
        </button>

        {/* 导出 Word - Word 文件图标（蓝底白 W） */}
        <button className="toolbar-btn" onClick={onExportDocx} title="导出 Word 文档">
          <svg width="16" height="18" viewBox="0 0 24 26" fill="none">
            {/* 文件外形（圆角矩形，Word 蓝色填充） */}
            <path
              d="M5 2.5 A2.5 2.5 0 0 1 7.5 0 L16.5 0 A2.5 2.5 0 0 1 19 2.5 L19 3 L20 3 A2 2 0 0 1 22 5 L22 23 A2 2 0 0 1 20 25 L4 25 A2 2 0 0 1 2 23 L2 5 A2 2 0 0 1 4 3 L5 3 Z"
              fill="#2B579A"
            />
            {/* 左上角折角 */}
            <path d="M16.5 0 L19 3 L20 3 L19 3 L19 0 Z" fill="#1E3E6E" opacity="0.6" />
            {/* W 字母 */}
            <text x="12" y="17" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF" fontFamily="Arial, sans-serif">W</text>
          </svg>
        </button>

        <div className="toolbar-divider" />

        {/* 字体缩放 */}
        <button className="toolbar-btn" onClick={onZoomOut} title="缩小字体">
          <span style={{ fontSize: 14, fontWeight: 700, lineHeight: '16px' }}>A−</span>
        </button>
        <button className="toolbar-btn" onClick={onZoomIn} title="放大字体">
          <span style={{ fontSize: 16, fontWeight: 700, lineHeight: '16px' }}>A+</span>
        </button>
      </div>

      <div className="toolbar-status">
        {isDirty && <span className="toolbar-unsaved">● 未保存</span>}
      </div>
    </div>
  )
}
