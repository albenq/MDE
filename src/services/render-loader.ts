import type { RenderResult } from '../components/Preview/renderer'

const loadRenderer = () => import('../components/Preview/renderer')
export async function renderMarkdownLazy(markdown: string, filePath: string | null = null): Promise<RenderResult> {
  return (await loadRenderer()).renderMarkdown(markdown, filePath)
}
export async function wrapHTMLLazy(html: string, theme: 'light' | 'dark', fontSize = 16, katexCss?: string): Promise<string> {
  return (await loadRenderer()).wrapHTML(html, theme, fontSize, katexCss)
}
