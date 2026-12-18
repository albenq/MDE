/** Accept only supported image signatures, not arbitrary clipboard files. */
export function resolveImageExtension(_mimeType: string, _fileName: string, data: Uint8Array): string | null {
  const starts = (...bytes: number[]) => bytes.every((byte, index) => data[index] === byte)
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return 'png'
  if (starts(255, 216, 255)) return 'jpg'
  if (starts(71, 73, 70, 56)) return 'gif'
  if (starts(66, 77)) return 'bmp'
  if (starts(82, 73, 70, 70) && data[8] === 87 && data[9] === 69 && data[10] === 66 && data[11] === 80) return 'webp'
  return null
}
export function buildImageSaveName(extension: string, exists: (name: string) => boolean): string {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '')
  let index = 0
  let name = `Pasted image ${stamp}.${extension}`
  while (exists(name)) name = `Pasted image ${stamp}-${++index}.${extension}`
  return name
}
