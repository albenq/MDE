/**
 * 滚动同步 - 实现编辑器与预览之间的滚动联动
 */
import { EditorView } from '@codemirror/view'

export interface BlockMap {
  line: number
  element: Element | null
  top: number
  bottom: number
}

/**
 * 从 Markdown 内容构建块映射
 * 将每行与预览中的元素对应
 */
export function buildBlockMap(
  editorContent: string,
  previewDoc: Document | null
): BlockMap[] {
  if (!previewDoc) return []

  const lines = editorContent.split('\n')
  const blockMap: BlockMap[] = []
  const previewElements = previewDoc.body?.children || []

  let previewIndex = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    // 空行跳过
    if (!trimmed) {
      blockMap.push({ line: i, element: null, top: 0, bottom: 0 })
      continue
    }

    // 查找对应的预览元素
    let matchedElement: Element | null = null

    // 标题匹配
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/)
      if (headingMatch) {
        const level = headingMatch[1].length
        const text = headingMatch[2].replace(/[*_~`]/g, '')
        for (let i = 0; i < previewElements.length; i++) {
          const el = previewElements[i]
        if (el.tagName.toLowerCase() === `h${level}` && el.textContent?.trim() === text) {
          matchedElement = el as Element
          break
        }
      }
    }

    // 代码块匹配
    if (trimmed.startsWith('```')) {
      const codeBlocks: Element[] = []
      for (let i = 0; i < previewElements.length; i++) {
        if (previewElements[i].tagName.toLowerCase() === 'pre') {
          codeBlocks.push(previewElements[i])
        }
      }
      if (codeBlocks[previewIndex]) {
        matchedElement = codeBlocks[previewIndex]
        previewIndex++
      }
    }

    if (matchedElement) {
      const rect = matchedElement.getBoundingClientRect()
      blockMap.push({
        line: i,
        element: matchedElement,
        top: rect.top,
        bottom: rect.bottom
      })
    } else {
      blockMap.push({ line: i, element: null, top: 0, bottom: 0 })
    }
  }

  return blockMap
}

/**
 * 编辑器滚动到某行
 */
export function scrollEditorToLine(view: EditorView, lineNumber: number): void {
  const line = view.state.doc.line(lineNumber + 1)
  if (line) {
    view.dispatch({
      effects: EditorView.scrollIntoView(line.from, { y: 'start' })
    })
  }
}

/**
 * 预览滚动到指定元素
 */
export function scrollPreviewToElement(
  iframe: HTMLIFrameElement | null,
  elementId: string
): void {
  if (!iframe) return
  const doc = iframe.contentDocument || iframe.contentWindow?.document
  if (!doc) return

  const el = doc.getElementById(elementId)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
