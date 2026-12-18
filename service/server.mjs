import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDeepSeekConfig, streamGeneratePosterCopy } from './deepseek.mjs'
import { renderDynamicArtwork, saveUploadedPhoto } from './render.mjs'
import { checkPosterCompliance } from '../src/lib/compliance.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT, 'dist')
const PUBLIC_DIR = path.join(ROOT, 'public')
const DATA_DIR = path.join(ROOT, 'data')
const STORE_PATH = path.join(DATA_DIR, 'creatives.json')
const PORT = Number(process.env.PORT || 3052)
const HOST = process.env.HOST || '127.0.0.1'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
}

function loadStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) return { assets: [] }
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'))
    return { assets: Array.isArray(parsed.assets) ? parsed.assets : [] }
  } catch {
    return { assets: [] }
  }
}

function saveStore(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const payload = { assets: Array.isArray(state.assets) ? state.assets : [], updatedAt: new Date().toISOString() }
  fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2), 'utf8')
  return payload
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(data))
}

async function readJsonBody(req, limitBytes = 12 * 1024 * 1024) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > limitBytes) {
      const err = new Error('上传文件过大')
      err.status = 413
      throw err
    }
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  return text ? JSON.parse(text) : {}
}

function serveFileFrom(baseDir, pathname) {
  const safePath = path.normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, '')
  const target = path.join(baseDir, safePath)
  if (target.startsWith(baseDir) && fs.existsSync(target) && fs.statSync(target).isFile()) return target
  return null
}

function serveStatic(res, pathname) {
  let filePath = serveFileFrom(PUBLIC_DIR, pathname) || serveFileFrom(DIST_DIR, pathname)
  if (!filePath && fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    filePath = path.join(DIST_DIR, 'index.html')
  }
  if (!filePath) {
    sendJson(res, 404, { error: 'Not Found' })
    return
  }
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control':
      ext === '.html' || pathname.startsWith('/generated/') || pathname.startsWith('/uploads/')
        ? 'no-cache'
        : 'public, max-age=3600',
  })
  fs.createReadStream(filePath).pipe(res)
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`)
    const pathname = url.pathname

    if (req.method === 'GET' && pathname === '/api/health') {
      const cfg = getDeepSeekConfig()
      sendJson(res, 200, { ok: true, service: 'taoxianju-store-posters', model: cfg.model, configured: cfg.configured })
      return
    }

    if (req.method === 'GET' && pathname === '/api/store') {
      sendJson(res, 200, loadStore())
      return
    }

    if (req.method === 'PUT' && pathname === '/api/store') {
      try {
        const body = await readJsonBody(req)
        const saved = saveStore(body)
        sendJson(res, 200, { ok: true, count: saved.assets.length })
      } catch (err) {
        sendJson(res, err?.status || 400, { error: err?.message || '保存失败' })
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/posters/upload') {
      try {
        const body = await readJsonBody(req)
        const saved = await saveUploadedPhoto(body.dataUrl)
        sendJson(res, 200, { ok: true, ...saved })
      } catch (err) {
        sendJson(res, err?.status || 400, { error: err?.message || '上传失败' })
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/posters/generate') {
      const abort = new AbortController()
      res.once('close', () => {
        if (!res.writableEnded) abort.abort()
      })
      let payload
      try {
        payload = await readJsonBody(req)
      } catch (err) {
        sendJson(res, err.status || 400, { error: err.message || '请求格式错误' })
        return
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      })
      const emit = (type, data = {}) => {
        if (!res.writableEnded) res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`)
      }

      try {
        const result = await streamGeneratePosterCopy(payload, emit, abort.signal)
        emit('step', {
          id: 'render',
          label: '渲染出图',
          status: 'running',
          detail: payload.kind === 'social' ? '3:4 PNG' : '300dpi PDF',
          elapsedMs: result.elapsedMs,
        })
        const rendered = await renderDynamicArtwork({
          kind: payload.kind,
          photoKey: payload.photoKey,
          titleLine1: result.meta.titleLine1,
          titleLine2: result.meta.titleLine2,
          subtitle: result.meta.subtitle,
          footer: result.meta.footer,
          menuItems: result.meta.menuItems,
        })
        const finalMs = result.elapsedMs + 320
        emit('step', { id: 'render', label: '渲染出图', status: 'done', detail: '300dpi', elapsedMs: finalMs })
        emit('step', {
          id: 'compliance',
          label: 'AI标识与合规',
          status: 'done',
          detail: result.compliance.ok ? '通过' : '已提醒',
          elapsedMs: finalMs,
        })
        emit('done', { ...result, artwork: rendered, elapsedMs: finalMs })
      } catch (err) {
        if (!abort.signal.aborted) emit('error', { message: err?.message || '生成失败', status: err?.status || 500 })
      } finally {
        if (!res.writableEnded) res.end()
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/posters/render') {
      try {
        const payload = await readJsonBody(req)
        const textCheck = checkPosterCompliance(
          `${payload.titleLine1 || ''} ${payload.titleLine2 || ''} ${payload.subtitle || ''} ${payload.footer || ''}`
        )
        if (!textCheck.ok) {
          sendJson(res, 422, { error: `合规拦截：${textCheck.violations.join('、')}` })
          return
        }
        const rendered = await renderDynamicArtwork(payload)
        sendJson(res, 200, { ok: true, artwork: rendered })
      } catch (err) {
        sendJson(res, err?.status || 500, { error: err?.message || '出图失败' })
      }
      return
    }

    if (req.method === 'GET') {
      serveStatic(res, pathname)
      return
    }

    sendJson(res, 404, { error: 'Not Found' })
  })
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isEntry) {
  const server = createServer()
  server.listen(PORT, HOST, () => {
    const cfg = getDeepSeekConfig()
    console.log(`[item20] listening on http://${HOST}:${PORT} (deepseek=${cfg.configured ? cfg.model : 'NOT_CONFIGURED'})`)
  })
}
