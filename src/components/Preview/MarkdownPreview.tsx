import React, { useState, useEffect, useCallback, useRef, forwardRef, useImperativeHandle } from 'react'
import type { TocItem } from './renderer'
import { renderMarkdownLazy, wrapHTMLLazy } from '../../services/render-loader'
import { PreviewFrame, PreviewFrameHandle } from './PreviewFrame'
import { useEditorStore } from '../../store/editor'
import { useT } from '../../i18n'

export interface MarkdownPreviewHandle {
  scrollTo: (scrollTop: number) => void
  getScrollInfo: () => { scrollTop: number; scrollHeight: number; clientHeight: number } | null
}

interface MarkdownPreviewProps {
  content: string
  filePath?: string | null
  onTocChange?: (toc: TocItem[]) => void
  onStatsChange?: (wordCount: number, charCount: number) => void
  onScroll?: (scrollTop: number, scrollHeight: number, clientHeight: number) => void
}

export const MarkdownPreview = forwardRef<MarkdownPreviewHandle, MarkdownPreviewProps>(({
  content,
  filePath,
  onTocChange,
  onStatsChange,
  onScroll
}, ref) => {
  const [html, setHtml] = useState('')
  const [isRendering, setIsRendering] = useState(false)
  const [renderError, setRenderError] = useState<string | null>(null)
  const { theme, fontSize } = useEditorStore()
  const t = useT()
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const previewFrameRef = useRef<PreviewFrameHandle>(null)
  const contentVersionRef = useRef(0)  // 递增以检测内容变化

  // 暴露滚动控制方法
  useImperativeHandle(ref, () => ({
    scrollTo(scrollTop: number) {
      previewFrameRef.current?.scrollTo(scrollTop)
    },
    getScrollInfo() {
      return previewFrameRef.current?.getScrollInfo() || null
    }
  }), [])

  // 渲染 Markdown (防抖)
  const performRender = useCallback(async (markdown: string, filePathArg?: string | null) => {
    if (!markdown) {
      setHtml('')
      setRenderError(null)
      onTocChange?.([])
      onStatsChange?.(0, 0)
      return
    }

    setIsRendering(true)
    setRenderError(null)

    try {
      const result = await renderMarkdownLazy(markdown, filePathArg ?? null)
      const fullHtml = await wrapHTMLLazy(result.html, theme, fontSize)
      setHtml(fullHtml)
      onTocChange?.(result.toc)
      onStatsChange?.(result.wordCount, result.charCount)

      if (result.error) {
        setRenderError(result.error)
      }
    } catch (err) {
      console.error('[MarkdownPreview] Render error:', err)
      setRenderError(String(err))
    } finally {
      setIsRendering(false)
    }
  }, [theme, fontSize, onTocChange, onStatsChange])

  // 内容变化或主题变化时重新渲染
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      performRender(content, filePath)
    }, 300)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [content, filePath, performRender])

  return (
    <div className="preview-pane">
      {isRendering && (
        <div className="preview-loading">
          <div className="preview-spinner" />
          <span>{t('preview.rendering')}</span>
        </div>
      )}
      {renderError && (
        <div className="preview-error-bar">
          <span>{t('preview.renderWarning', { error: renderError })}</span>
        </div>
      )}
      <PreviewFrame ref={previewFrameRef} html={html} onScroll={onScroll} />
    </div>
  )
})

MarkdownPreview.displayName = 'MarkdownPreview'
