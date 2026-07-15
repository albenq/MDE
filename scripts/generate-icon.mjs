/**
 * MDE 图标生成脚本
 * 从 public/icon.svg 生成各尺寸 PNG 和 Windows .ico 文件
 */
import sharp from 'sharp'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

const svgPath = join(root, 'public', 'icon.svg')
const outDir = join(root, 'public', 'icons')
const icoPath = join(root, 'public', 'icon.ico')

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })

const svgBuffer = readFileSync(svgPath)

// 需要生成的尺寸
const sizes = [256, 128, 64, 48, 32, 16]

async function main() {
  console.log('Generating icons from SVG...')

  // 生成各尺寸 PNG
  const pngBuffers = []
  for (const size of sizes) {
    const png = await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toBuffer()

    const pngPath = join(outDir, `${size}x${size}.png`)
    writeFileSync(pngPath, png)
    console.log(`  ✓ ${size}x${size}.png (${(png.length / 1024).toFixed(1)} KB)`)

    pngBuffers.push({ size, data: png })
  }

  // 生成 ICO 文件
  // ICO 文件格式: 头部 + 目录条目 + PNG 数据
  const icoHeader = Buffer.alloc(6)
  icoHeader.writeUInt16LE(0, 0)      // reserved
  icoHeader.writeUInt16LE(1, 2)      // type: ICO
  icoHeader.writeUInt16LE(pngBuffers.length, 4)  // count

  // 构建目录条目 + 数据
  let offset = 6 + pngBuffers.length * 16
  const icoEntries = []
  const icoDataParts = []

  for (const { size, data } of pngBuffers) {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)  // width (0=256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)  // height
    entry.writeUInt8(0, 2)   // color count
    entry.writeUInt8(0, 3)   // reserved
    entry.writeUInt16LE(1, 4)   // planes
    entry.writeUInt16LE(32, 6)  // bit count
    entry.writeUInt32LE(data.length, 8)   // image size
    entry.writeUInt32LE(offset, 12)       // image offset

    icoEntries.push(entry)
    icoDataParts.push(data)
    offset += data.length
  }

  const icoBuffer = Buffer.concat([icoHeader, ...icoEntries, ...icoDataParts])
  writeFileSync(icoPath, icoBuffer)
  console.log(`  ✓ icon.ico (${(icoBuffer.length / 1024).toFixed(1)} KB)`)

  // 验证
  console.log('\nDone! Generated files:')
  console.log(`  ICO: ${icoPath}`)
}

main().catch((err) => {
  console.error('Icon generation failed:', err)
  process.exit(1)
})
