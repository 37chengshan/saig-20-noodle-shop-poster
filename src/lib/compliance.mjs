const EXTREME_WORDS = [
  '最正宗',
  '最地道',
  '最好吃',
  '全网第一',
  '武汉第一',
  '第一名',
  '天下第一',
  '顶级',
  '极致',
  '绝对',
  '唯一',
  '独家秘方',
  '国家级',
]

const EFFICACY_WORDS = [
  '养胃',
  '治胃病',
  '暖胃治病',
  '保健',
  '食疗功效',
  '降血压',
  '降血脂',
  '抗癌',
  '抗衰老',
  '增强免疫力',
  '美容养颜',
  '延年益寿',
]

const PORTRAIT_RISK_WORDS = ['明星同款', '影帝推荐', '某某代言', '偷拍']

export function checkPosterCompliance(text) {
  const raw = String(text || '')
  const violations = []
  for (const w of EXTREME_WORDS) {
    if (raw.includes(w)) violations.push(`极限词「${w}」`)
  }
  for (const w of EFFICACY_WORDS) {
    if (raw.includes(w)) violations.push(`功效说法「${w}」`)
  }
  for (const w of PORTRAIT_RISK_WORDS) {
    if (raw.includes(w)) violations.push(`肖像或侵权风险「${w}」`)
  }
  return {
    ok: violations.length === 0,
    violations,
  }
}

export function sanitizePosterCopy(text) {
  let out = String(text || '')
  const replacements = [
    [/最正宗/g, '地道家常'],
    [/最地道/g, '家常风味'],
    [/最好吃/g, '人气招牌'],
    [/全网第一|武汉第一|天下第一|第一名/g, '街坊常点'],
    [/养胃|暖胃治病|治胃病/g, '热乎暖心'],
    [/顶级|独家秘方/g, '用心现拌'],
  ]
  for (const [pattern, rep] of replacements) {
    out = out.replace(pattern, rep)
  }
  return out
}
