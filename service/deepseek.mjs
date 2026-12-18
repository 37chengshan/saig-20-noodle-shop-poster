import { checkPosterCompliance } from '../src/lib/compliance.mjs'

export function getDeepSeekConfig(env = process.env) {
  const baseUrl = (
    env.LLM_BASE_URL ||
    env.LLM_API_BASE ||
    env.OPENAI_API_BASE ||
    'https://amr-link.open-design.ai/v1'
  )
    .trim()
    .replace(/\/v1\/?$|\/+$/, '')
  const apiKey = (env.LLM_API_KEY || env.OPENDESIGN_API_KEY || env.OPENAI_API_KEY || '').trim()
  const model = (env.LLM_MODEL || env.OPENAI_MODEL || 'deepseek-v4.1-flash-eco').trim()
  const isLocalGateway = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(baseUrl)
  return { apiKey, baseUrl, model, configured: Boolean(apiKey || isLocalGateway) }
}

const SYSTEM_PROMPT = `你是「陶仙居鱼籽炸酱面（江汉路店）」的门店视觉策划与小红书文案助手「晴晴」。
请严格按店主需求（含多轮修改指令），创作或修改紧扣输入的视觉文案与小红书发布笔记：
1. 视觉两行大标题（每行 4–7 个汉字，节奏利落，直接印在海报/菜单/图文封面上）
2. 副标题（10–20 字，突出菜品口感或活动信息）
3. 底部门店标语（8–16 字）
4. 小红书发布正文（90–180 字，分段自然，带 4–5 个话题标签，真实街坊口吻）
5. 若目标类型是「门店新菜单（menu）」，需额外输出 menuItems 数组（5–6 道菜，含 name/desc/price）。

绝对红线（严禁触碰，输入中含违规词必须主动改写替代）：
- 严禁出现「最正宗」「最地道」「最好吃」「第一」「全网第一」「武汉第一」「顶级」「绝对」「唯一」「独家秘方」等极限词。
- 严禁出现「养胃」「治胃病」「保健」「增强免疫力」「抗衰老」「美容养颜」等功效医疗词。
- 严禁出现明星同款或他人肖像。

输出格式严格遵守两段结构（不要 Markdown 代码块）：
第一段：单行合法 JSON：
{"titleLine1":"4-7字","titleLine2":"4-7字","subtitle":"10-20字","footer":"8-16字","xhsTitle":"小红书标题","tags":["#陶仙居","#鱼籽炸酱面","#武汉美食"],"menuItems":[{"name":"招牌鱼籽炸酱面","desc":"鱼籽/粗面/炸酱","price":"22"}]}
第二段：单独一行分隔符：
---CAPTION---
第三段：直接输出小红书或门店宣传正文（不要引号包裹）。`

async function* parseSseStream(body) {
  let pending = ''
  for await (const chunk of body.pipeThrough(new TextDecoderStream())) {
    const lines = (pending + chunk).split('\n')
    pending = lines.pop() ?? ''
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const payload = line.slice(5).trim()
      if (payload === '[DONE]') return
      if (!payload) continue
      try {
        yield JSON.parse(payload)
      } catch {
        // ignore partial keepalive
      }
    }
  }
}

function parseMeta(raw) {
  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim()
  const match = cleaned.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    const obj = JSON.parse(match[0])
    return {
      titleLine1: String(obj.titleLine1 || '一碗鱼籽').trim().slice(0, 10),
      titleLine2: String(obj.titleLine2 || '现拌鲜香').trim().slice(0, 10),
      subtitle: String(obj.subtitle || '粗面裹酱 · 现点现拌 · 街坊好味').trim().slice(0, 32),
      footer: String(obj.footer || '陶仙居 · 江汉路街坊面馆').trim().slice(0, 26),
      xhsTitle: String(obj.xhsTitle || '这碗现拌鱼籽炸酱面').trim().slice(0, 32),
      tags: Array.isArray(obj.tags) ? obj.tags.map(String).slice(0, 6) : ['#陶仙居', '#鱼籽炸酱面', '#武汉小店'],
      menuItems: Array.isArray(obj.menuItems)
        ? obj.menuItems
            .slice(0, 7)
            .map((m) => ({
              name: String(m.name || '').slice(0, 16),
              desc: String(m.desc || '').slice(0, 28),
              price: String(m.price || '20').replace(/[^\d.]/g, '') || '20',
            }))
            .filter((m) => m.name)
        : undefined,
    }
  } catch {
    return null
  }
}

export async function streamGeneratePosterCopy(input, emit, signal) {
  const cfg = getDeepSeekConfig()
  if (!cfg.configured) {
    const err = new Error('模型暂不可用，请稍后重试（未配置模型接口密钥）')
    err.status = 503
    throw err
  }

  const startedAt = Date.now()
  const prompt = String(input?.prompt || '').trim()
  const kind = input?.kind === 'social' ? 'social' : input?.kind === 'menu' ? 'menu' : 'poster'
  const photoLabel = String(input?.photoLabel || '招牌鱼籽炸酱面俯拍').trim()
  const previous = input?.previous || null

  if (!prompt) {
    const err = new Error('请输入创作或修改需求')
    err.status = 400
    throw err
  }

  const inputCompliance = checkPosterCompliance(prompt)
  emit('step', {
    id: 'intake',
    label: '合规预检',
    status: 'done',
    detail: inputCompliance.ok ? '通过' : '已拦截',
    elapsedMs: Date.now() - startedAt,
  })

  emit('step', {
    id: 'llm',
    label: '策划文案',
    status: 'running',
    detail: cfg.model,
    elapsedMs: Date.now() - startedAt,
  })

  const kindText =
    kind === 'social'
      ? '小红书竖版图文（1242×1656 px）+ 发布笔记文案'
      : kind === 'menu'
        ? '门店 A3 新菜单（297×420 mm，需提供 5–6 道菜的 menuItems 名称、配料和价格）'
        : '门店 A2 竖版海报（420×594 mm，300dpi 直接打印）'

  const parts = [`成品规格：${kindText}`, `主图素材：${photoLabel}`]
  if (previous) {
    parts.push(`上一版方案：标题「${previous.titleLine1} / ${previous.titleLine2}」，副标题「${previous.subtitle}」，底栏「${previous.footer}」，正文「${String(previous.caption || '').slice(0, 260)}」`)
    parts.push(`本轮修改要求（请严格基于上一版定向修改，不要丢弃已保留的亮点）：${prompt}`)
  } else {
    parts.push(`创作需求：${prompt}`)
  }
  if (!inputCompliance.ok) {
    parts.push(`合规拦截提示：需求中包含 ${inputCompliance.violations.join('、')}，请务必用自然合规的表述替换，严禁在输出中保留禁用词。`)
  }

  const headers = { 'Content-Type': 'application/json' }
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`

  const response = await fetch(`${cfg.baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model,
      stream: true,
      thinking: { type: 'disabled' },
      temperature: 0.45,
      max_tokens: 1100,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: parts.join('\n') },
      ],
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
  })

  if (!response.ok) {
    await response.text().catch(() => '')
    const err = new Error(`模型暂不可用，请稍后重试（上游 ${response.status}）`)
    err.status = response.status
    throw err
  }

  const DELIM = '---CAPTION---'
  let buffer = ''
  let metaEmitted = false
  let meta = null
  let captionAcc = ''
  let actualModel = cfg.model

  for await (const chunk of parseSseStream(response.body)) {
    if (chunk.model) actualModel = String(chunk.model)
    const delta = chunk.choices?.[0]?.delta?.content
    if (!delta) continue

    if (!metaEmitted) {
      buffer += delta
      const idx = buffer.indexOf(DELIM)
      if (idx !== -1) {
        const headerPart = buffer.slice(0, idx)
        const afterPart = buffer.slice(idx + DELIM.length).replace(/^\s+/, '')
        meta = parseMeta(headerPart) || {
          titleLine1: '一碗鱼籽',
          titleLine2: '现拌鲜香',
          subtitle: '粗面裹酱 · 现点现拌 · 江汉路街坊味',
          footer: '陶仙居 · 江汉路街坊面馆',
          xhsTitle: '江汉路这碗现拌鱼籽炸酱面',
          tags: ['#陶仙居', '#鱼籽炸酱面', '#武汉美食'],
        }
        metaEmitted = true
        emit('meta', meta)
        emit('step', {
          id: 'llm',
          label: '策划文案',
          status: 'done',
          detail: meta.titleLine1,
          elapsedMs: Date.now() - startedAt,
        })
        if (afterPart) {
          captionAcc += afterPart
          emit('delta', { text: afterPart })
        }
      }
    } else {
      captionAcc += delta
      emit('delta', { text: delta })
    }
  }

  if (!metaEmitted) {
    meta = parseMeta(buffer) || {
      titleLine1: '一碗鱼籽',
      titleLine2: '现拌鲜香',
      subtitle: '粗面裹酱 · 现点现拌',
      footer: '陶仙居 · 江汉路店',
      xhsTitle: '现拌鱼籽炸酱面',
      tags: ['#陶仙居', '#鱼籽炸酱面'],
    }
    emit('meta', meta)
    captionAcc = buffer.replace(/\{[\s\S]*?\}/, '').replace(DELIM, '').trim()
    if (captionAcc) emit('delta', { text: captionAcc })
  }

  const trimmedCaption = captionAcc.trim()
  if (!trimmedCaption) {
    const err = new Error('模型暂不可用，请稍后重试（空响应）')
    err.status = 502
    throw err
  }
  const fullText = `${meta.titleLine1} ${meta.titleLine2} ${meta.subtitle} ${meta.footer} ${meta.xhsTitle} ${trimmedCaption}`
  const compliance = checkPosterCompliance(fullText)

  return {
    meta,
    caption: trimmedCaption,
    compliance,
    inputCompliance,
    model: actualModel,
    elapsedMs: Date.now() - startedAt,
  }
}
