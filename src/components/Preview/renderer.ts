import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'

// KaTeX CSS URL - 懒加载的数学公式渲染使用
export const KATEX_CSS_URL = 'https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css'

/**
 * 创建 Unified 处理器
 * 使用 remark 解析 Markdown，rehype 生成 HTML
 * remark-math / rehype-katex / rehype-raw 通过动态导入懒加载
 */
let processor: any = null
let processorLevel = 0 // 0=full, 1=no-katex, 2=basic-only

async function createProcessor(level: number = 0) {
  const pipeline = unified()
    .use(remarkParse)       // Markdown → mdast
    .use(remarkGfm)         // GFM 扩展（表格、任务列表、删除线等）

  if (level <= 0) {
    try {
      const remarkMath = (await import('remark-math')).default
      pipeline.use(remarkMath)  // LaTeX 数学公式
    } catch {
      console.warn('[Renderer] remark-math 动态导入失败，降级')
    }
  }

  pipeline
    .use(remarkRehype, {    // mdast → hast
      allowDangerousHtml: true
    })

  if (level <= 0) {
    try {
      const rehypeRaw = (await import('rehype-raw')).default
      pipeline.use(rehypeRaw)  // 保留原始 HTML
    } catch {
      console.warn('[Renderer] rehype-raw 动态导入失败，降级')
    }
  }

  pipeline
    .use(rehypeSlug)        // 为标题添加 id

  if (level <= 0) {
    try {
      const rehypeKatex = (await import('rehype-katex')).default
      pipeline.use(rehypeKatex)  // KaTeX 数学公式渲染
    } catch {
      console.warn('[Renderer] rehype-katex 动态导入失败，降级')
    }
  }

  pipeline.use(rehypeStringify)  // hast → HTML 字符串

  return pipeline
}

/**
 * 获取处理器实例（自动降级）
 */
async function getProcessor() {
  if (processor) return processor

  for (let level = 0; level <= 2; level++) {
    try {
      processor = await createProcessor(level)
      processorLevel = level
      console.log(`[Renderer] 使用 unified 处理器 (level=${level})`)
      return processor
    } catch (err) {
      console.warn(`[Renderer] 处理器 level=${level} 创建失败:`, err)
    }
  }

  // 所有级别都失败，返回 null（renderMarkdown 会使用纯文本降级）
  throw new Error('无法创建任何 Markdown 处理器')
}

/**
 * Markdown 渲染结果
 */
export interface RenderResult {
  html: string
  toc: TocItem[]
  wordCount: number
  charCount: number
  error?: string
}

/**
 * 目录项
 */
export interface TocItem {
  id: string
  text: string
  level: number
  line: number
}

/**
 * 渲染 Markdown 为 HTML
 */
export async function renderMarkdown(markdown: string): Promise<RenderResult> {
  const startTime = performance.now()
  const toc: TocItem[] = []
  let wordCount = 0
  let charCount = 0

  try {
    const proc = await getProcessor()
    const file = await proc.process(markdown)
    const html = String(file)

    // 从 markdown 源文本提取目录（附带真实行号）
    const toc: TocItem[] = []
    const lines = markdown.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const headingMatch = lines[i].match(/^(#{1,6})\s+(.+)$/)
      if (headingMatch) {
        const level = headingMatch[1].length
        const text = headingMatch[2].replace(/[`*_~\[\]]/g, '').trim()
        // 生成与 rehypeSlug 一致的 id
        const id = text
          .toLowerCase()
          .replace(/[^\w\u4e00-\u9fff]+/g, '-')
          .replace(/^-+|-+$/g, '')
        toc.push({
          level,
          id: id || `heading-${i}`,
          text,
          line: i + 1  // 1-based line number
        })
      }
    }

    // 统计字数
    const plainText = markdown
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]*`/g, '')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[([^\]]*)\]\(.*?\)/g, '$1')
      .replace(/#{1,6}\s+/g, '')
      .replace(/[*_~`]/g, '')
      .replace(/>\s+/g, '')
      .replace(/[-+*]\s+/g, '')
      .replace(/\n{2,}/g, ' ')
      .trim()

    charCount = plainText.length
    wordCount = plainText.split(/[\s\u4e00-\u9fff]+/).filter(Boolean).length

    console.log(`[Renderer] 渲染完成: ${(performance.now() - startTime).toFixed(0)}ms, ${charCount} 字符`)

    return { html, toc, wordCount, charCount }
  } catch (err) {
    console.error('[Renderer] 渲染错误:', err)

    // 降级渲染
    const fallbackHtml = markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>')

    return {
      html: `<div class="render-error"><p>渲染错误：${String(err)}</p><pre>${fallbackHtml}</pre></div>`,
      toc: [],
      wordCount: 0,
      charCount: markdown.length,
      error: String(err)
    }
  }
}

/**
 * 将内容封装为完整 HTML 文档，包含样式
 */
export function wrapHTML(html: string, theme: 'light' | 'dark', fontSize: number = 16): string {
  const isDark = theme === 'dark'

  const styles = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      font-size: ${fontSize}px;
      line-height: 1.7;
      color: ${isDark ? '#c9d1d9' : '#1a1a2e'};
      background: ${isDark ? '#1a1b26' : '#ffffff'};
      padding: 20px 24px 60px;
      max-width: 860px;
      margin: 0 auto;
      word-wrap: break-word;
    }
    h1 { font-size: 2em; font-weight: 700; margin: 0.67em 0 0.3em; padding-bottom: 0.3em; border-bottom: 1px solid ${isDark ? '#30363d' : '#e9ecef'}; color: ${isDark ? '#e6edf3' : '#1a1a2e'}; }
    h2 { font-size: 1.5em; font-weight: 700; margin: 1em 0 0.3em; padding-bottom: 0.3em; border-bottom: 1px solid ${isDark ? '#30363d' : '#e9ecef'}; color: ${isDark ? '#58a6ff' : '#2d3361'}; }
    h3 { font-size: 1.25em; font-weight: 600; margin: 1em 0 0.3em; color: ${isDark ? '#79b8ff' : '#4a90d9'}; }
    h4 { font-size: 1.1em; font-weight: 600; margin: 1em 0 0.3em; color: ${isDark ? '#8b949e' : '#5ba0e8'}; }
    h5 { font-size: 1em; font-weight: 600; margin: 1em 0 0.3em; color: ${isDark ? '#6e7681' : '#6c757d'}; }
    h6 { font-size: 1em; font-weight: 600; margin: 1em 0 0.3em; color: ${isDark ? '#484f58' : '#adb5bd'}; }
    p { margin: 0.5em 0; }
    a { color: ${isDark ? '#58a6ff' : '#4a90d9'}; text-decoration: none; }
    a:hover { text-decoration: underline; }
    img { max-width: 100%; height: auto; border-radius: 6px; margin: 0.5em 0; }
    hr { border: none; border-top: 1px solid ${isDark ? '#30363d' : '#e9ecef'}; margin: 1.5em 0; }
    strong { font-weight: 700; }
    em { font-style: italic; }
    del { text-decoration: line-through; }
    code {
      font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;
      background: ${isDark ? '#161b22' : '#f5f5f5'};
      padding: 0.2em 0.4em;
      border-radius: 3px;
      font-size: 0.9em;
      color: ${isDark ? '#f85149' : '#e74c3c'};
    }
    pre {
      background: ${isDark ? '#161b22' : '#f5f5f5'};
      padding: 16px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 1em 0;
      border: 1px solid ${isDark ? '#30363d' : '#e9ecef'};
    }
    pre code {
      background: none;
      padding: 0;
      font-size: 0.9em;
      color: inherit;
    }
    blockquote {
      border-left: 4px solid ${isDark ? '#58a6ff' : '#4a90d9'};
      margin: 1em 0;
      padding: 0.5em 1em;
      background: ${isDark ? '#1f2133' : '#f8f9fa'};
      border-radius: 0 6px 6px 0;
    }
    blockquote p { margin: 0.25em 0; }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 1em 0;
      display: block;
      overflow-x: auto;
    }
    th, td {
      border: 1px solid ${isDark ? '#30363d' : '#dee2e6'};
      padding: 8px 12px;
      text-align: left;
    }
    th {
      background: ${isDark ? '#1f2133' : '#f5f5f5'};
      font-weight: 600;
    }
    tr:nth-child(even) td {
      background: ${isDark ? '#1f2133' : '#f8f9fa'};
    }
    ul, ol { padding-left: 2em; margin: 0.5em 0; }
    li { margin: 0.25em 0; }
    li > input[type="checkbox"] { margin-right: 0.5em; }
    li > p { margin: 0; }
    .katex { font-size: 1.1em; }
    .katex-display { margin: 1em 0; overflow-x: auto; overflow-y: hidden; }
    .footnotes { margin-top: 2em; padding-top: 1em; border-top: 1px solid ${isDark ? '#30363d' : '#e9ecef'}; font-size: 0.9em; }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-thumb { background: ${isDark ? '#30363d' : '#ced4da'}; border-radius: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }

    /* Code block language label */
    pre[class*="language-"] { position: relative; }
    .render-error { color: ${isDark ? '#f85149' : '#e74c3c'}; }
    .render-error pre { background: ${isDark ? '#2d1b1b' : '#fdf0f0'}; }
  `

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<link rel="stylesheet" href="${KATEX_CSS_URL}">
<style>${styles}</style>
</head>
<body>${html}</body>
</html>`
}
