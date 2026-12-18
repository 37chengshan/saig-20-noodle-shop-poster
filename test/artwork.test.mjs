import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkPosterCompliance } from '../src/lib/compliance.mjs'
import { getDeepSeekConfig } from '../service/deepseek.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('contains 2 printable A2 posters, 1 A3 menu, and 6 Xiaohongshu assets with AI labels', () => {
  const requiredExports = [
    'poster-1-a2-300dpi.png',
    'poster-1-a2.pdf',
    'poster-2-a2-300dpi.png',
    'poster-2-a2.pdf',
    'menu-a3-300dpi.png',
    'menu-a3.pdf',
    'social-1-1242x1656.png',
    'social-2-1242x1656.png',
    'social-3-1242x1656.png',
    'social-4-1242x1656.png',
    'social-5-1242x1656.png',
    'social-6-1242x1656.png',
  ]
  for (const file of requiredExports) {
    const full = path.join(root, 'public', 'exports', file)
    assert.ok(fs.existsSync(full), `missing export ${file}`)
  }

  for (const id of ['poster-1', 'poster-2', 'menu', 'social-1', 'social-6']) {
    const svg = fs.readFileSync(path.join(root, 'public', 'artworks', `${id}.svg`), 'utf8')
    assert.match(svg, /AI生成/, `${id}.svg missing visible AI生成 label`)
    assert.match(svg, /data-aigc="generated-by-AI"/, `${id}.svg missing data-aigc`)
  }
})

test('blocks extreme words and health efficacy claims', () => {
  assert.equal(checkPosterCompliance('一碗现拌鱼籽炸酱面，藕丁脆爽、酱香浓郁').ok, true)
  const bad1 = checkPosterCompliance('武汉最正宗、全网第一的鱼籽炸酱面')
  assert.equal(bad1.ok, false)
  const bad2 = checkPosterCompliance('暖胃养胃、增强免疫力的独家秘方拌面')
  assert.equal(bad2.ok, false)
})

test('reads OpenAI-compatible LLM config from env vars only', () => {
  assert.equal(getDeepSeekConfig({ OPENDESIGN_API_KEY: 'sk-test' }).configured, true)
  assert.equal(getDeepSeekConfig({ LLM_API_KEY: 'sk-test' }).configured, true)
  assert.equal(getDeepSeekConfig({}).configured, false)
})
