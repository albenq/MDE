import React, { useRef, useImperativeHandle, forwardRef } from 'react'
import { useT } from '../../i18n'

export interface PreviewFrameHandle {
  scrollTo: (scrollTop: number) => void
  getScrollInfo: () => { scrollTop: number; scrollHeight: number; clientHeight: number } | null
}

interface PreviewFrameProps {
  html: string
  onScroll?: (scrollTop: number, scrollHeight: number, clientHeight: number) => void
  onHeadingClick?: (id: string) => void
  tocRendered?: boolean
}

/**
 * 预览 iframe - 沙箱化 HTML 渲染
 *
 * 设计说明：
 * - 使用 srcdoc 属性设置 HTML 内容（比 document.write() 更可靠）
 * - iframe 始终存在于 DOM 中，避免条件渲染导致 ref 失效
 * - 空内容时显示占位层（overlay），内容到达后自动隐藏
 * - 通过 onLoad 事件注入滚动/标题点击监听
 */
export const PreviewFrame = forwardRef<PreviewFrameHandle, PreviewFrameProps>(({
  html,
  onScroll,
  onHeadingClick,
  tocRendered
}, ref) => {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const scrollListenerRef = useRef<((e: Event) => void) | null>(null)
  const t = useT()

  // 在 iframe 每次加载/刷新后注入事件监听
  // srcdoc 更新时浏览器会创建新 document，所以每次都需要重新绑定
  const handleIframeLoad = () => {
    const iframe = iframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    // 移除旧的滚动监听
    if (scrollListenerRef.current) {
      doc.removeEventListener('scroll', scrollListenerRef.current)
    }

    // 滚动监听
    if (onScroll) {
      const handleScroll = () => {
        const scrollTop = doc!.documentElement.scrollTop || doc!.body.scrollTop
        const scrollHeight = doc!.documentElement.scrollHeight || doc!.body.scrollHeight
        const clientHeight = doc!.documentElement.clientHeight || doc!.body.clientHeight
        onScroll(scrollTop, scrollHeight, clientHeight)
      }
      doc.addEventListener('scroll', handleScroll, { passive: true })
      scrollListenerRef.current = handleScroll
    }

    // 标题点击监听
    if (onHeadingClick) {
      doc.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]').forEach((el) => {
        el.addEventListener('click', () => {
          const id = el.getAttribute('id')
          if (id) onHeadingClick(id)
        })
      })
    }
  }

  // 暴露滚动控制方法
  useImperativeHandle(ref, () => ({
    scrollTo(scrollTop: number) {
      const iframe = iframeRef.current
      if (!iframe) return
      const doc = iframe.contentDocument || iframe.contentWindow?.document
      if (!doc) return
      doc.documentElement.scrollTop = scrollTop
      doc.body.scrollTop = scrollTop
    },
    getScrollInfo() {
      const iframe = iframeRef.current
      if (!iframe) return null
      const doc = iframe.contentDocument || iframe.contentWindow?.document
      if (!doc) return null
      return {
        scrollTop: doc.documentElement.scrollTop || doc.body.scrollTop,
        scrollHeight: doc.documentElement.scrollHeight || doc.body.scrollHeight,
        clientHeight: doc.documentElement.clientHeight || doc.body.clientHeight
      }
    }
  }), [])

  const hasContent = !!html

  return (
    <div className="preview-frame-wrapper">
      {!hasContent && (
        <div className="preview-empty">
          <div className="preview-empty-content">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.3 }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <p dangerouslySetInnerHTML={{ __html: t('preview.emptyHint') }} />
          </div>
        </div>
      )}
      <iframe
        ref={iframeRef}
        className="preview-frame"
        sandbox="allow-same-origin"
        title="Markdown Preview"
        srcDoc={hasContent ? html : undefined}
        onLoad={handleIframeLoad}
      />
    </div>
  )
})

PreviewFrame.displayName = 'PreviewFrame'
