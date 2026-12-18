import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { PDFDocument } from 'pdf-lib'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = path.join(root, 'public')
await mkdir(path.join(out, 'artworks'), { recursive: true })
await mkdir(path.join(out, 'exports'), { recursive: true })

const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const text = (x, y, value, size, fill = '#242424', extra = '') => `<text x="${x}" y="${y}" font-family="Noto Sans CJK SC,PingFang SC,Microsoft YaHei,sans-serif" font-size="${size}" fill="${fill}" ${extra}>${esc(value)}</text>`

async function photo(name) {
  const source = await readFile(path.join(root, 'source-assets', `${name}.png`))
  const jpeg = await sharp(source).flatten({ background: '#f8f5f0' }).jpeg({ quality: 91 }).toBuffer()
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`
}

const [noodleTop, noodleClose, storefront, sideDishes] = await Promise.all([
  photo('noodle-top'), photo('noodle-close'), photo('store-front'), photo('side-dishes'),
])

function image(uri, x, y, width, height) {
  return `<image href="${uri}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`
}

function aiLabel(w, h, dark = false) {
  return text(w - 34, h - 30, 'AI生成', 24, dark ? '#fff' : '#5e554c', 'text-anchor="end" opacity=".82"')
}

function posterOne() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1980" viewBox="0 0 1400 1980"><rect width="1400" height="1980" fill="#fff"/>
  ${text(82, 110, '陶仙居 · 街坊面馆', 32, '#a8102b', 'letter-spacing="5"')}
  ${text(80, 258, '一碗鱼籽', 126, '#242424', 'font-weight="700"')}
  ${text(80, 402, '满口鲜香', 126, '#C8102E', 'font-weight="700"')}
  ${text(84, 470, '粗面拌开 · 鱼籽铺满 · 炸酱裹匀', 34, '#6d6560')}
  ${image(noodleTop, 80, 550, 1240, 1090)}
  ${text(82, 1760, '今天，也好好吃碗面。', 59, '#242424', 'font-weight="600"')}
  ${text(84, 1840, '鱼籽炸酱面 · 现点现拌', 34, '#C8102E', 'letter-spacing="3"')}
  ${aiLabel(1400, 1980)}</svg>`
}

function posterTwo() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1980" viewBox="0 0 1400 1980"><rect width="1400" height="1980" fill="#fff"/>
  ${text(80, 118, '陶仙居', 40, '#C8102E', 'letter-spacing="9"')}
  ${text(80, 276, '今天', 140, '#242424', 'font-weight="700"')}
  ${text(80, 428, '好好吃碗面', 105, '#C8102E', 'font-weight="700"')}
  ${image(noodleClose, 80, 500, 1240, 1120)}
  ${text(82, 1755, '面有劲道 · 酱有香气 · 鱼籽有口感', 37, '#514944')}
  ${text(82, 1840, '一间街坊小店 · 一碗热乎拌面', 32, '#C8102E')}
  ${aiLabel(1400, 1980)}</svg>`
}

function menu() {
  const items = [['招牌鱼籽炸酱面', '鱼籽 / 粗面 / 秘制拌酱', '22'], ['藕丁炸酱面', '脆藕 / 葱花 / 炸酱', '16'], ['牛肉拌面', '卤牛肉 / 青菜 / 粗面', '24'], ['鸡丝拌面', '手撕鸡丝 / 黄瓜 / 芝麻酱', '20'], ['素拌面', '时蔬 / 香菇 / 拌酱', '14'], ['小食拼盘', '藕丁 / 酸豆角 / 卤蛋', '12']]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1980" viewBox="0 0 1400 1980"><rect width="1400" height="1980" fill="#fff"/>
  ${text(82, 110, '陶仙居 · 新菜单', 40, '#C8102E', 'letter-spacing="5"')}
  ${image(storefront, 80, 160, 1240, 330)}
  ${items.map((item, i) => { const y = 665 + i * 170; return `${text(90, y, item[0], 45, '#242424', 'font-weight="600"')}${text(92, y + 54, item[1], 25, '#82776e')}${text(1300, y + 16, item[2], 62, '#C8102E', 'text-anchor="end" font-weight="600"')}${text(1210, y + 55, '元 / 份', 22, '#82776e', 'text-anchor="end"')}<path d="M90 ${y + 89}H1310" stroke="#e5e1dd" stroke-width="2"/>` }).join('')}
  ${text(90, 1730, '加料', 32, '#C8102E', 'font-weight="600"')}${text(90, 1790, '鱼籽 +8元    卤蛋 +3元    藕丁 +4元', 29, '#403b38')}${text(90, 1860, '口味可选：不辣 / 微辣 / 正常辣', 26, '#82776e')}${aiLabel(1400, 1980)}</svg>`
}

function social(index) {
  const configs = [
    { title: ['这碗面', '有点不一样'], sub: '粗面 · 鱼籽 · 拌酱，一口吃到三种口感', foot: '陶仙居鱼籽炸酱面', photo: noodleTop },
    { title: ['颗粒感', '藏不住了'], sub: '鱼籽铺在面上，拌开以后每口都能吃到', foot: '一勺鱼籽，让拌面多一层口感', photo: noodleClose },
    { title: ['拌开', '才算开始'], sub: '从碗底向上翻，让每根粗面都挂上酱', foot: '这一碗，值得多拌十秒', photo: noodleClose },
    { title: ['街坊的', '一顿午饭'], sub: '一碗热面，一点脆藕，几句家常话', foot: '忙碌的中午，也好好吃饭', photo: storefront },
    { title: ['新菜单', '先收藏'], sub: '六种口味，点单不用再纠结', foot: '鱼籽炸酱面 · 藕丁炸酱面 · 牛肉拌面', photo: sideDishes },
    { title: ['明天', '也来吃面'], sub: '如果你刚好路过，进来坐坐', foot: '一间街坊小店，一碗热乎拌面', photo: noodleTop },
  ]
  const c = configs[index - 1]
  const photoHeight = index === 4 ? 650 : 970
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1242" height="1656" viewBox="0 0 1242 1656"><rect width="1242" height="1656" fill="#fff"/>
  ${text(64, 94, '陶仙居 · 武汉街坊面馆', 27, '#C8102E', 'letter-spacing="3"')}
  ${c.title.map((line, i) => text(64, 240 + i * 134, line, 112, i === 0 ? '#242424' : '#C8102E', 'font-weight="700"')).join('')}
  ${text(66, 485, c.sub, 27, '#746d67')}
  ${image(c.photo, 64, 540, 1114, photoHeight)}
  ${text(66, 1570, c.foot, 29, '#413b36')}${aiLabel(1242, 1656)}</svg>`
}

const definitions = [
  { id: 'poster-1', svg: posterOne(), widthMM: 420, heightMM: 594, png: 'poster-1-a2-300dpi.png', pdf: 'poster-1-a2.pdf' },
  { id: 'poster-2', svg: posterTwo(), widthMM: 420, heightMM: 594, png: 'poster-2-a2-300dpi.png', pdf: 'poster-2-a2.pdf' },
  { id: 'menu', svg: menu(), widthMM: 297, heightMM: 420, png: 'menu-a3-300dpi.png', pdf: 'menu-a3.pdf' },
  ...Array.from({ length: 6 }, (_, i) => ({ id: `social-${i + 1}`, svg: social(i + 1), png: `social-${i + 1}-1242x1656.png` })),
]

for (const item of definitions) {
  const svgPath = path.join(out, 'artworks', `${item.id}.svg`)
  await writeFile(svgPath, item.svg.replace('<svg ', '<svg data-aigc="generated-by-AI" '))
  await sharp(Buffer.from(item.svg), { density: 300 }).resize(item.id.startsWith('social') ? 1242 : 1000, item.id.startsWith('social') ? 1656 : undefined, { fit: 'inside' }).png().withMetadata({ exif: { IFD0: { ImageDescription: 'AI生成 / AIGC=generated-by-AI' } } }).toFile(path.join(out, 'artworks', `${item.id}-preview.png`))
  const pixelsWide = item.id.startsWith('social') ? 1242 : Math.round(item.widthMM / 25.4 * 300)
  const pixelsHigh = item.id.startsWith('social') ? 1656 : Math.round(item.heightMM / 25.4 * 300)
  const pngPath = path.join(out, 'exports', item.png)
  await sharp(Buffer.from(item.svg), { density: 300 }).resize(pixelsWide, pixelsHigh).png().withMetadata({ density: 300, exif: { IFD0: { ImageDescription: 'AI生成 / AIGC=generated-by-AI', UserComment: 'AIGC=generated-by-AI' } } }).toFile(pngPath)
  if (item.pdf) {
    const pdf = await PDFDocument.create()
    pdf.setTitle(item.id)
    pdf.setSubject('AI生成 / AIGC=generated-by-AI')
    pdf.setKeywords(['AI生成', 'AIGC'])
    const page = pdf.addPage([item.widthMM / 25.4 * 72, item.heightMM / 25.4 * 72])
    const image = await pdf.embedPng(await sharp(pngPath).png().toBuffer())
    page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() })
    await writeFile(path.join(out, 'exports', item.pdf), await pdf.save())
  }
  console.log(`已生成 ${item.id}`)
}
