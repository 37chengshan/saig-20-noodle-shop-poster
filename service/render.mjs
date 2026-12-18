import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { PDFDocument } from 'pdf-lib'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const GEN_DIR = path.join(ROOT, 'public', 'generated')
const UPLOAD_DIR = path.join(ROOT, 'public', 'uploads')

const VALID_PHOTOS = new Set(['noodle-top', 'noodle-close', 'side-dishes', 'store-front'])
const photoCache = new Map()

const esc = (v) =>
  String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export async function saveUploadedPhoto(base64Data) {
  await mkdir(UPLOAD_DIR, { recursive: true })
  const match = String(base64Data || '').match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/)
  if (!match) throw new Error('无效图片格式')
  const rawBuf = Buffer.from(match[2], 'base64')
  const id = `upload-${Date.now()}`
  const filename = `${id}.webp`
  const outPath = path.join(UPLOAD_DIR, filename)
  await sharp(rawBuf)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(outPath)
  return { photoKey: `upload:${filename}`, previewUrl: `/uploads/${filename}`, isAiPhoto: false }
}

async function loadPhotoDataUri(photoKey) {
  if (String(photoKey || '').startsWith('upload:')) {
    const file = path.basename(String(photoKey).slice(7))
    const buf = await readFile(path.join(UPLOAD_DIR, file))
    const jpeg = await sharp(buf).flatten({ background: '#faf6f2' }).jpeg({ quality: 90 }).toBuffer()
    return { uri: `data:image/jpeg;base64,${jpeg.toString('base64')}`, isAiPhoto: false }
  }

  const safeKey = VALID_PHOTOS.has(photoKey) ? photoKey : 'noodle-top'
  if (photoCache.has(safeKey)) return { uri: photoCache.get(safeKey), isAiPhoto: true }

  const webpPath = path.join(ROOT, 'public', 'media', `${safeKey}.webp`)
  const pngPath = path.join(ROOT, 'source-assets', `${safeKey}.png`)
  let buf
  try {
    buf = await readFile(pngPath)
  } catch {
    buf = await readFile(webpPath)
  }
  const jpeg = await sharp(buf).flatten({ background: '#faf6f2' }).jpeg({ quality: 90 }).toBuffer()
  const uri = `data:image/jpeg;base64,${jpeg.toString('base64')}`
  photoCache.set(safeKey, uri)
  return { uri, isAiPhoto: true }
}

function buildPosterOrSocialSvg({ kind, photoUri, titleLine1, titleLine2, subtitle, footer, eyebrow }) {
  const isSocial = kind === 'social'
  const W = isSocial ? 1242 : 1400
  const H = isSocial ? 1656 : 1980
  const pad = isSocial ? 68 : 82
  const text = (x, y, val, size, fill = '#221E1D', extra = '') =>
    `<text x="${x}" y="${y}" font-family="PingFang SC,Noto Sans CJK SC,Hiragino Sans GB,Microsoft YaHei,sans-serif" font-size="${size}" fill="${fill}" ${extra}>${esc(val)}</text>`

  const t1Size = titleLine1.length > 6 ? (isSocial ? 86 : 98) : isSocial ? 106 : 122
  const t2Size = titleLine2.length > 6 ? (isSocial ? 86 : 98) : isSocial ? 106 : 122

  return `<svg data-aigc="generated-by-AI" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#FFFFFF"/>
  <rect x="${pad}" y="${isSocial ? 56 : 64}" width="44" height="4" rx="2" fill="#C8102E"/>
  ${text(pad + 58, isSocial ? 67 : 76, eyebrow || '陶仙居 · 江汉路街坊面馆', isSocial ? 26 : 30, '#A61126', 'letter-spacing="3" font-weight="500"')}
  ${text(pad, isSocial ? 218 : 246, titleLine1, t1Size, '#221E1D', 'font-weight="700"')}
  ${text(pad, isSocial ? 344 : 392, titleLine2, t2Size, '#C8102E', 'font-weight="700"')}
  ${text(pad, isSocial ? 426 : 472, subtitle, isSocial ? 28 : 34, '#6A615C')}
  <clipPath id="photo-clip"><rect x="${pad}" y="${isSocial ? 476 : 538}" width="${W - pad * 2}" height="${isSocial ? 970 : 1140}" rx="12"/></clipPath>
  <image href="${photoUri}" x="${pad}" y="${isSocial ? 476 : 538}" width="${W - pad * 2}" height="${isSocial ? 970 : 1140}" preserveAspectRatio="xMidYMid slice" clip-path="url(#photo-clip)"/>
  <rect x="${W - pad - 134}" y="${isSocial ? 496 : 562}" width="114" height="38" rx="6" fill="rgba(255,255,255,0.9)"/>
  ${text(W - pad - 77, isSocial ? 522 : 589, 'AI生成', 22, '#3C3532', 'text-anchor="middle" font-weight="500"')}
  <line x1="${pad}" y1="${H - (isSocial ? 148 : 210)}" x2="${W - pad}" y2="${H - (isSocial ? 148 : 210)}" stroke="#EAE5E1" stroke-width="2"/>
  ${text(pad, H - (isSocial ? 88 : 132), footer, isSocial ? 34 : 46, '#221E1D', 'font-weight="600"')}
  ${text(pad, H - (isSocial ? 44 : 74), '招牌鱼籽炸酱面 · 现点现拌 · 武汉江汉路', isSocial ? 22 : 28, '#8B817B')}
  ${text(W - pad, H - (isSocial ? 44 : 74), 'AI生成标识 · 仅供门店展示', isSocial ? 20 : 24, '#7D736D', 'text-anchor="end"')}
</svg>`
}

function buildMenuSvg({ photoUri, titleLine1, titleLine2, subtitle, footer, menuItems }) {
  const W = 1400
  const H = 1980
  const pad = 82
  const text = (x, y, val, size, fill = '#221E1D', extra = '') =>
    `<text x="${x}" y="${y}" font-family="PingFang SC,Noto Sans CJK SC,Hiragino Sans GB,Microsoft YaHei,sans-serif" font-size="${size}" fill="${fill}" ${extra}>${esc(val)}</text>`

  const rows =
    Array.isArray(menuItems) && menuItems.length
      ? menuItems.slice(0, 7)
      : [
          { name: '招牌鱼籽炸酱面', desc: '鱼籽 / 粗面 / 现炒炸酱', price: '22' },
          { name: '藕丁炸酱面', desc: '脆藕丁 / 葱花 / 炸酱', price: '16' },
          { name: '酸豆角肉沫拌面', desc: '现炒酸豆角 / 粗面', price: '18' },
          { name: '卤牛肉拌面', desc: '秘卤牛肉 / 青菜 / 粗面', price: '24' },
          { name: '手撕鸡丝凉面', desc: '鸡丝 / 黄瓜 / 芝麻酱', price: '20' },
          { name: '三碟小食拼盘', desc: '脆藕丁 / 酸豆角 / 卤蛋', price: '12' },
        ]

  return `<svg data-aigc="generated-by-AI" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#FFFFFF"/>
  <rect x="${pad}" y="62" width="44" height="4" rx="2" fill="#C8102E"/>
  ${text(pad + 58, 74, `${titleLine1 || '陶仙居'} · ${titleLine2 || '新菜单'}`, 36, '#A61126', 'letter-spacing="4" font-weight="600"')}
  ${text(W - pad, 74, subtitle || '现点现拌 · 辣度可选', 26, '#7D736D', 'text-anchor="end"')}
  <clipPath id="menu-hero"><rect x="${pad}" y="120" width="${W - pad * 2}" height="340" rx="12"/></clipPath>
  <image href="${photoUri}" x="${pad}" y="120" width="${W - pad * 2}" height="340" preserveAspectRatio="xMidYMid slice" clip-path="url(#menu-hero)"/>
  <rect x="${W - pad - 130}" y="138" width="110" height="36" rx="6" fill="rgba(255,255,255,0.9)"/>
  ${text(W - pad - 75, 163, 'AI生成', 21, '#3C3532', 'text-anchor="middle" font-weight="500"')}
  ${rows
    .map((item, i) => {
      const y = 600 + i * 176
      return `${text(pad, y, item.name, 44, '#221E1D', 'font-weight="600"')}
      ${text(pad, y + 52, item.desc || '', 25, '#7D736D')}
      ${text(W - pad, y + 14, String(item.price || '20').replace(/[^\d.]/g, '') || '20', 60, '#C8102E', 'text-anchor="end" font-weight="600"')}
      ${text(W - pad - 94, y + 54, '元 / 份', 22, '#7D736D', 'text-anchor="end"')}
      <line x1="${pad}" y1="${y + 88}" x2="${W - pad}" y2="${y + 88}" stroke="#EAE5E1" stroke-width="2"/>`
    })
    .join('')}
  ${text(pad, 1790, '加料可选：鱼籽 +8元   卤蛋 +3元   脆藕丁 +4元', 28, '#3C3532')}
  ${text(pad, 1854, footer || '陶仙居 · 武汉江汉路街坊面馆 · 口味可选：不辣 / 微辣 / 正常辣', 26, '#7D736D')}
  ${text(W - pad, 1924, 'AI生成', 22, '#7D736D', 'text-anchor="end"')}
</svg>`
}

export async function renderDynamicArtwork(options) {
  await mkdir(GEN_DIR, { recursive: true })
  const kind = options.kind === 'social' ? 'social' : options.kind === 'menu' ? 'menu' : 'poster'
  const id = `gen-${kind}-${Date.now()}`
  const { uri: photoUri } = await loadPhotoDataUri(options.photoKey)

  const svg =
    kind === 'menu'
      ? buildMenuSvg({
          photoUri,
          titleLine1: options.titleLine1,
          titleLine2: options.titleLine2,
          subtitle: options.subtitle,
          footer: options.footer,
          menuItems: options.menuItems,
        })
      : buildPosterOrSocialSvg({
          kind,
          photoUri,
          titleLine1: options.titleLine1 || '一碗鱼籽',
          titleLine2: options.titleLine2 || '现拌鲜香',
          subtitle: options.subtitle || '粗面拌开 · 鱼籽铺满 · 炸酱裹匀',
          footer: options.footer || '今天，也好好吃碗面',
          eyebrow: options.eyebrow,
        })

  const svgFile = `${id}.svg`
  const previewFile = `${id}-preview.png`
  const suffix = kind === 'social' ? '1242x1656' : kind === 'menu' ? 'a3-300dpi' : 'a2-300dpi'
  const exportPngFile = `${id}-${suffix}.png`
  const exportPdfFile = kind === 'social' ? null : `${id}-${kind === 'menu' ? 'a3' : 'a2'}.pdf`

  await writeFile(path.join(GEN_DIR, svgFile), svg)

  const previewBuf = await sharp(Buffer.from(svg), { density: 150 })
    .resize(kind === 'social' ? 900 : 1000, undefined, { fit: 'inside' })
    .png()
    .withMetadata({ exif: { IFD0: { ImageDescription: 'AI生成 / AIGC=generated-by-AI' } } })
    .toBuffer()
  await writeFile(path.join(GEN_DIR, previewFile), previewBuf)

  const targetW = kind === 'social' ? 1242 : kind === 'menu' ? 2480 : 2800
  const targetH = kind === 'social' ? 1656 : kind === 'menu' ? 3508 : 3960
  const exportBuf = await sharp(Buffer.from(svg), { density: 220 })
    .resize(targetW, targetH)
    .png()
    .withMetadata({
      density: 300,
      exif: { IFD0: { ImageDescription: 'AI生成 / AIGC=generated-by-AI', UserComment: 'AIGC=generated-by-AI' } },
    })
    .toBuffer()
  await writeFile(path.join(GEN_DIR, exportPngFile), exportBuf)

  if (exportPdfFile) {
    const mmW = kind === 'menu' ? 297 : 420
    const mmH = kind === 'menu' ? 420 : 594
    const pdf = await PDFDocument.create()
    pdf.setTitle(`${options.titleLine1 || ''} ${options.titleLine2 || ''}`.trim() || id)
    pdf.setSubject('AI生成 / AIGC=generated-by-AI')
    pdf.setKeywords(['AI生成', 'AIGC', kind === 'menu' ? 'A3打印菜单' : 'A2打印海报'])
    const page = pdf.addPage([(mmW / 25.4) * 72, (mmH / 25.4) * 72])
    const embedded = await pdf.embedPng(exportBuf)
    page.drawImage(embedded, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() })
    await writeFile(path.join(GEN_DIR, exportPdfFile), await pdf.save())
  }

  return {
    id,
    kind,
    size:
      kind === 'social'
        ? '1242 × 1656 px · 3:4'
        : kind === 'menu'
          ? 'A3 · 297 × 420 mm · 300 dpi'
          : 'A2 · 420 × 594 mm · 300 dpi',
    image: `/generated/${previewFile}`,
    png: `/generated/${exportPngFile}`,
    pdf: exportPdfFile ? `/generated/${exportPdfFile}` : undefined,
    svg: `/generated/${svgFile}`,
    aiLabeled: true,
  }
}
