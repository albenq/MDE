import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'

/**
 * Markdown 语法高亮风格
 */
export const markdownHighlightStyle = HighlightStyle.define([
  { tag: tags.heading1, fontWeight: 'bold', fontSize: '1.4em', color: 'var(--heading-1)' },
  { tag: tags.heading2, fontWeight: 'bold', fontSize: '1.25em', color: 'var(--heading-2)' },
  { tag: tags.heading3, fontWeight: 'bold', fontSize: '1.1em', color: 'var(--heading-3)' },
  { tag: tags.heading4, fontWeight: 'bold', fontSize: '1em', color: 'var(--heading-4)' },
  { tag: tags.heading5, fontWeight: 'bold', fontSize: '0.95em', color: 'var(--heading-5)' },
  { tag: tags.heading6, fontWeight: 'bold', fontSize: '0.9em', color: 'var(--heading-6)' },
  { tag: tags.strong, fontWeight: 'bold' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.link, color: 'var(--preview-link)', textDecoration: 'underline' },
  { tag: tags.url, color: 'var(--preview-link-hover)' },
  { tag: tags.monospace, color: 'var(--status-error)', fontFamily: 'var(--font-mono)' },
  { tag: tags.quote, color: 'var(--text-secondary)', fontStyle: 'italic' },
  { tag: tags.list, color: 'var(--text-tertiary)' },
  { tag: tags.processingInstruction, color: 'var(--text-tertiary)' },
  { tag: tags.comment, color: 'var(--text-tertiary)', fontStyle: 'italic' },
  { tag: tags.keyword, color: 'var(--accent-primary)', fontWeight: 'bold' },
  { tag: tags.atom, color: 'var(--status-info)' },
  { tag: tags.number, color: 'var(--status-ok)' },
  { tag: tags.definitionKeyword, color: 'var(--accent-primary)' },
  { tag: tags.string, color: 'var(--status-ok)' },
  { tag: tags.operator, color: 'var(--text-primary)' },
  { tag: tags.propertyName, color: 'var(--status-info)' },
  { tag: tags.variableName, color: 'var(--text-primary)' },
  { tag: tags.angleBracket, color: 'var(--text-tertiary)' },
  { tag: tags.tagName, color: 'var(--status-error)' },
  { tag: tags.attributeName, color: 'var(--status-info)' },
  { tag: tags.labelName, color: 'var(--status-warn)' },
  { tag: tags.bracket, color: 'var(--text-tertiary)' },
  { tag: tags.separator, color: 'var(--text-tertiary)' },
  { tag: tags.content, color: 'var(--text-primary)' },
  { tag: tags.heading, fontWeight: 'bold' },
  { tag: tags.processingInstruction, color: 'var(--text-tertiary)' },
  { tag: tags.inserted, color: 'var(--status-ok)' },
  { tag: tags.deleted, color: 'var(--status-error)', textDecoration: 'line-through' },
  { tag: tags.changed, color: 'var(--status-warn)' },
  { tag: tags.invalid, color: 'var(--status-error)' }
])

/**
 * 创建 Markdown 扩展
 */
export function createMarkdownExtension() {
  return [
    markdown({
      base: markdownLanguage,
      addKeymap: true
    }),
    syntaxHighlighting(markdownHighlightStyle)
  ]
}
