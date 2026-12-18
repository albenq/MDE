import React, { useState, useCallback, useEffect, useRef } from 'react'
import { TitleBar } from './components/Layout/TitleBar'
import { ToolBar } from './components/Layout/ToolBar'
import { StatusBar } from './components/Layout/StatusBar'
import { MarkdownEditor, MarkdownEditorHandle } from './components/Editor/MarkdownEditor'
import { MarkdownPreview, MarkdownPreviewHandle } from './components/Preview/MarkdownPreview'
import { SplitPane } from './components/common/SplitPane'
import { SearchReplace } from './components/common/SearchReplace'
import { Dialog } from './components/common/Dialog'
import { CommandPalette } from './components/common/CommandPalette'
import { useDocumentStore } from './store/document'
import { useEditorStore } from './store/editor'
import { useT, useI18nStore, Language } from './i18n'
import { fileService } from './services/file-service'
import { exportCurrentHTML, exportCurrentPDF, exportCurrentDocx } from './services/export-helper'
import { applyLightTheme } from './themes/light'
import { applyDarkTheme } from './themes/dark'
import type { TocItem } from './components/Preview/renderer'
import { getSuggestedDocumentName } from '../shared/document-name'

interface AppProps {
  onMounted?: () => void
}

const App: React.FC<AppProps> = ({ onMounted }) => {
  const documentStore = useDocumentStore()
  const editorStore = useEditorStore()
  const editorRef = useRef<MarkdownEditorHandle>(null)
  const previewRef = useRef<MarkdownPreviewHandle>(null)
  const isSyncingScroll = useRef(false)

  const t = useT()
  const [showCloseDialog, setShowCloseDialog] = useState(false)
  const [isSavingBeforeClose, setIsSavingBeforeClose] = useState(false)
  const closeFileName = getSuggestedDocumentName(documentStore.content)


  // 通知主进程 React 已挂载完成
  useEffect(() => {
    onMounted?.()
  }, [onMounted])

  // 启动时加载配置并应用
  useEffect(() => {
    if (!window.electronAPI) return
    window.electronAPI.loadConfig().then((config) => {
      if (config) {
        // 使用 store 的 importState 批量应用
        useEditorStore.getState().importState(config as any)
        // 主题需要额外同步到主进程
        if (config.theme && config.theme !== editorStore.theme) {
          window.electronAPI?.setTheme(config.theme as string)
        }
        // 应用已保存的语言（同步主进程原生菜单）
        if (config.language === 'zh' || config.language === 'en' || config.language === 'ja') {
          useI18nStore.getState().setLanguage(config.language as Language)
          window.electronAPI?.setLanguage(config.language as string)
        }
      }
    })
  }, [])

  // 语言变化时自动持久化并同步主进程
  useEffect(() => {
    const unsubscribe = useI18nStore.subscribe((state, prev) => {
      if (state.language === prev.language) return
      if (!window.electronAPI) return
      const config = { ...useEditorStore.getState().exportState(), language: state.language }
      window.electronAPI.saveConfig(config as Record<string, unknown>)
      window.electronAPI.setLanguage(state.language)
    })
    return () => unsubscribe()
  }, [])

  // 配置变化时自动持久化 (防抖)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    const unsubscribe = useEditorStore.subscribe((state, prev) => {
      const keys: (keyof typeof state)[] = ['fontSize', 'theme', 'autosave', 'viewMode', 'showLineNumbers', 'wordWrap', 'showSidebar']
      const changed = keys.some((k) => state[k] !== prev[k])
      if (!changed || !window.electronAPI) return

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        const config = { ...useEditorStore.getState().exportState(), language: useI18nStore.getState().language }
        window.electronAPI?.saveConfig(config as Record<string, unknown>)
      }, 500)
    })
    return () => {
      unsubscribe()
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  // 状态
  const [cursorLine, setCursorLine] = useState(1)
  const [cursorColumn, setCursorColumn] = useState(1)
  const [wordCount, setWordCount] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [grammarStatus] = useState('Markdown')
  const [showSearch, setShowSearch] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [toc, setToc] = useState<TocItem[]>([])
  const [searchMatchCount, setSearchMatchCount] = useState(0)

  // 命令列表
  const commands = [
    {
      id: 'new-file',
      label: t('app.newFile'),
      shortcut: 'Ctrl+N',
      action: () => fileService.newDocument()
    },
    {
      id: 'open-file',
      label: t('app.openFile'),
      shortcut: 'Ctrl+O',
      action: () => fileService.open()
    },
    {
      id: 'save-file',
      label: t('app.saveFile'),
      shortcut: 'Ctrl+S',
      action: () => fileService.save()
    },
    {
      id: 'save-as',
      label: t('app.saveAs'),
      shortcut: 'Ctrl+Shift+S',
      action: () => fileService.saveAs()
    },
    {
      id: 'toggle-preview',
      label: t('app.togglePreview'),
      shortcut: 'Ctrl+Shift+P',
      action: () => editorStore.toggleViewMode()
    },
    {
      id: 'toggle-sidebar',
      label: t('app.toggleSidebar'),
      shortcut: 'Ctrl+Shift+B',
      action: () => editorStore.toggleSidebar()
    },
    {
      id: 'search',
      label: t('app.searchReplace'),
      shortcut: 'Ctrl+F',
      action: () => setShowSearch(true)
    },
    {
      id: 'export-html',
      label: t('app.exportHtml'),
      shortcut: '',
      action: () => handleExportHTML()
    },
    {
      id: 'export-pdf',
      label: t('app.exportPdf'),
      shortcut: '',
      action: () => handleExportPDF()
    },
    {
      id: 'export-docx',
      label: t('app.exportWord'),
      shortcut: '',
      action: () => handleExportDocx()
    },
    {
      id: 'toggle-theme',
      label: t('app.toggleTheme'),
      shortcut: '',
      action: () => {
        const newTheme = editorStore.theme === 'light' ? 'dark' : 'light'
        editorStore.setTheme(newTheme)
        window.electronAPI?.setTheme(newTheme)
      }
    }
  ]

  // 应用主题
  useEffect(() => {
    if (editorStore.theme === 'dark') {
      applyDarkTheme()
    } else {
      applyLightTheme()
    }
  }, [editorStore.theme])

  // 注册菜单事件
  useEffect(() => {
    if (!window.electronAPI) return

    const menuActions: Record<string, () => void> = {
      'menu:new-file': () => fileService.newDocument(),
      'menu:open-file': () => fileService.open(),
      'menu:save': () => fileService.save(),
      'menu:save-as': () => fileService.saveAs(),
      'menu:export-html': () => handleExportHTML(),
      'menu:export-pdf': () => handleExportPDF(),
      'menu:export-docx': () => handleExportDocx(),
      'menu:toggle-bold': () => { /* already handled by keymap */ },
      'menu:toggle-italic': () => { /* already handled by keymap */ },
      'menu:insert-link': () => { /* already handled by keymap */ },
      'menu:insert-image': () => { /* already handled by keymap */ },
      'menu:toggle-preview': () => editorStore.toggleViewMode(),
      'menu:toggle-sidebar': () => editorStore.toggleSidebar(),
      'menu:set-language': (lang?: unknown) => {
        if (typeof lang === 'string' && (lang === 'zh' || lang === 'en' || lang === 'ja')) {
          useI18nStore.getState().setLanguage(lang as Language)
        }
      }
    }

    for (const channel of Object.keys(menuActions)) {
      window.electronAPI!.onMenuEvent(channel, menuActions[channel])
    }

    // 注册全局快捷键
    const handleGlobalKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setShowCommandPalette(true)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault()
        setShowSearch(true)
      }
    }

    window.addEventListener('keydown', handleGlobalKeydown)

    // 监听 Windows 文件关联双击打开事件
    const handleOpenFilePath = (filePath: string) => {
      fileService.openByPath(filePath)
    }
    window.electronAPI.onOpenFilePath(handleOpenFilePath)

    // 拉取主进程记录的待打开文件（兜底启动时序）
    fileService.openPendingFilePath()

    return () => {
      for (const channel of Object.keys(menuActions)) {
        window.electronAPI?.removeMenuListener(channel)
      }
      window.removeEventListener('keydown', handleGlobalKeydown)
      window.electronAPI?.removeMenuListener('file:open-path')
    }
  }, [])

  // 光标变化
  const handleCursorChange = useCallback((line: number, col: number) => {
    setCursorLine(line)
    setCursorColumn(col)
  }, [])

  // 编辑器滚动 → 同步预览
  const handleEditorScroll = useCallback((scrollTop: number, scrollHeight: number, clientHeight: number) => {
    if (isSyncingScroll.current) return
    isSyncingScroll.current = true

    requestAnimationFrame(() => {
      try {
        const editorRatio = scrollHeight > clientHeight ? scrollTop / (scrollHeight - clientHeight) : 0
        const previewInfo = previewRef.current?.getScrollInfo()
        if (previewInfo) {
          const previewTarget = editorRatio * (previewInfo.scrollHeight - previewInfo.clientHeight)
          previewRef.current?.scrollTo(Math.round(previewTarget))
        }
      } finally {
        isSyncingScroll.current = false
      }
    })
  }, [])

  // 预览滚动 → 同步编辑器
  const handlePreviewScroll = useCallback((scrollTop: number, scrollHeight: number, clientHeight: number) => {
    if (isSyncingScroll.current) return
    isSyncingScroll.current = true

    requestAnimationFrame(() => {
      try {
        const previewRatio = scrollHeight > clientHeight ? scrollTop / (scrollHeight - clientHeight) : 0
        const editorInfo = editorRef.current?.getScrollInfo()
        if (editorInfo) {
          const editorTarget = previewRatio * (editorInfo.scrollHeight - editorInfo.clientHeight)
          editorRef.current?.scrollToPosition(Math.round(editorTarget))
        }
      } finally {
        isSyncingScroll.current = false
      }
    })
  }, [])

  // 统计信息变化
  const handleStatsChange = useCallback((wc: number, cc: number) => {
    setWordCount(wc)
    setCharCount(cc)
  }, [])

  // 目录变化
  const handleTocChange = useCallback((tocItems: TocItem[]) => {
    setToc(tocItems)
  }, [])

  // 搜索（支持正则）
  const handleSearch = useCallback((opts: { query: string; regex: boolean; caseSensitive: boolean }) => {
    editorRef.current?.setSearchQuery(opts.query, opts.regex, opts.caseSensitive)
    // 计算匹配数
    const count = editorRef.current?.getMatchCount(opts.query, opts.regex, opts.caseSensitive) ?? 0
    setSearchMatchCount(count === -1 ? 0 : count)
  }, [])

  const handleReplace = useCallback((opts: { query: string; replace: string; regex: boolean; caseSensitive: boolean }) => {
    editorRef.current?.replaceCurrent(opts.query, opts.replace, opts.regex, opts.caseSensitive)
  }, [])

  const handleReplaceAll = useCallback((opts: { query: string; replace: string; regex: boolean; caseSensitive: boolean }) => {
    editorRef.current?.replaceAll(opts.query, opts.replace, opts.regex, opts.caseSensitive)
  }, [])

  // 搜索导航
  const handleSearchNext = useCallback(() => {
    editorRef.current?.searchNext()
  }, [])

  const handleSearchPrev = useCallback(() => {
    editorRef.current?.searchPrev()
  }, [])

  // 另存为
  const handleSaveAs = useCallback(() => {
    fileService.saveAs()
  }, [])

  // 字体缩放
  const handleZoomIn = useCallback(() => {
    const current = useEditorStore.getState().fontSize
    const newSize = Math.min(40, current + 1)
    if (newSize !== current) useEditorStore.getState().setFontSize(newSize)
  }, [])

  const handleZoomOut = useCallback(() => {
    const current = useEditorStore.getState().fontSize
    const newSize = Math.max(10, current - 1)
    if (newSize !== current) useEditorStore.getState().setFontSize(newSize)
  }, [])

  // 关闭窗口前检查未保存
  const handleClose = useCallback(() => {
    if (useDocumentStore.getState().isDirty) {
      setShowCloseDialog(true)
      return
    }
    window.electronAPI?.closeWindow()
  }, [])

  const handleDiscardAndClose = useCallback(() => {
    useDocumentStore.getState().setIsDirty(false)
    window.electronAPI?.closeWindow()
  }, [])

  const handleSaveAndClose = useCallback(async () => {
    if (isSavingBeforeClose) return
    setIsSavingBeforeClose(true)
    try {
      const result = await fileService.saveAs()
      if (result.success) {
        window.electronAPI?.closeWindow()
      }
    } finally {
      setIsSavingBeforeClose(false)
    }
  }, [isSavingBeforeClose])

  // 注册 beforeunload（处理 Alt+F4 等）
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      // 必须实时从 store 读取, 否则闭包中可能有脏数据
      if (useDocumentStore.getState().isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  // 导出 HTML
  const handleExportHTML = useCallback(() => exportCurrentHTML(), [])

  // 导出 PDF（默认保存路径 = md 文件同目录同名 .pdf）
  const handleExportPDF = useCallback(() => exportCurrentPDF(), [])

  // 导出 Word（默认保存路径 = md 文件同目录同名 .docx）
  const handleExportDocx = useCallback(() => exportCurrentDocx(), [])

  const viewMode = editorStore.viewMode

  return (
    <div className="app">
      {/* 标题栏 */}
      <TitleBar onToggleSidebar={() => editorStore.toggleSidebar()} onSearch={() => setShowSearch(true)} onClose={handleClose} />

      {/* 工具栏 */}
      <ToolBar
        onNewFile={() => fileService.newDocument()}
        onOpenFile={() => fileService.open()}
        onSaveFile={() => fileService.save()}
        onSaveAs={handleSaveAs}
        onSearch={() => setShowSearch(true)}
        onExportHTML={handleExportHTML}
        onExportPDF={handleExportPDF}
        onExportDocx={handleExportDocx}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
      />

      {/* 主体内容区 */}
      <div className="app-body">
        {/* 侧边栏 (目录) */}
        {editorStore.showSidebar && editorStore.showToc && toc.length > 0 && (
          <div className="sidebar">
            <div className="sidebar-header">{t('app.tocHeader')}</div>
            <div className="sidebar-toc">
              {toc.map((item, index) => (
                <div
                  key={index}
                  className="toc-item"
                  style={{ paddingLeft: `${(item.level - 1) * 16}px` }}
                  title={item.text}
                  onClick={() => editorRef.current?.scrollToLine(item.line)}
                >
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 编辑器 + 预览 分屏 */}
        <div className="app-main">
          <SplitPane
            left={
              viewMode === 'preview' ? null : (
                <MarkdownEditor
                  ref={editorRef}
                  onCursorChange={handleCursorChange}
                  onScroll={handleEditorScroll}
                />
              )
            }
            right={
              viewMode === 'edit' ? null : (
                <MarkdownPreview
                  ref={previewRef}
                  content={documentStore.content}
                  filePath={documentStore.filePath}
                  onTocChange={handleTocChange}
                  onStatsChange={handleStatsChange}
                  onScroll={handlePreviewScroll}
                />
              )
            }
            defaultRatio={0.5}
            leftHidden={viewMode === 'preview'}
            rightHidden={viewMode === 'edit'}
          />
        </div>
      </div>

      {/* 搜索/替换面板 */}
      {showSearch && (
        <div className="search-overlay">
          <SearchReplace
            onSearch={handleSearch}
            onReplace={handleReplace}
            onReplaceAll={handleReplaceAll}
            onSearchNext={handleSearchNext}
            onSearchPrev={handleSearchPrev}
            onClose={() => {
              setShowSearch(false)
              setSearchMatchCount(0)
              editorRef.current?.setSearchQuery('')
            }}
            matchCount={searchMatchCount}
          />
        </div>
      )}

      {/* 命令面板 */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        commands={commands}
      />

      <Dialog
        open={showCloseDialog}
        onClose={() => { if (!isSavingBeforeClose) setShowCloseDialog(false) }}
        title={t('app.confirmClose', { fileName: closeFileName })}
      >
        <div className="close-dialog-actions">
          <button className="close-dialog-button close-dialog-save" disabled={isSavingBeforeClose} onClick={handleSaveAndClose}>
            {t('app.closeSave')}
          </button>
          <button className="close-dialog-button" disabled={isSavingBeforeClose} onClick={handleDiscardAndClose}>
            {t('app.closeDiscard')}
          </button>
          <button className="close-dialog-button" disabled={isSavingBeforeClose} autoFocus onClick={() => setShowCloseDialog(false)}>
            {t('app.closeCancel')}
          </button>
        </div>
      </Dialog>

      {/* 状态栏 */}
      <StatusBar
        cursorLine={cursorLine}
        cursorColumn={cursorColumn}
        wordCount={wordCount}
        charCount={charCount}
        grammarStatus={grammarStatus}
      />
    </div>
  )
}

export default App
