import { useDocumentStore } from '../store/document'
import { useEditorStore } from '../store/editor'
import { KATEX_CSS_URL } from '../constants/katex'
import { renderMarkdownLazy, wrapHTMLLazy } from './render-loader'
import { exportService } from './export-service'

/**
 * 导出当前文档为 HTML（使用完整 HTML 包装，含 KaTeX CDN）
 */
export async function exportCurrentHTML(): Promise<void> {
  const { content, filePath } = useDocumentStore.getState()
  const { theme, fontSize } = useEditorStore.getState()

  const result = await renderMarkdownLazy(content, filePath)
  const fullHtml = await wrapHTMLLazy(result.html, theme, fontSize, KATEX_CSS_URL)

  await exportService.exportHTML(fullHtml)
}

/**
 * 导出当前文档为 PDF（使用完整 HTML 包装，含 KaTeX CDN）
 */
export async function exportCurrentPDF(): Promise<void> {
  const { content, filePath } = useDocumentStore.getState()
  const { theme, fontSize } = useEditorStore.getState()

  const result = await renderMarkdownLazy(content, filePath)
  const fullHtml = await wrapHTMLLazy(result.html, theme, fontSize, KATEX_CSS_URL)

  await exportService.exportPDF(fullHtml, filePath)
}

/**
 * 导出当前文档为 Word 文档（仅传 body HTML，不含主题背景样式）
 */
export async function exportCurrentDocx(): Promise<void> {
  const { content, filePath } = useDocumentStore.getState()

  const result = await renderMarkdownLazy(content, filePath)
  await exportService.exportDocx(result.html, filePath)
}
