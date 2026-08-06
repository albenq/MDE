import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import { KATEX_CSS_LOCAL, KATEX_CSS_URL } from '../../constants/katex'
import { t } from '../../i18n'

/**
 * 创建 Unified 处理器
 * 使用 remark 解析 Markdown，rehype 生成 HTML
 * remark-math / rehype-katex / rehype-raw 通过动态导入懒加载
 */
let processorLevel = -1 // -1=未确定, 0=full, 1=no-katex, 2=basic-only

/**
 * 纯 JS 路径工具（渲染进程无 node path 模块）
 */

/** 取目录部分（兼容 Windows 反斜杠与 Unix 斜杠） */
function dirname(path: string): string {
  const normalized = path.replace(/\\/g, '/')
  const idx = normalized.lastIndexOf('/')
  if (idx === -1) return '.'
  if (idx === 0) return normalized.slice(0, 1) // "/" 根
  return normalized.slice(0, idx)
}

/** 解析相对路径为绝对路径（基于 base 目录） */
function resolvePath(baseDir: string, relativePath: string): string {
  const base = baseDir.replace(/\\/g, '/')
  const rel = relativePath.replace(/\\/g, '/')
  const segments: string[] = []
  const combined = (base.endsWith('/') ? base : base + '/') + rel
  for (const seg of combined.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (segments.length > 0) segments.pop()
      continue
    }
    segments.push(seg)
  }
  // 保留 Windows 盘符或 UNC 前缀
  const prefix = /^[a-zA-Z]:/.test(combined) ? segments[0] + '/' : ''
  const rest = segments.slice(/^[a-zA-Z]:/.test(combined) ? 1 : 0).join('/')
  return prefix + rest
}

/**
 * 判断是否为协议化 URL（http/https/data/file/mde-asset 等）
 * 注意：排除 Windows 盘符（如 C:），它不是协议
 */
function isProtocolUrl(src: string): boolean {
  if (/^[a-zA-Z]:[\\/]/.test(src)) return false // Windows 盘符绝对路径
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(src) || /^data:/i.test(src) || /^[a-z][a-z0-9+.-]*:/i.test(src)
}

/**
 * 判断是否为绝对路径（Windows 盘符 / UNC，或 Unix 根路径）
 */
function isAbsolutePath(src: string): boolean {
  return /^[a-zA-Z]:[\\/]/.test(src) || /^\\\\/.test(src) || src.startsWith('/')
}

/**
 * 将相对图片路径解析为 mde-asset:// URL
 * - 绝对路径 → mde-asset://local/<绝对路径>（精确匹配）
 * - 相对路径 → mde-asset://find/<md目录>/<相对路径>（在 md 目录下精确或递归查找，
 *   兼容 Obsidian 附件存放于子目录的场景）
 * 例如: md 位于 C:\docs\a.md, 图片 ![[Pasted image xxx.png]]
 *   → mde-asset://find/C%3A%2Fdocs/Pasted%20image%20xxx.png
 */
function resolveImageSrc(src: string, filePath: string | null): string {
  // 网络 URL / data URI / 自定义协议 / 绝对协议 → 原样返回
  if (isProtocolUrl(src)) return src

  // remark-rehype 已将 src 做 URL 编码（如空格→%20），先还原再处理
  let decoded: string
  try {
    decoded = decodeURIComponent(src)
  } catch {
    decoded = src
  }

  // 没有文件路径时，保留原样（可能是纯新建文档）
  if (!filePath) return decoded

  // 绝对路径直接转协议 URL（精确匹配）
  if (isAbsolutePath(decoded)) {
    const normalized = decoded.replace(/\\/g, '/')
    return `mde-asset://local/${encodeURIComponent(normalized)}`
  }

  const baseDir = dirname(filePath)
  const normalizedSrc = decoded.replace(/\\/g, '/')
  return `mde-asset://find/${encodeURIComponent(baseDir)}/${encodeURIComponent(normalizedSrc)}`
}

/**
 * rehype 插件：将相对路径图片 src 重写为 mde-asset:// 本地协议 URL
 * 返回 rehype 插件函数: (options?) => (tree) => void
 */
function rehypeLocalImages(filePath: string | null) {
  return () => {
    return (tree: any) => {
      const visit = (node: any) => {
        if (node.type === 'element' && node.tagName === 'img') {
          const src = node.properties?.src
          if (typeof src === 'string') {
            node.properties.src = resolveImageSrc(src, filePath)
          }
        }
        if (node.children) {
          node.children.forEach(visit)
        }
      }
      visit(tree)
    }
  }
}

/**
 * remark 插件：解析 Obsidian 风格的内嵌图片语法 ![[filename.png]]
 * 支持: ![[Pasted image 20260731220217.png]]、![[folder/img.png]]、
 *       ![[img.png|alt text]]、![[img.png|200]]
 * 转换为标准 mdast image 节点，交由后续 rehypeLocalImages 解析路径
 * 返回插件函数: (options?) => (tree) => void
 */
function remarkObsidianImages() {
  return () => {
    return (tree: any) => {
    const WIKI_IMAGE_RE = /!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g

    const transformChildren = (children: any[]): any[] => {
      const result: any[] = []
      for (const node of children) {
        if (node.type === 'text' && node.value.includes('![[')) {
          result.push(...splitWikiImages(node.value))
        } else {
          if (node.children) {
            node.children = transformChildren(node.children)
          }
          result.push(node)
        }
      }
      return result
    }

    const splitWikiImages = (value: string): any[] => {
      const nodes: any[] = []
      let lastIndex = 0
      WIKI_IMAGE_RE.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = WIKI_IMAGE_RE.exec(value)) !== null) {
        if (match.index > lastIndex) {
          nodes.push({ type: 'text', value: value.slice(lastIndex, match.index) })
        }
        const target = match[1].trim()
        let alt = match[2] ? match[2].trim() : target
        // Obsidian 尺寸语法: ![[img.png|200]] 或 ![[img.png|200x100]]
        if (/^\d+(?:x\d+)?$/.test(alt)) {
          alt = target
        }
        nodes.push({
          type: 'image',
          url: target,
          alt,
          title: null
        })
        lastIndex = WIKI_IMAGE_RE.lastIndex
      }
      if (lastIndex < value.length) {
        nodes.push({ type: 'text', value: value.slice(lastIndex) })
      }
      return nodes
    }

    if (tree.children) {
      tree.children = transformChildren(tree.children)
    }
    }
  }
}

async function createProcessor(level: number = 0, filePath: string | null = null) {
  const pipeline = unified()
    .use(remarkParse)       // Markdown → mdast
    .use(remarkGfm)         // GFM 扩展（表格、任务列表、删除线等）
    .use(remarkObsidianImages()) // Obsidian 内嵌图片 ![[...]]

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

  // 相对路径图片 → mde-asset:// 本地协议（需要当前文档路径）
  pipeline.use(rehypeLocalImages(filePath))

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
/**
 * 获取可用的处理器级别（缓存成功级别，避免每次都做降级尝试）
 * 注意：处理器实例每次渲染都会重建（因为 filePath 可能变化），
 * 但动态导入的模块会被 vite 缓存，重建成本很低。
 */
async function getProcessorLevel(): Promise<number> {
  if (processorLevel >= 0) return processorLevel

  for (let level = 0; level <= 2; level++) {
    try {
      await createProcessor(level)
      processorLevel = level
      console.log(`[Renderer] 使用 unified 处理器 (level=${level})`)
      return level
    } catch (err) {
      console.warn(`[Renderer] 处理器 level=${level} 创建失败:`, err)
    }
  }

  throw new Error(t('preview.noProcessor'))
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
 * @param markdown Markdown 源文本
 * @param filePath 当前文档文件路径（用于解析相对图片路径，可为 null）
 */
export async function renderMarkdown(markdown: string, filePath: string | null = null): Promise<RenderResult> {
  const startTime = performance.now()
  const toc: TocItem[] = []
  let wordCount = 0
  let charCount = 0

  try {
    const level = await getProcessorLevel()
    const proc = await createProcessor(level, filePath)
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
      html: `<div class="render-error"><p>${t('preview.renderError', { error: String(err) })}</p><pre>${fallbackHtml}</pre></div>`,
      toc: [],
      wordCount: 0,
      charCount: markdown.length,
      error: String(err)
    }
  }
}

/**
 * 将内容封装为完整 HTML 文档，包含样式
 * @param katexCss 预览用本地 CSS；导出用 CDN URL（默认本地）
 */
export function wrapHTML(html: string, theme: 'light' | 'dark', fontSize: number = 16, katexCss: string = KATEX_CSS_LOCAL): string {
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
<link rel="stylesheet" href="${katexCss}">
<style>${styles}</style>
</head>
<body>${html}</body>
</html>`
}
