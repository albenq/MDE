import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'

interface TextNode {
  type: string
  value?: string
  alt?: string | null
  children?: TextNode[]
}

const parser = unified().use(remarkParse).use(remarkGfm)

function plainText(node: TextNode): string {
  if (node.type === 'html' || node.type === 'definition') return ''
  if (node.type === 'image' || node.type === 'imageReference') return node.alt || ''
  if (node.children) return node.children.map(plainText).join('')
  return node.value || ''
}

/** Use the first line's visible Markdown text as a safe suggested file name. */
export function getSuggestedDocumentName(content: string): string {
  const firstLine = content.split(/\r\n|\n|\r/, 1)[0]
  const text = plainText(parser.parse(firstLine))
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .trim()
  let name = Array.from(text).slice(0, 10).join('').replace(/[. ]+$/, '') || 'untitled'
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = `_${name}`
  return `${name}.md`
}
