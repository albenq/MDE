import { useCallback, useRef, useState, useEffect } from 'react'
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine, drawSelection, rectangularSelection, crosshairCursor, Decoration } from '@codemirror/view'
import { EditorState, Compartment, StateField, RangeSet } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { searchKeymap, highlightSelectionMatches, SearchQuery, setSearchQuery as cmSetSearchQuery, replaceNext, replaceAll as cmReplaceAll, findNext, findPrevious } from '@codemirror/search'
import { foldGutter, indentOnInput, bracketMatching, foldKeymap } from '@codemirror/language'

import { createMarkdownExtension } from './extensions/markdown'
import { createKeymapExtension } from './extensions/keymap'
import { createImageInsertExtension } from './extensions/image-insert'

interface UseEditorOptions {
  initialContent?: string
  onChange?: (content: string) => void
  onCursorChange?: (line: number, col: number) => void
  onScroll?: (scrollTop: number, scrollHeight: number, clientHeight: number) => void
  fontSize?: number
  readOnly?: boolean
  lineNumbersEnabled?: boolean
  wordWrapEnabled?: boolean
  theme?: 'light' | 'dark'
}

interface UseEditorReturn {
  containerRef: React.RefObject<HTMLDivElement | null>
  view: EditorView | null
  updateContent: (content: string) => void
  focus: () => void
  getContent: () => string
  setSearchQuery: (query: string) => void
  replaceCurrent: (query: string, replacement: string) => void
  replaceAll: (query: string, replacement: string) => void
  scrollToPosition: (scrollTop: number) => void
  getScrollInfo: () => { scrollTop: number; scrollHeight: number; clientHeight: number } | null
  getMatchCount: (query: string, useRegex?: boolean, caseSensitive?: boolean) => number
  searchNext: () => void
  searchPrev: () => void
  scrollToLine: (line: number) => void
}

/**
 * 反色选中的文字颜色装饰。
 *
 * 在选中范围上打上 `cm-selectionText` 标记，配合 CSS
 * `.cm-selectionText, .cm-selectionText * { color: var(--editor-selection-text) !important }`
 * 强制将选中文字的前景色反转为背景色（reverse video）。
 *
 * 不使用原生 `::selection` 是因为 Chromium 对 contenteditable 内
 * `::selection` 的 color 支持不可靠，而 Decoration 与
 * highlightSelectionMatches 走同一渲染通道，行为确定。
 */
const selectionTextColorField = StateField.define<RangeSet<Decoration>>({
  create(state) {
    return computeSelectionTextDecoration(state)
  },
  update(deco, tr) {
    if (tr.selection || tr.docChanged) {
      return computeSelectionTextDecoration(tr.state)
    }
    return deco.map(tr.changes)
  },
  provide: (f) => EditorView.decorations.from(f)
})

function computeSelectionTextDecoration(state: EditorState): RangeSet<Decoration> {
  const ranges = state.selection.ranges.filter((r) => !r.empty)
  if (ranges.length === 0) return Decoration.none
  return Decoration.set(
    ranges.map((r) => Decoration.mark({ class: 'cm-selectionText' }).range(r.from, r.to))
  )
}

export function useEditor(options: UseEditorOptions): UseEditorReturn {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<EditorView | null>(null)
  const onChangeRef = useRef(options.onChange)
  const onCursorChangeRef = useRef(options.onCursorChange)
  const onScrollRef = useRef(options.onScroll)
  const contentRef = useRef(options.initialContent || '')
  const themeCompartment = useRef(new Compartment())
  const lineNumberCompartment = useRef(new Compartment())
  const wordWrapCompartment = useRef(new Compartment())
  // 外部内容同步（如打开文件）dispatch 时抑制 onChange 反馈，避免文档被误标记为已修改
  const suppressChangeRef = useRef(false)
  const [view, setView] = useState<EditorView | null>(null)

  // 保持回调引用更新
  onChangeRef.current = options.onChange
  onCursorChangeRef.current = options.onCursorChange
  onScrollRef.current = options.onScroll

  useEffect(() => {
    if (!containerRef.current) return

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const content = update.state.doc.toString()
        contentRef.current = content
        if (suppressChangeRef.current) {
          suppressChangeRef.current = false
        } else {
          onChangeRef.current?.(content)
        }
      }

      if (update.selectionSet || update.docChanged) {
        const pos = update.state.selection.main.head
        const line = update.state.doc.lineAt(pos)
        onCursorChangeRef.current?.(line.number, pos - line.from + 1)
      }
    })

    // 基础扩展
    const basicExtensions = [
      lineNumbers({ formatNumber: (n) => String(n) }),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      drawSelection(),
      rectangularSelection(),
      crosshairCursor(),
      closeBrackets(),
      indentOnInput(),
      bracketMatching(),
      foldGutter(),
      history(),
      highlightSelectionMatches(),
      selectionTextColorField,
      updateListener,
      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        ...searchKeymap,
        ...closeBracketsKeymap,
        ...foldKeymap
      ])
    ]

    // 主题 - 使用 CSS 变量而非 oneDark，避免覆盖自定义语法高亮
    const editorTheme = EditorView.theme({
      '&': {
        backgroundColor: 'var(--editor-bg)',
        color: 'var(--editor-text)'
      },
      '.cm-content': {
        caretColor: 'var(--editor-cursor)'
      },
      '.cm-cursor': {
        borderLeftColor: 'var(--editor-cursor)'
      },
      '.cm-selectionBackground': {
        backgroundColor: 'var(--editor-selection-bg) !important'
      },
      '.cm-gutters': {
        backgroundColor: 'var(--editor-gutter)',
        color: 'var(--editor-gutter-text)',
        borderRight: '1px solid var(--border-secondary)'
      },
      '.cm-activeLine': {
        backgroundColor: 'var(--editor-line-active)'
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'var(--editor-line-active)'
      },
      '.cm-foldPlaceholder': {
        backgroundColor: 'var(--bg-tertiary)',
        color: 'var(--text-tertiary)'
      },
      '.cm-matchingBracket': {
        backgroundColor: 'var(--accent-bg)',
        outline: '1px solid var(--accent-primary)'
      }
    })
    const themeExtension = themeCompartment.current.of([editorTheme])

    // 行号
    const lineNumberExtension = lineNumberCompartment.current.of(
      EditorView.editorAttributes.of({ class: options.lineNumbersEnabled !== false ? 'cm-lined' : '' })
    )

    // 自动换行 - 使用 CM6 原生 lineWrapping
    const wordWrapExtension = wordWrapCompartment.current.of(
      options.wordWrapEnabled !== false ? EditorView.lineWrapping : []
    )

    const state = EditorState.create({
      doc: options.initialContent || '',
      extensions: [
        ...basicExtensions,
        createMarkdownExtension(),
        createKeymapExtension(),
        createImageInsertExtension(),
        themeExtension,
        lineNumberExtension,
        wordWrapExtension
      ]
    })

    const editorView = new EditorView({
      state,
      parent: containerRef.current
    })

    viewRef.current = editorView
    setView(editorView)

    // 设置初始字体大小 (直接操作 DOM, 避免 CSS 优先级问题)
    const setScrollerFontSize = (size: number) => {
      const el = editorView.dom.querySelector('.cm-scroller') as HTMLElement | null
      if (el) el.style.fontSize = `${size}px`
    }
    setScrollerFontSize(options.fontSize || 16)

    // 监听编辑器滚动事件
    const scroller = editorView.dom.querySelector('.cm-scroller') as HTMLElement | null
    if (scroller) {
      const handleScroll = () => {
        if (onScrollRef.current) {
          onScrollRef.current(
            scroller.scrollTop,
            scroller.scrollHeight,
            scroller.clientHeight
          )
        }
      }
      scroller.addEventListener('scroll', handleScroll, { passive: true })

      // 保存引用以便清理
      ;(editorView as EditorView & { _scrollCleanup?: () => void })._scrollCleanup = () => {
        scroller.removeEventListener('scroll', handleScroll)
      }
    }

    return () => {
      // 清理滚动监听
      const cleanup = (editorView as EditorView & { _scrollCleanup?: () => void })._scrollCleanup
      cleanup?.()
      editorView.destroy()
      viewRef.current = null
      setView(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 更新字体大小 — 直接操作 DOM (inline style 优先级最高, 不被 CSS 覆盖)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const scroller = view.dom.querySelector('.cm-scroller') as HTMLElement | null
    if (scroller) {
      scroller.style.fontSize = `${options.fontSize || 16}px`
    }
  }, [options.fontSize])

  // 更新主题 - 使用 CSS 变量驱动的 EditorView.theme 替代 oneDark
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: themeCompartment.current.reconfigure(
          EditorView.theme({
            '&': {
              backgroundColor: 'var(--editor-bg)',
              color: 'var(--editor-text)'
            },
            '.cm-content': { caretColor: 'var(--editor-cursor)' },
            '.cm-cursor': { borderLeftColor: 'var(--editor-cursor)' },
            '.cm-selectionBackground': {
              backgroundColor: 'var(--editor-selection-bg) !important'
            },
            '.cm-gutters': {
              backgroundColor: 'var(--editor-gutter)',
              color: 'var(--editor-gutter-text)',
              borderRight: '1px solid var(--border-secondary)'
            },
            '.cm-activeLine': { backgroundColor: 'var(--editor-line-active)' },
            '.cm-activeLineGutter': { backgroundColor: 'var(--editor-line-active)' },
            '.cm-matchingBracket': {
              backgroundColor: 'var(--accent-bg)',
              outline: '1px solid var(--accent-primary)'
            }
          })
        )
      })
    }
  }, [options.theme])

  // 更新自动换行
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: wordWrapCompartment.current.reconfigure(
          options.wordWrapEnabled !== false ? EditorView.lineWrapping : []
        )
      })
    }
  }, [options.wordWrapEnabled])

  const updateContent = useCallback((content: string) => {
    if (viewRef.current && content !== contentRef.current) {
      contentRef.current = content
      suppressChangeRef.current = true
      viewRef.current.dispatch({
        changes: { from: 0, to: viewRef.current.state.doc.length, insert: content },
        // 显式重置选中为折叠光标（文档开头），避免旧选区被映射成整篇选中
        selection: { anchor: 0 }
      })
    }
  }, [])

  const focus = useCallback(() => {
    viewRef.current?.focus()
  }, [])

  const getContent = useCallback(() => {
    return viewRef.current?.state.doc.toString() || contentRef.current
  }, [])

  const setSearchQuery = useCallback((query: string, useRegex?: boolean, caseSensitive?: boolean) => {
    if (!viewRef.current) return
    const view = viewRef.current
    if (!query) {
      // 清空搜索
      view.dispatch({
        effects: cmSetSearchQuery.of(new SearchQuery({ search: '' }))
      })
      return
    }
    view.dispatch({
      effects: cmSetSearchQuery.of(new SearchQuery({
        search: query,
        caseSensitive: !!caseSensitive,
        regexp: !!useRegex
      }))
    })
  }, [])

  const replaceCurrent = useCallback((query: string, replacement: string, useRegex?: boolean, caseSensitive?: boolean) => {
    if (!viewRef.current || !query) return
    const view = viewRef.current

    // 先设搜索词（CM6 replaceNext 依赖当前 SearchQuery 状态）
    try {
      view.dispatch({
        effects: cmSetSearchQuery.of(new SearchQuery({
          search: query,
          caseSensitive: !!caseSensitive,
          regexp: !!useRegex
        }))
      })
      // 使用 CM6 内置 replaceNext 命令，支持 $1/$2 等反向引用
      replaceNext(view)
    } catch (err) {
      console.error('[Editor] replaceCurrent error:', err)
    }
  }, [])

  const replaceAll = useCallback((query: string, replacement: string, useRegex?: boolean, caseSensitive?: boolean) => {
    if (!viewRef.current || !query) return
    const view = viewRef.current

    try {
      view.dispatch({
        effects: cmSetSearchQuery.of(new SearchQuery({
          search: query,
          caseSensitive: !!caseSensitive,
          regexp: !!useRegex,
          replace: replacement
        }))
      })
      // 使用 CM6 内置 replaceAll 命令，支持 $1/$2 等反向引用
      cmReplaceAll(view)
    } catch (err) {
      console.error('[Editor] replaceAll error:', err)
    }
  }, [])

  const getMatchCount = useCallback((query: string, useRegex?: boolean, caseSensitive?: boolean): number => {
    if (!viewRef.current || !query) return 0
    const doc = viewRef.current.state.doc.toString()

    try {
      if (useRegex) {
        const flags = caseSensitive ? 'g' : 'gi'
        const regex = new RegExp(query, flags)
        let count = 0
        while (regex.exec(doc) !== null) {
          count++
          // 防止空匹配死循环
          if (regex.lastIndex === 0) break
        }
        return count
      } else {
        const searchStr = caseSensitive ? query : query.toLowerCase()
        const docLower = caseSensitive ? doc : doc.toLowerCase()
        let idx = 0
        let count = 0
        while ((idx = docLower.indexOf(searchStr, idx)) !== -1) {
          count++
          idx += query.length
        }
        return count
      }
    } catch {
      // 无效正则表达式
      return -1
    }
  }, [])

  const scrollToPosition = useCallback((scrollTop: number) => {
    if (!viewRef.current) return
    const scroller = viewRef.current.dom.querySelector('.cm-scroller')
    if (scroller) {
      scroller.scrollTop = scrollTop
    }
  }, [])

  const getScrollInfo = useCallback(() => {
    if (!viewRef.current) return null
    const scroller = viewRef.current.dom.querySelector('.cm-scroller')
    if (!scroller) return null
    return {
      scrollTop: scroller.scrollTop,
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight
    }
  }, [])

  const searchNext = useCallback(() => {
    if (!viewRef.current) return
    findNext(viewRef.current)
  }, [])

  const searchPrev = useCallback(() => {
    if (!viewRef.current) return
    findPrevious(viewRef.current)
  }, [])

  const scrollToLine = useCallback((line: number) => {
    if (!viewRef.current) return
    const view = viewRef.current
    // line 是 1-based，CM6 doc.line() 也是 1-based
    if (line < 1 || line > view.state.doc.lines) return
    const pos = view.state.doc.line(line).from
    view.dispatch({
      selection: { anchor: pos },
      scrollIntoView: true
    })
    view.focus()
  }, [])

  return {
    containerRef,
    view,
    updateContent,
    focus,
    getContent,
    setSearchQuery,
    replaceCurrent,
    replaceAll,
    scrollToPosition,
    getScrollInfo,
    getMatchCount,
    searchNext,
    searchPrev,
    scrollToLine
  }
}
