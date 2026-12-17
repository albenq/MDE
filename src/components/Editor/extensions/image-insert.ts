import { EditorView } from '@codemirror/view'
import { useDocumentStore } from '../../../store/document'
import { fileService } from '../../../services/file-service'

async function insertImages(view: EditorView, files: File[]): Promise<void> {
  try {
    if (!window.electronAPI) return
    if (!useDocumentStore.getState().filePath) {
      const saved = await fileService.save()
      if (!saved.success) return
    }
    const docFilePath = useDocumentStore.getState().filePath
    const snippets: string[] = []
    for (const file of files) {
      const result = await window.electronAPI.saveImage({
        data: new Uint8Array(await file.arrayBuffer()),
        fileName: file.name,
        mimeType: file.type,
        docFilePath
      })
      if (!result.success || !result.relativePath) throw new Error(result.error || 'Image save failed')
      snippets.push(`![${file.name.replace(/[\[\]\\]/g, '')}](${encodeURI(result.relativePath).replace(/\(/g, '%28').replace(/\)/g, '%29')})`)
    }
    // Do not insert into another document if it changed while saving images.
    if (useDocumentStore.getState().filePath !== docFilePath || !view.dom.isConnected) return
    view.dispatch(view.state.replaceSelection(snippets.join('\n')))
    view.focus()
  } catch (error) {
    console.error('[ImageInsert]', error)
    window.alert(String(error))
  }
}

export function createImageInsertExtension() {
  return EditorView.domEventHandlers({
    paste(event, view) {
      const files = Array.from(event.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/'))
      if (!files.length) return false
      event.preventDefault()
      void insertImages(view, files)
      return true
    },
    drop(event, view) {
      const files = Array.from(event.dataTransfer?.files ?? []).filter((file) => file.type.startsWith('image/'))
      if (!files.length) return false
      event.preventDefault()
      const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
      if (pos !== null) view.dispatch({ selection: { anchor: pos } })
      void insertImages(view, files)
      return true
    }
  })
}
