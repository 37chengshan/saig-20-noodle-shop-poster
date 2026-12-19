import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { artworkGroups, socialPosts } from '../agents/20-noodle-poster/artwork.ts'
import { violations } from '../server/guard.mjs'
test('#20 门店海报 A2/A3 印刷品、6 张小红书图文、GB 45438-2025 显隐双标与零违禁词核验', () => {
  assert.equal(artworkGroups.length, 3)
  assert.equal(socialPosts.length, 6)
  const labels = JSON.parse(fs.readFileSync('public/exports/ai-labels.json', 'utf8'))
  assert.ok(labels)
  for (const p of artworkGroups) {
    assert.ok(fs.existsSync('public' + p.svg), p.svg)
    assert.ok(fs.existsSync('public' + p.png), p.png)
    assert.ok(fs.existsSync('public' + p.pdf), p.pdf)
    const svg = fs.readFileSync('public' + p.svg, 'utf8')
    assert.ok(svg.includes('AI生成') && svg.includes('data-aigc='), p.id + ' AIGC dual label')
    assert.equal(violations(p.title + ' ' + p.description).length, 0)
  }
  for (const s of socialPosts) {
    assert.ok(fs.existsSync('public' + s.png), s.png)
    assert.equal(violations(s.title + ' ' + s.caption).length, 0)
  }
})
