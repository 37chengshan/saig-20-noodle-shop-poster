import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  ChevronDown,
  CircleCheck,
  CircleX,
  Clock,
  Copy,
  Download,
  FileImage,
  FilePlus,
  Grid,
  Image,
  Layers,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Store,
  Trash,
  TriangleAlert,
} from 'kubai-icons-react'
import { checkPosterCompliance } from './lib/compliance.mjs'

export type AssetKind = 'poster' | 'menu' | 'social'
export type RightTab = 'preview' | 'shop' | 'spec'

export interface StepItem {
  id: string
  label: string
  status: 'running' | 'done' | 'error'
  detail: string
  elapsedMs: number
}

export interface MenuDish {
  name: string
  desc: string
  price: string
}

export interface CreativeVersion {
  id: string
  instruction: string
  titleLine1: string
  titleLine2: string
  subtitle: string
  footer: string
  caption: string
  image: string
  png: string
  pdf?: string
  svg?: string
  time: string
}

export interface CreativeAsset {
  id: string
  kind: AssetKind
  title: string
  titleLine1: string
  titleLine2: string
  subtitle: string
  footer: string
  size: string
  image: string
  png: string
  pdf?: string
  svg?: string
  caption: string
  xhsTitle?: string
  menuItems?: MenuDish[]
  photoKey: string
  photoPreviewUrl: string
  promptUsed: string
  time: string
  model?: string
  steps?: StepItem[]
  versions: CreativeVersion[]
}

const BUILTIN_PHOTOS = [
  { value: 'noodle-top', label: '鱼籽俯拍', url: '/media/noodle-top.webp' },
  { value: 'noodle-close', label: '挑面近景', url: '/media/noodle-close.webp' },
  { value: 'store-front', label: '江汉路门店', url: '/media/store-front.webp' },
  { value: 'side-dishes', label: '三碟小食', url: '/media/side-dishes.webp' },
]

const KIND_OPTIONS: { value: AssetKind; label: string }[] = [
  { value: 'poster', label: 'A2 海报' },
  { value: 'menu', label: 'A3 菜单' },
  { value: 'social', label: '小红书 3:4' },
]

const SAMPLE_PROMPT = '冬季新品酸豆角鱼籽炸酱面，突出午市现拌与鱼籽脆感，门店价22元'

function formatSec(ms?: number) {
  if (!ms || ms <= 0) return '0.1s'
  return `${Math.max(0.1, ms / 1000).toFixed(1)}s`
}

function nowTimeStr() {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
}

function Mascot({ state }: { state: 'idle' | 'thinking' | 'working' | 'success' }) {
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const canAlphaWebm =
    typeof document !== 'undefined' &&
    document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '' &&
    !/^((?!chrome|android).)*safari/i.test(navigator.userAgent)

  if (prefersReduced || !canAlphaWebm) {
    return <img className="mascot-media" src="/mascot/idle.webp" alt="晴晴" width={46} height={46} />
  }
  return (
    <video
      key={state}
      className="mascot-media"
      autoPlay
      muted
      loop={state !== 'success'}
      playsInline
      poster="/mascot/idle.webp"
      width={46}
      height={46}
      aria-label="晴晴"
    >
      <source src={`/mascot/${state}.webm`} type="video/webm" />
    </video>
  )
}

function DropMenu({
  label,
  value,
  options,
  onChange,
  align = 'left',
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  align?: 'left' | 'right'
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const current = options.find((item) => item.value === value)?.label || label
  return (
    <div
      className="drop-wrap"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        type="button"
        className="drop-trigger"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{current}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className={`drop-menu ${align === 'right' ? 'align-right' : ''}`} id={id} role="listbox" aria-label={label}>
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={value === opt.value}
              className={value === opt.value ? 'selected' : ''}
              onClick={() => {
                onChange(opt.value)
                setOpen(false)
              }}
            >
              <span>{opt.label}</span>
              {value === opt.value && <CircleCheck size={12} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function MobileShopSkeleton({ activeAsset }: { activeAsset: CreativeAsset | null }) {
  const [orderTab, setOrderTab] = useState<'pickup' | 'delivery'>('pickup')
  const [bottomTab, setBottomTab] = useState<'home' | 'menu' | 'orders' | 'me'>('home')

  const heroSrc = activeAsset?.photoPreviewUrl || '/media/noodle-top.webp'
  const heroTitle = activeAsset ? `${activeAsset.titleLine1} · ${activeAsset.titleLine2}` : '一碗鱼籽 · 现拌鲜香'
  const heroSub = activeAsset?.subtitle || '粗面裹酱 · 现点现拌'

  return (
    <div className="phone-shell" aria-label="手机店铺预览">
      <div className="phone-header">
        <span className="phone-logo">
          <Store size={14} />
        </span>
        <b>陶仙居</b>
        <span className="phone-branch">江汉路店</span>
        <span className="phone-open">营业中</span>
      </div>

      <div className="phone-hero">
        <img src={heroSrc} alt="门店主图，AI生成" />
        <span className="phone-ai-tag">AI生成</span>
        <div className="phone-hero-scrim">
          <strong>{heroTitle}</strong>
          <span>{heroSub}</span>
        </div>
      </div>

      <div className="phone-order-grid">
        <button
          type="button"
          className={`phone-mode-card ${orderTab === 'pickup' ? 'active' : ''}`}
          onClick={() => setOrderTab('pickup')}
        >
          <Store size={15} className="ico-brand" />
          <div>
            <b>到店自取</b>
            <small>免排队</small>
          </div>
        </button>
        <button
          type="button"
          className={`phone-mode-card ${orderTab === 'delivery' ? 'active' : ''}`}
          onClick={() => setOrderTab('delivery')}
        >
          <ArrowRight size={15} className="ico-brand" />
          <div>
            <b>外卖到家</b>
            <small>汤面分装</small>
          </div>
        </button>
      </div>

      <div className="phone-goods">
        <div className="phone-good-card">
          <div className="phone-good-img">
            <img src="/media/noodle-close.webp" alt="招牌鱼籽炸酱面，AI生成" />
            <span>AI生成</span>
          </div>
          <b>招牌鱼籽炸酱面</b>
          <div className="phone-good-price">
            <span>¥22</span>
            <button type="button" className="stamp mini" onClick={() => setBottomTab('menu')}>
              点单
            </button>
          </div>
        </div>
        <div className="phone-good-card">
          <div className="phone-good-img">
            <img src="/media/side-dishes.webp" alt="三碟小食，AI生成" />
            <span>AI生成</span>
          </div>
          <b>三碟小食拼盘</b>
          <div className="phone-good-price">
            <span>¥12</span>
            <button type="button" className="stamp mini" onClick={() => setBottomTab('menu')}>
              点单
            </button>
          </div>
        </div>
      </div>

      <nav className="phone-tabbar" aria-label="店铺底栏">
        <button type="button" className={bottomTab === 'home' ? 'active' : ''} onClick={() => setBottomTab('home')}>
          <Store size={14} />
          <span>首页</span>
        </button>
        <button type="button" className={bottomTab === 'menu' ? 'active' : ''} onClick={() => setBottomTab('menu')}>
          <Grid size={14} />
          <span>点单</span>
        </button>
        <button type="button" className={bottomTab === 'orders' ? 'active' : ''} onClick={() => setBottomTab('orders')}>
          <BookOpen size={14} />
          <span>订单</span>
        </button>
        <button type="button" className={bottomTab === 'me' ? 'active' : ''} onClick={() => setBottomTab('me')}>
          <MessageSquare size={14} />
          <span>我的</span>
        </button>
      </nav>
    </div>
  )
}

export function Studio() {
  const [assets, setAssets] = useState<CreativeAsset[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sideFilter, setSideFilter] = useState<'all' | AssetKind>('all')
  const [rightTab, setRightTab] = useState<RightTab>('preview')
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false)

  // Composer state
  const [promptInput, setPromptInput] = useState('')
  const [targetKind, setTargetKind] = useState<AssetKind>('poster')
  const [photoKey, setPhotoKey] = useState<string>('noodle-top')
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('/media/noodle-top.webp')
  const [streaming, setStreaming] = useState(false)
  const [rerendering, setRerendering] = useState(false)
  const [mascotState, setMascotState] = useState<'idle' | 'thinking' | 'working' | 'success'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null)
  const [statusTag, setStatusTag] = useState('')
  const [health, setHealth] = useState<{ configured: boolean; model: string }>({
    configured: true,
    model: 'deepseek-chat',
  })

  const abortRef = useRef<AbortController | null>(null)
  const composerRef = useRef<HTMLTextAreaElement | null>(null)
  const saveTimerRef = useRef<number | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([
      fetch('/api/health').then((r) => r.json()).catch(() => ({ configured: false, model: 'deepseek-chat' })),
      fetch('/api/store').then((r) => r.json()).catch(() => ({ assets: [] })),
    ]).then(([h, store]) => {
      if (!alive) return
      setHealth({ configured: Boolean(h.configured), model: String(h.model || 'deepseek-chat') })
      const list = Array.isArray(store.assets) ? (store.assets as CreativeAsset[]) : []
      setAssets(list)
      if (list.length > 0) setSelectedId(list[0].id)
      setLoaded(true)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      fetch('/api/store', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assets }),
      }).catch(() => {})
    }, 180)
  }, [assets, loaded])

  const selected = useMemo(
    () => (selectedId ? assets.find((a) => a.id === selectedId) || null : null),
    [assets, selectedId]
  )

  const counts = useMemo(
    () => ({
      all: assets.length,
      poster: assets.filter((a) => a.kind === 'poster').length,
      menu: assets.filter((a) => a.kind === 'menu').length,
      social: assets.filter((a) => a.kind === 'social').length,
    }),
    [assets]
  )

  const filteredHistory = useMemo(
    () => (sideFilter === 'all' ? assets : assets.filter((a) => a.kind === sideFilter)),
    [assets, sideFilter]
  )

  const complianceCheck = useMemo(() => {
    if (!selected) return { ok: true, violations: [] }
    return checkPosterCompliance(
      `${selected.titleLine1} ${selected.titleLine2} ${selected.subtitle} ${selected.footer} ${selected.caption}`
    )
  }, [selected])

  const updateSelected = useCallback(
    (patch: Partial<CreativeAsset>) => {
      if (!selectedId) return
      setAssets((prev) => prev.map((item) => (item.id === selectedId ? { ...item, ...patch } : item)))
    },
    [selectedId]
  )

  const handleNewWork = () => {
    if (streaming) abortRef.current?.abort()
    setSelectedId(null)
    setErrorMsg('')
    setStatusTag('')
    setPromptInput('')
    setRightTab('preview')
    composerRef.current?.focus()
  }

  const handleDeleteAsset = (id: string) => {
    setAssets((prev) => {
      const next = prev.filter((a) => a.id !== id)
      if (selectedId === id) setSelectedId(next[0]?.id || null)
      return next
    })
  }

  const handleUploadPhoto = async (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const res = await fetch('/api/posters/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl: String(reader.result || '') }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || '上传失败')
        setPhotoKey(data.photoKey)
        setPhotoPreviewUrl(data.previewUrl)
        if (selected) {
          updateSelected({ photoKey: data.photoKey, photoPreviewUrl: data.previewUrl })
        }
        setStatusTag('实拍图已上传')
      } catch (err) {
        setErrorMsg((err as Error).message || '图片上传失败')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleGenerate = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? promptInput).trim()
    if (!prompt || streaming) return

    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setErrorMsg('')
    setLastFailedPrompt(null)
    setStatusTag('')
    setStreaming(true)
    setMascotState('thinking')

    const isFollowUp = Boolean(selected)
    const activeId = selected ? selected.id : `work-${Date.now()}`
    const kindToUse: AssetKind = selected ? selected.kind : targetKind
    const pKey = selected ? selected.photoKey : photoKey
    const pUrl = selected ? selected.photoPreviewUrl : photoPreviewUrl
    const photoLabel = BUILTIN_PHOTOS.find((p) => p.value === pKey)?.label || '门店实拍图'

    if (!isFollowUp) {
      const fresh: CreativeAsset = {
        id: activeId,
        kind: kindToUse,
        title: '生成中…',
        titleLine1: '',
        titleLine2: '',
        subtitle: '',
        footer: '',
        size: kindToUse === 'social' ? '1242×1656' : kindToUse === 'menu' ? 'A3 · 300dpi' : 'A2 · 300dpi',
        image: pUrl,
        png: pUrl,
        caption: '',
        photoKey: pKey,
        photoPreviewUrl: pUrl,
        promptUsed: prompt,
        time: nowTimeStr(),
        steps: [{ id: 'intake', label: '合规预检', status: 'running', detail: '', elapsedMs: 0 }],
        versions: [],
      }
      setAssets((prev) => [fresh, ...prev])
      setSelectedId(activeId)
      setRightTab('preview')
    } else {
      setAssets((prev) =>
        prev.map((a) =>
          a.id === activeId
            ? {
                ...a,
                caption: '',
                steps: [{ id: 'intake', label: '合规预检', status: 'running', detail: '', elapsedMs: 0 }],
              }
            : a
        )
      )
    }

    const previousSnapshot = selected
      ? {
          titleLine1: selected.titleLine1,
          titleLine2: selected.titleLine2,
          subtitle: selected.subtitle,
          footer: selected.footer,
          caption: selected.caption,
        }
      : null

    setPromptInput('')

    try {
      const response = await fetch('/api/posters/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          kind: kindToUse,
          photoKey: pKey,
          photoLabel,
          previous: previousSnapshot,
        }),
        signal: controller.signal,
      })

      if (!response.ok || !response.body) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || `HTTP ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let pending = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = (pending + decoder.decode(value, { stream: true })).split('\n')
        pending = lines.pop() ?? ''

        for (const rawLine of lines) {
          const line = rawLine.trim()
          if (!line.startsWith('data:')) continue
          const payloadStr = line.slice(5).trim()
          if (!payloadStr) continue
          let ev: Record<string, unknown>
          try {
            ev = JSON.parse(payloadStr)
          } catch {
            continue
          }

          if (ev.type === 'step') {
            const stepItem: StepItem = {
              id: String(ev.id),
              label: String(ev.label),
              status: (ev.status as StepItem['status']) || 'done',
              detail: String(ev.detail || ''),
              elapsedMs: Number(ev.elapsedMs || 0),
            }
            setAssets((prev) =>
              prev.map((a) => {
                if (a.id !== activeId) return a
                const list = [...(a.steps || [])]
                const idx = list.findIndex((s) => s.id === stepItem.id)
                if (idx >= 0) list[idx] = stepItem
                else list.push(stepItem)
                return { ...a, steps: list }
              })
            )
          } else if (ev.type === 'meta') {
            setMascotState('working')
            setAssets((prev) =>
              prev.map((a) =>
                a.id !== activeId
                  ? a
                  : {
                      ...a,
                      title: `${String(ev.titleLine1 || '')} · ${String(ev.titleLine2 || '')}`.trim(),
                      titleLine1: String(ev.titleLine1 || ''),
                      titleLine2: String(ev.titleLine2 || ''),
                      subtitle: String(ev.subtitle || ''),
                      footer: String(ev.footer || ''),
                      xhsTitle: String(ev.xhsTitle || ''),
                      menuItems: Array.isArray(ev.menuItems) ? (ev.menuItems as MenuDish[]) : a.menuItems,
                    }
              )
            )
          } else if (ev.type === 'delta') {
            const deltaText = String(ev.text || '')
            setAssets((prev) =>
              prev.map((a) => (a.id === activeId ? { ...a, caption: a.caption + deltaText } : a))
            )
          } else if (ev.type === 'done') {
            const art = ev.artwork as { size: string; image: string; png: string; pdf?: string; svg?: string }
            const meta = ev.meta as {
              titleLine1: string
              titleLine2: string
              subtitle: string
              footer: string
              xhsTitle?: string
              menuItems?: MenuDish[]
            }
            const finalCaption = String(ev.caption || '')
            setAssets((prev) =>
              prev.map((a) => {
                if (a.id !== activeId) return a
                const ver: CreativeVersion = {
                  id: `ver-${Date.now()}`,
                  instruction: isFollowUp ? prompt.slice(0, 12) : '初次生成',
                  titleLine1: meta.titleLine1,
                  titleLine2: meta.titleLine2,
                  subtitle: meta.subtitle,
                  footer: meta.footer,
                  caption: finalCaption,
                  image: art.image,
                  png: art.png,
                  pdf: art.pdf,
                  svg: art.svg,
                  time: nowTimeStr(),
                }
                return {
                  ...a,
                  title: `${meta.titleLine1} · ${meta.titleLine2}`,
                  titleLine1: meta.titleLine1,
                  titleLine2: meta.titleLine2,
                  subtitle: meta.subtitle,
                  footer: meta.footer,
                  xhsTitle: meta.xhsTitle || a.xhsTitle,
                  menuItems: meta.menuItems || a.menuItems,
                  caption: finalCaption,
                  size: art.size,
                  image: art.image,
                  png: art.png,
                  pdf: art.pdf,
                  svg: art.svg,
                  model: String(ev.model || health.model),
                  versions: [...a.versions, ver],
                }
              })
            )
            setMascotState('success')
            setStatusTag('成品已渲染')
            setTimeout(() => setMascotState('idle'), 1200)
          } else if (ev.type === 'error') {
            throw new Error(String(ev.message || '生成失败'))
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const msg = (err as Error).message || ''
        setErrorMsg(msg.includes('模型暂不可用') ? msg : '模型暂不可用，请稍后重试')
        setLastFailedPrompt(prompt)
        setMascotState('idle')
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }

  const handleRerender = async () => {
    if (!selected || rerendering) return
    if (!complianceCheck.ok) {
      setErrorMsg(complianceCheck.violations.join(' · '))
      return
    }
    setRerendering(true)
    setErrorMsg('')
    try {
      const response = await fetch('/api/posters/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: selected.kind,
          photoKey: selected.photoKey,
          titleLine1: selected.titleLine1,
          titleLine2: selected.titleLine2,
          subtitle: selected.subtitle,
          footer: selected.footer,
          menuItems: selected.menuItems,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || '出图失败')
      updateSelected({
        title: `${selected.titleLine1} · ${selected.titleLine2}`,
        image: data.artwork.image,
        png: data.artwork.png,
        pdf: data.artwork.pdf,
        svg: data.artwork.svg,
        size: data.artwork.size,
      })
      setStatusTag('已重新出图')
    } catch (err) {
      setErrorMsg((err as Error).message || '出图失败')
    } finally {
      setRerendering(false)
    }
  }

  const handleCopyCaption = async () => {
    if (!selected?.caption) return
    try {
      await navigator.clipboard.writeText(
        selected.xhsTitle ? `${selected.xhsTitle}\n\n${selected.caption}` : selected.caption
      )
      setStatusTag('已复制')
    } catch {
      setErrorMsg('复制失败')
    }
  }

  const handleDownloadCaptionTxt = () => {
    if (!selected?.caption) return
    const text = selected.xhsTitle ? `${selected.xhsTitle}\n\n${selected.caption}\n` : `${selected.caption}\n`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selected.titleLine1 || 'taoxianju'}-文案.txt`
    a.click()
    URL.revokeObjectURL(url)
    setStatusTag('文案已下载')
  }

  return (
    <div className="app">
      {/* Left Sidebar */}
      <aside className="side" aria-label="创作导航">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Store size={15} />
          </span>
          <div className="brand-copy">
            <b>陶仙居 · 海报工坊</b>
            <small>江汉路店</small>
          </div>
        </div>

        <button type="button" className="nav-new" onClick={handleNewWork}>
          <FilePlus size={14} />
          <span>新创作</span>
        </button>

        <div className="group">规格</div>
        <button
          type="button"
          className={`nav ${sideFilter === 'all' ? 'active' : ''}`}
          onClick={() => setSideFilter('all')}
        >
          <Layers size={14} className="ico-brand" />
          <span>全部作品</span>
          <span className="nav-count">{counts.all}</span>
        </button>
        <button
          type="button"
          className={`nav ${sideFilter === 'poster' ? 'active' : ''}`}
          onClick={() => {
            setSideFilter('poster')
            setTargetKind('poster')
          }}
        >
          <Image size={14} className="ico-brand" />
          <span>A2 海报</span>
          <span className="nav-count">{counts.poster}</span>
        </button>
        <button
          type="button"
          className={`nav ${sideFilter === 'menu' ? 'active' : ''}`}
          onClick={() => {
            setSideFilter('menu')
            setTargetKind('menu')
          }}
        >
          <Grid size={14} className="ico-warn" />
          <span>A3 菜单</span>
          <span className="nav-count">{counts.menu}</span>
        </button>
        <button
          type="button"
          className={`nav ${sideFilter === 'social' ? 'active' : ''}`}
          onClick={() => {
            setSideFilter('social')
            setTargetKind('social')
          }}
        >
          <BookOpen size={14} className="ico-ok" />
          <span>小红书图文</span>
          <span className="nav-count">{counts.social}</span>
        </button>

        <div className="group">历史作品</div>
        <div className="history-list">
          {filteredHistory.length === 0 ? (
            <div className="side-empty">暂无作品</div>
          ) : (
            filteredHistory.map((item) => (
              <div key={item.id} className={`history-row ${item.id === selected?.id ? 'current' : ''}`}>
                <button
                  type="button"
                  className="history-btn"
                  onClick={() => {
                    setSelectedId(item.id)
                    setRightTab('preview')
                    setErrorMsg('')
                    setStatusTag('')
                  }}
                >
                  <img className="hist-mini" src={item.image} alt="" />
                  <span className="history-label">{item.title}</span>
                </button>
                <button
                  type="button"
                  className="history-del"
                  aria-label="删除作品"
                  onClick={() => handleDeleteAsset(item.id)}
                >
                  <Trash size={12} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="foot">
          <img className="store-thumb" src="/media/store-front.webp" alt="陶仙居门头，AI生成" width={28} height={28} />
          <div className="foot-copy">
            <span>陶仙居</span>
            <small>印刷出图工作台</small>
          </div>
        </div>
      </aside>

      {/* Center White Column */}
      <main className="main">
        <header className="top">
          <Image size={15} className="ico-brand" />
          <h1 className="top-title">{selected ? selected.title : '新海报与图文'}</h1>
          {selected && <span className="pill">{selected.size}</span>}
          <div className="top-right">
            <span className={`live-chip ${health.configured ? 'on' : 'off'}`}>
              {health.configured ? health.model : '模型未配置'}
            </span>
            <button type="button" className="mobile-drawer-btn" onClick={() => setMobilePreviewOpen(true)}>
              预览
            </button>
          </div>
        </header>

        <div className="chat">
          <div className="thread">
            {!selected ? (
              /* Blank Start Visual Stage — 0 sentences! */
              <div className="blank-stage">
                <Mascot state={mascotState} />
                <h2>门店海报 · 菜单 · 图文</h2>
                <div className="format-cards">
                  {KIND_OPTIONS.map((k) => (
                    <button
                      key={k.value}
                      type="button"
                      className={`format-card ${targetKind === k.value ? 'active' : ''}`}
                      onClick={() => setTargetKind(k.value)}
                    >
                      <b>{k.label}</b>
                      <small>{k.value === 'poster' ? '420×594mm' : k.value === 'menu' ? '297×420mm' : '1242×1656'}</small>
                    </button>
                  ))}
                </div>
                <div className="photo-picker-grid">
                  {BUILTIN_PHOTOS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      className={`photo-tile ${photoKey === p.value ? 'active' : ''}`}
                      onClick={() => {
                        setPhotoKey(p.value)
                        setPhotoPreviewUrl(p.url)
                      }}
                    >
                      <img src={p.url} alt={`${p.label}，AI生成`} />
                      <span>{p.label}</span>
                      <i className="tile-ai">AI生成</i>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="host">
                  <Mascot state={mascotState} />
                  <div className="host-copy">
                    <b>晴晴</b>
                    <small className={streaming ? 'busy' : ''}>{streaming ? '实时创作中' : '就绪'}</small>
                  </div>
                  <div className="host-badges">
                    <span>
                      <ShieldCheck size={12} className="ico-ok" />
                      零极限词
                    </span>
                    <span>
                      <CircleCheck size={12} className="ico-ok" />
                      AI标识
                    </span>
                  </div>
                </div>

                <div className="user-bubble-wrap">
                  <div className="user-bubble">{selected.promptUsed}</div>
                </div>

                {selected.steps && selected.steps.length > 0 && (
                  <div className="step-strip">
                    {selected.steps.map((st) => (
                      <span key={st.id} className="step-pill">
                        {st.status === 'running' ? (
                          <Clock size={11} className="ico-brand spin-soft" />
                        ) : (
                          <CircleCheck size={11} className="ico-ok" />
                        )}
                        <b>{st.label}</b>
                        <small>{formatSec(st.elapsedMs)}</small>
                      </span>
                    ))}
                  </div>
                )}

                {selected.versions.length > 1 && (
                  <div className="turn-bar" aria-label="版本切换">
                    {selected.versions.map((ver, idx) => (
                      <button
                        key={ver.id}
                        type="button"
                        className={`turn-chip ${selected.image === ver.image ? 'active' : ''}`}
                        onClick={() =>
                          updateSelected({
                            title: `${ver.titleLine1} · ${ver.titleLine2}`,
                            titleLine1: ver.titleLine1,
                            titleLine2: ver.titleLine2,
                            subtitle: ver.subtitle,
                            footer: ver.footer,
                            caption: ver.caption,
                            image: ver.image,
                            png: ver.png,
                            pdf: ver.pdf,
                            svg: ver.svg,
                          })
                        }
                      >
                        <b>v{idx + 1}</b>
                        <span>{ver.instruction}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="editor-card" aria-live="polite">
                  <div className="field-row">
                    <label>
                      <span>主标题一</span>
                      <input
                        type="text"
                        value={selected.titleLine1}
                        maxLength={12}
                        onChange={(e) => updateSelected({ titleLine1: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>主标题二</span>
                      <input
                        type="text"
                        value={selected.titleLine2}
                        maxLength={12}
                        onChange={(e) => updateSelected({ titleLine2: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="field-row">
                    <label>
                      <span>副标题</span>
                      <input
                        type="text"
                        value={selected.subtitle}
                        maxLength={36}
                        onChange={(e) => updateSelected({ subtitle: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>底部标语</span>
                      <input
                        type="text"
                        value={selected.footer}
                        maxLength={28}
                        onChange={(e) => updateSelected({ footer: e.target.value })}
                      />
                    </label>
                  </div>

                  <div className="field-toolbar">
                    <DropMenu
                      label="切换主图"
                      value={selected.photoKey}
                      options={BUILTIN_PHOTOS.map((p) => ({ value: p.value, label: p.label }))}
                      onChange={(v) => {
                        const hit = BUILTIN_PHOTOS.find((p) => p.value === v)
                        updateSelected({ photoKey: v, photoPreviewUrl: hit?.url || selected.photoPreviewUrl })
                      }}
                    />
                    <button
                      type="button"
                      className="stamp compact"
                      disabled={rerendering || streaming || !complianceCheck.ok}
                      onClick={() => void handleRerender()}
                    >
                      <RotateCcw size={12} />
                      <span>{rerendering ? '渲染中…' : '重新出图'}</span>
                    </button>
                  </div>

                  <div className="caption-box">
                    <div className="caption-head">
                      <b>发布文案</b>
                      {selected.model && <span className="pill">{selected.model}</span>}
                      {selected.xhsTitle && <span className="xhs-title-tag">{selected.xhsTitle}</span>}
                    </div>
                    <textarea
                      aria-label="发布文案"
                      value={selected.caption}
                      readOnly={streaming}
                      onChange={(e) => updateSelected({ caption: e.target.value })}
                    />
                    {!complianceCheck.ok && (
                      <div className="inline-warn" role="alert">
                        <TriangleAlert size={13} />
                        <span>{complianceCheck.violations.join(' · ')}</span>
                      </div>
                    )}
                    <div className="caption-foot">
                      <span className="char-meta">{statusTag || `${selected.caption.length} 字`}</span>
                      <div className="draft-actions">
                        <button type="button" className="ghost-btn" onClick={handleCopyCaption}>
                          <Copy size={12} />
                          <span>复制</span>
                        </button>
                        <button type="button" className="ghost-btn" onClick={handleDownloadCaptionTxt}>
                          <Download size={12} />
                          <span>文案 TXT</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <div className="inline-error" role="alert">
                    <CircleX size={13} />
                    <span style={{ flex: 1 }}>{errorMsg}</span>
                    {lastFailedPrompt && (
                      <button
                        type="button"
                        className="stamp compact"
                        onClick={() => void handleGenerate(lastFailedPrompt)}
                      >
                        <RotateCcw size={12} />
                        <span>重试</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="composer">
          <div className="compose-inner">
            <div className="compose-top-row">
              {selected ? (
                <span className="compose-tag">
                  <Sparkles size={12} className="ico-brand" />
                  追问修改 v{Math.max(1, selected.versions.length)}
                </span>
              ) : (
                <div className="compose-selectors">
                  <DropMenu
                    label="成品规格"
                    value={targetKind}
                    options={KIND_OPTIONS}
                    onChange={(v) => setTargetKind(v as AssetKind)}
                  />
                  <DropMenu
                    label="选择主图"
                    value={photoKey}
                    options={BUILTIN_PHOTOS.map((p) => ({ value: p.value, label: p.label }))}
                    onChange={(v) => {
                      setPhotoKey(v)
                      const hit = BUILTIN_PHOTOS.find((p) => p.value === v)
                      if (hit) setPhotoPreviewUrl(hit.url)
                    }}
                  />
                </div>
              )}
              {!selected && (
                <button
                  type="button"
                  className="sample-fill"
                  onClick={() => {
                    setPromptInput(SAMPLE_PROMPT)
                    composerRef.current?.focus()
                  }}
                >
                  填入示例
                </button>
              )}
            </div>

            <textarea
              ref={composerRef}
              aria-label={selected ? '输入修改要求' : '输入海报或图文主题'}
              placeholder={selected ? '输入修改指令（如：换更有烟火气的标题 / 加上22元价格）' : '输入菜品、活动或探店主题，回车实时出图'}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void handleGenerate()
                }
              }}
            />

            <div className="compose-bottom">
              <label className="attach">
                <FileImage size={13} />
                <span>上传实拍图</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    void handleUploadPhoto(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>

              {streaming ? (
                <button
                  type="button"
                  className="stop-btn"
                  onClick={() => {
                    abortRef.current?.abort()
                    setStreaming(false)
                    setMascotState('idle')
                  }}
                >
                  <Square size={11} />
                  <span>停止</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="send-circle"
                  aria-label="生成成品"
                  disabled={!promptInput.trim()}
                  onClick={() => void handleGenerate()}
                >
                  <ArrowUp size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Right Preview Panel — Visual Result First */}
      <aside className={`viewer ${mobilePreviewOpen ? 'mobile-open' : ''}`} aria-label="成品预览">
        <div className="viewer-top">
          <button
            type="button"
            className={`tab ${rightTab === 'preview' ? 'active' : ''}`}
            onClick={() => setRightTab('preview')}
          >
            成品大图
          </button>
          <button
            type="button"
            className={`tab ${rightTab === 'shop' ? 'active' : ''}`}
            onClick={() => setRightTab('shop')}
          >
            手机店铺
          </button>
          <button
            type="button"
            className={`tab ${rightTab === 'spec' ? 'active' : ''}`}
            onClick={() => setRightTab('spec')}
          >
            印刷参数
          </button>
          <button type="button" className="tab viewer-close" onClick={() => setMobilePreviewOpen(false)}>
            关闭
          </button>
        </div>

        <div className="viewer-body">
          {rightTab === 'shop' ? (
            <MobileShopSkeleton activeAsset={selected} />
          ) : rightTab === 'spec' ? (
            <div className="panel-card">
              <div className="spec-table">
                <div>
                  <span>规格</span>
                  <b>{selected?.size || 'A2 / A3 / 3:4'}</b>
                </div>
                <div>
                  <span>分辨率</span>
                  <b>300 dpi</b>
                </div>
                <div>
                  <span>AI 标识</span>
                  <b className="ico-ok">角标 + EXIF / PDF</b>
                </div>
                <div>
                  <span>广告合规</span>
                  <b className={complianceCheck.ok ? 'ico-ok' : 'ico-danger'}>
                    {complianceCheck.ok ? '零极限词 · 零功效词' : complianceCheck.violations.join(' · ')}
                  </b>
                </div>
              </div>
            </div>
          ) : selected ? (
            <div className="panel-card">
              <div className="artwork-stage">
                <img src={selected.image} alt={`${selected.title}，AI生成`} />
              </div>
              <div className="download-stack">
                {selected.pdf && (
                  <a className="stamp full" href={selected.pdf} download>
                    <Download size={13} />
                    <span>下载印刷 PDF</span>
                    <ArrowRight size={12} />
                  </a>
                )}
                <a className={selected.pdf ? 'ghost-btn full' : 'stamp full'} href={selected.png} download>
                  <FileImage size={13} />
                  <span>下载高清 PNG</span>
                </a>
                {selected.svg && (
                  <a className="ghost-btn full" href={selected.svg} download>
                    <Layers size={13} />
                    <span>下载 SVG 源文件</span>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="panel-card">
              <div className="artwork-stage">
                <img src={photoPreviewUrl} alt="已选主图预览，AI生成" />
              </div>
              <div className="empty-meta">
                <span>{BUILTIN_PHOTOS.find((p) => p.value === photoKey)?.label || '已上传实拍图'}</span>
                <span className="pill ok">AI生成</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
