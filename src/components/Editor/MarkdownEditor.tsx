import React, { useEffect, useCallback, useImperativeHandle, forwardRef, useRef } from 'react'
import { useEditor } from './useEditor'
import { useDocumentStore } from '../../store/document'
import { useEditorStore } from '../../store/editor'
import { fileService } from '../../services/file-service'

export interface MarkdownEditorHandle {
  getContent: () => string
  focus: () => void
  setContent: (content: string) => void
  setSearchQuery: (query: string, useRegex?: boolean, caseSensitive?: boolean) => void
  replaceCurrent: (query: string, replacement: string, useRegex?: boolean, caseSensitive?: boolean) => void
  replaceAll: (query: string, replacement: string, useRegex?: boolean, caseSensitive?: boolean) => void
  scrollToPosition: (scrollTop: number) => void
  getScrollInfo: () => { scrollTop: number; scrollHeight: number; clientHeight: number } | null
  getMatchCount: (query: string, useRegex?: boolean, caseSensitive?: boolean) => number
  searchNext: () => void
  searchPrev: () => void
  scrollToLine: (line: number) => void
}

interface MarkdownEditorProps {
  onCursorChange?: (line: number, col: number) => void
  onSearch?: (query: string) => void
  onScroll?: (scrollTop: number, scrollHeight: number, clientHeight: number) => void
}

export const MarkdownEditor = forwardRef<MarkdownEditorHandle, MarkdownEditorProps>(
  ({ onCursorChange, onSearch, onScroll }, ref) => {
    const { content, filePath, setContent, isDirty } = useDocumentStore()
    const { fontSize, theme, showLineNumbers, wordWrap, autosave } = useEditorStore()
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const handleChange = useCallback(
      (newContent: string) => {
        setContent(newContent)

        // 自动保存（防抖）
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current)
        }
        if (autosave && filePath) {
          debounceTimerRef.current = setTimeout(() => {
            fileService.save(newContent)
          }, 200)
        }
      },
      [setContent, autosave, filePath]
    )

    const {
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
    } = useEditor({
      initialContent: content,
      onChange: handleChange,
      onCursorChange,
      onScroll,
      fontSize,
      theme,
      lineNumbersEnabled: showLineNumbers,
      wordWrapEnabled: wordWrap
    })

    // 外部内容同步（如打开文件）
    useEffect(() => {
      if (view && content !== getContent()) {
        updateContent(content)
      }
    }, [content, view, updateContent, getContent])

    // 暴露方法给父组件
    useImperativeHandle(ref, () => ({
      getContent,
      focus,
      setContent: updateContent,
      setSearchQuery,
      replaceCurrent,
      replaceAll,
      scrollToPosition,
      getScrollInfo,
      getMatchCount,
      searchNext,
      searchPrev,
      scrollToLine
    }), [getContent, focus, updateContent, setSearchQuery, replaceCurrent, replaceAll, scrollToPosition, getScrollInfo, getMatchCount, searchNext, searchPrev, scrollToLine])

    return (
      <div className="editor-pane" onClick={() => focus()}>
        <div className="editor-container" ref={containerRef as unknown as React.RefObject<HTMLDivElement>} />
      </div>
    )
  }
)

MarkdownEditor.displayName = 'MarkdownEditor'
