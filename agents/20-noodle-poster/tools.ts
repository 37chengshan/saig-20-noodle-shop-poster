import { z } from 'zod'

export const label = '海报文案'

const postEntrySchema = z.union([
  z.string(),
  z.object({
    title: z.string().optional(),
    headline: z.string().optional(),
    body: z.string().optional(),
    content: z.string().optional(),
    caption: z.string().optional(),
    text: z.string().optional(),
  }),
])

const dishEntrySchema = z.union([
  z.string(),
  z.object({
    name: z.string().optional(),
    title: z.string().optional(),
    price: z.union([z.string(), z.number()]).optional(),
    note: z.string().optional(),
    spec: z.string().optional(),
  }),
])

export const schema = z.object({
  title: z.string().max(80).optional().describe('海报主标题（直接写印在海报上的核心画面感主标题，勿加“草稿”字样）'),
  headline: z.string().max(80).optional().describe('海报主标题别名（同 title）'),
  mainTitle: z.string().max(80).optional().describe('海报主标题别名（同 title）'),
  subtitle: z.string().max(120).optional().describe('海报副标题与配料卖点行，如 手工碱面 · 现炒淡水鱼籽五花肉酱 · 黄瓜丝'),
  subhead: z.string().max(120).optional().describe('副标题别名（同 subtitle）'),
  price: z.union([z.string().max(80), z.number()]).optional().describe('海报价格标示，如 招牌 18 元/份 · 双倍鱼籽 24 元/份'),
  priceText: z.string().max(80).optional().describe('价格文案别名（同 price）'),
  size: z.string().max(80).optional().describe('印前尺寸规格，如 A2 · 420 × 594 mm（含3mm出血）'),
  format: z.string().max(80).optional().describe('尺寸版式别名（同 size）'),
  style: z.string().max(80).optional().describe('海报视觉风格，如 老汉口街坊烟火气 · 纯白底配炸酱红'),
  tags: z.union([z.array(z.string().max(32)).max(8), z.string().max(120)]).optional().describe('工艺与贴心标签列表'),
  highlights: z.union([z.array(z.string().max(32)).max(8), z.string().max(120)]).optional().describe('核心卖点标签别名'),
  items: z.array(dishEntrySchema).max(8).optional().describe('海报关联菜品与价格明细'),
  dishes: z.array(dishEntrySchema).max(8).optional().describe('菜品列表别名（同 items）'),
  cta: z.string().max(100).optional().describe('到店堂食、扫码点单或外带提示语'),
  posts: z.array(postEntrySchema).min(1).max(8).optional().describe('6 条街坊朋友圈/小红书多角度图文文案'),
  socialPosts: z.array(postEntrySchema).min(1).max(8).optional().describe('社交图文列表别名（同 posts）'),
})

function firstStr(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === 'number' && Number.isFinite(v)) return `${v} 元/份`
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return undefined
}

function cleanHeadline(raw?: string): string | undefined {
  if (!raw) return undefined
  let s = raw
    .trim()
    .replace(/[（(]\s*(?:文字)?草稿\s*[)）]$/u, '')
    .trim()
  if (/海报与(?:街坊)?图文$/u.test(s)) {
    s = s.replace(/^陶仙居\s*[·｜|-]\s*/u, '').replace(/海报与(?:街坊)?图文$/u, '').trim()
  }
  return s.slice(0, 40) || undefined
}

function toTagList(val: unknown): string[] | undefined {
  if (!val) return undefined
  const arr = Array.isArray(val)
    ? val.map((x) => String(x ?? '').trim())
    : String(val)
        .split(/[·、，,/|；;]+/)
        .map((x) => x.trim())
  const filtered = [...new Set(arr.filter(Boolean))].map((x) => x.slice(0, 28)).slice(0, 6)
  return filtered.length ? filtered : undefined
}

function toItemList(val: unknown): string[] | undefined {
  if (!Array.isArray(val) || !val.length) return undefined
  const out = val
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim()
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>
        const name = firstStr(rec.name, rec.title) || ''
        const pr =
          typeof rec.price === 'number'
            ? `${rec.price}元`
            : typeof rec.price === 'string'
              ? rec.price.trim()
              : ''
        const note = firstStr(rec.spec, rec.note) || ''
        return [name, pr, note].filter(Boolean).join(' ')
      }
      return ''
    })
    .filter(Boolean)
    .map((s) => s.slice(0, 48))
    .slice(0, 8)
  return out.length ? out : undefined
}

const MAX_SOCIAL_POSTS = 6

function toPostList(val: unknown, prevPosts?: unknown): string[] | undefined {
  if (!Array.isArray(val) || !val.length) return undefined
  const parsed = val
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim()
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>
        const head = firstStr(rec.title, rec.headline)
        const body = firstStr(rec.body, rec.content, rec.caption, rec.text)
        if (head && body) return `《${head.replace(/^[《【]|[》】]$/g, '')}》${body}`
        return head || body || ''
      }
      return ''
    })
    .filter(Boolean)
  if (!parsed.length) return undefined
  const base = Array.isArray(prevPosts) ? prevPosts.map((x) => String(x || '')) : []
  const count = Math.min(MAX_SOCIAL_POSTS, Math.max(parsed.length, base.length))
  const merged: string[] = []
  for (let i = 0; i < count; i++) {
    merged.push(parsed[i] ?? base[i] ?? '')
  }
  return merged.filter(Boolean)
}

/** 将本轮提供的标题、菜品和图文整理为局部更新，未改的图文沿用上版。 */
export function normalize(raw: Record<string, unknown> = {}, prev: Record<string, unknown> = {}) {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const old = (prev && typeof prev === 'object' ? prev : {}) as Record<string, unknown>
  const out: Record<string, unknown> = {}

  const title = cleanHeadline(
    firstStr(src.headline, src.mainTitle, src['posterTitle'], src['主标题'], src.title, src['标题']),
  )
  if (title) out.title = title

  const subtitle = firstStr(src.subtitle, src.subhead, src['subTitle'], src['tagline'], src['副标题'])
  if (subtitle) out.subtitle = subtitle.slice(0, 100)

  const price = firstStr(src.price, src.priceText, src['pricing'], src['价格'])
  if (price) out.price = price.slice(0, 72)

  const size = firstStr(src.size, src.format, src['spec'], src['尺寸'], src['规格'])
  if (size) out.size = size.slice(0, 72)

  const style = firstStr(src.style, src['theme'], src['风格'])
  if (style) out.style = style.slice(0, 72)

  const cta = firstStr(src.cta, src['footer'], src['buyNote'], src['购买方式'])
  if (cta) out.cta = cta.slice(0, 90)

  const tags = toTagList(
    src.tags ?? src['craftTags'] ?? src.highlights ?? src['sellingPoints'] ?? src['卖点'] ?? src['工艺标签'],
  )
  if (tags) out.tags = tags

  const items = toItemList(src.items ?? src.dishes ?? src['menuItems'] ?? src['菜品'])
  if (items) out.items = items

  const posts = toPostList(
    src.posts ?? src.socialPosts ?? src['moments'] ?? src['copyList'] ?? src['文案'],
    old.posts,
  )
  if (posts) out.posts = posts

  return out
}

export const instruction =
  '实时更新右侧陶仙居海报视觉预览与 6 条街坊/社交图文画布：传入实际印上海报的主标题 title（如“一勺现炒鱼籽酱，拌开老汉口热乎面”，切勿填入“草稿”标题）、副标题 subtitle、价格标示 price（如“招牌 18 元/份 · 双倍鱼籽 24 元/份”）、规格尺寸 size、工艺与贴心标签 tags、关联菜品 items、购买说明 cta 以及 6 条多角度街坊文案 posts。'
