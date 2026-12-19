import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize } from '../agents/20-noodle-poster/tools.ts'

test('标题去掉草稿后缀，价格补齐单位，卖点按原顺序去重', () => {
  assert.deepEqual(normalize({ headline: '午餐（草稿）', price: 18, tags: '现拌、少辣、现拌' }), {
    title: '午餐', price: '18 元/份', tags: ['现拌', '少辣'],
  })
})

test('只改封面时保留后五张文案，不改变上一版', () => {
  const posts = ['原封面', '细节', '过程', '午饭', '菜单', '到店']
  const next = normalize({ posts: [{ title: '新封面', caption: '趁热拌开' }] }, { posts })
  assert.deepEqual(next.posts, ['《新封面》趁热拌开', '细节', '过程', '午饭', '菜单', '到店'])
  assert.equal(posts[0], '原封面')
})

test('图文只取前六张，空白条目不占位置', () => {
  const result = normalize({ socialPosts: [' ', '一', '二', '三', '四', '五', '六', '七'] })
  assert.deepEqual(result.posts, ['一', '二', '三', '四', '五', '六'])
})
