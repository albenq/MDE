/** Map local Markdown image paths to the desktop asset protocol. */
export function resolveImageSrc(src: string, filePath: string | null): string {
  if (/^(?:https?:|data:|blob:|mde-asset:)/i.test(src)) return src
  if (/^file:/i.test(src)) {
    const path = decodeURIComponent(new URL(src).pathname).replace(/^\/(?=[A-Za-z]:)/, '')
    return `mde-asset://local/${encodeURIComponent(path)}`
  }
  if (/^[A-Za-z]:[\\/]|^\\\\|^\//.test(src)) {
    return `mde-asset://local/${encodeURIComponent(src.replace(/\\/g, '/'))}`
  }
  if (!filePath) return src
  const normalized = filePath.replace(/\\/g, '/')
  const directory = normalized.slice(0, normalized.lastIndexOf('/'))
  let relativePath = src
  try { relativePath = decodeURIComponent(src) } catch { /* Keep literal paths with percent signs. */ }
  return `mde-asset://find/${encodeURIComponent(directory)}/${encodeURIComponent(relativePath)}`
}
