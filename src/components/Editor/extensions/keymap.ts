import { keymap } from '@codemirror/view'
import { KeyBinding } from '@codemirror/view'
import { EditorState, EditorSelection, Transaction } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { t } from '../../../i18n'

/**
 * 自定义快捷键
 */

// 加粗：**文本**
function toggleBold(view: EditorView): boolean {
  const { state, dispatch } = view
  const selection = state.selection.main
  const text = state.sliceDoc(selection.from, selection.to)

  if (text.startsWith('**') && text.endsWith('**')) {
    dispatch(
      state.update({
        changes: { from: selection.from, to: selection.to, insert: text.slice(2, -2) },
        selection: { anchor: selection.from, head: selection.from + text.length - 4 }
      })
    )
  } else {
    dispatch(
      state.update({
        changes: { from: selection.from, to: selection.to, insert: `**${text}**` },
        selection: { anchor: selection.from, head: selection.from + text.length + 4 }
      })
    )
  }
  return true
}

// 斜体：*文本*
function toggleItalic(view: EditorView): boolean {
  const { state, dispatch } = view
  const selection = state.selection.main
  const text = state.sliceDoc(selection.from, selection.to)

  if (text.startsWith('*') && text.endsWith('*') && !(text.startsWith('**') && text.endsWith('**'))) {
    dispatch(
      state.update({
        changes: { from: selection.from, to: selection.to, insert: text.slice(1, -1) },
        selection: { anchor: selection.from, head: selection.from + text.length - 2 }
      })
    )
  } else {
    dispatch(
      state.update({
        changes: { from: selection.from, to: selection.to, insert: `*${text}*` },
        selection: { anchor: selection.from, head: selection.from + text.length + 2 }
      })
    )
  }
  return true
}

// 代码块
function insertCodeBlock(view: EditorView): boolean {
  const { state, dispatch } = view
  const selection = state.selection.main
  const text = state.sliceDoc(selection.from, selection.to)

  dispatch(
    state.update({
      changes: { from: selection.from, to: selection.to, insert: "```\n" + text + "\n```" },
      selection: { anchor: selection.from }
    })
  )
  return true
}

// 插入链接
function insertLink(view: EditorView): boolean {
  const { state, dispatch } = view
  const selection = state.selection.main
  const text = state.sliceDoc(selection.from, selection.to)

  dispatch(
    state.update({
      changes: { from: selection.from, to: selection.to, insert: `[${text || t('editor.linkText')}](url)` },
      selection: { anchor: selection.from + 1, head: selection.from + 1 + (text || t('editor.linkText')).length }
    })
  )
  return true
}

// 插入图片
function insertImage(view: EditorView): boolean {
  const { state, dispatch } = view
  const selection = state.selection.main
  const text = state.sliceDoc(selection.from, selection.to)

  dispatch(
    state.update({
      changes: { from: selection.from, to: selection.to, insert: `![${text || t('editor.imageDesc')}](url)` },
      selection: { anchor: selection.from + 2, head: selection.from + 2 + (text || t('editor.imageDesc')).length }
    })
  )
  return true
}

// Tab 缩进
function indentMore(view: EditorView): boolean {
  const { state, dispatch } = view
  const changes = state.changeByRange((range) => ({
    changes: [{ from: range.from, insert: '  ' }],
    range: EditorSelection.range(range.from + 2, range.to + 2)
  }))
  dispatch(state.update(changes))
  return true
}

// Shift+Tab 取消缩进
function indentLess(view: EditorView): boolean {
  const { state, dispatch } = view
  const changes = state.changeByRange((range) => {
    const line = state.doc.lineAt(range.from)
    const indent = line.text.match(/^  /)
    if (indent) {
      return {
        changes: [{ from: line.from, to: line.from + 2, insert: '' }],
        range: EditorSelection.range(range.from - 2, range.to - 2)
      }
    }
    return { range }
  })
  dispatch(state.update(changes))
  return true
}

/**
 * 快捷键绑定
 */
export const editorKeymap: KeyBinding[] = [
  { key: 'Mod-b', run: toggleBold },
  { key: 'Mod-i', run: toggleItalic },
  { key: 'Mod-`', run: insertCodeBlock },
  { key: 'Mod-k', run: insertLink },
  { key: 'Mod-Shift-i', run: insertImage },
  { key: 'Tab', run: indentMore },
  { key: 'Shift-Tab', run: indentLess },

  // 上下移动行
  {
    key: 'Alt-ArrowUp',
    run: (view) => {
      const { state, dispatch } = view
      const line = state.doc.lineAt(state.selection.main.head)
      if (line.number <= 1) return true
      const prevLine = state.doc.line(line.number - 1)
      const changes = [
        { from: prevLine.from, to: prevLine.to, insert: line.text },
        { from: line.from, to: line.to, insert: prevLine.text }
      ]
      dispatch(state.update({ changes, selection: { anchor: state.selection.main.head - prevLine.length - 1 } }))
      return true
    }
  },
  {
    key: 'Alt-ArrowDown',
    run: (view) => {
      const { state, dispatch } = view
      const line = state.doc.lineAt(state.selection.main.head)
      if (line.number >= state.doc.lines) return true
      const nextLine = state.doc.line(line.number + 1)
      const changes = [
        { from: line.from, to: line.to, insert: nextLine.text },
        { from: nextLine.from, to: nextLine.to, insert: line.text }
      ]
      dispatch(state.update({ changes, selection: { anchor: state.selection.main.head + nextLine.length + 1 } }))
      return true
    }
  }
]

export function createKeymapExtension() {
  return keymap.of(editorKeymap)
}
