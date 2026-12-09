import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeTimestamp,
  buildCategoryInsertValues,
  buildBookmarkInsertValues
} from '../functions/api/import-shared.js'

test('D1 时间戳原样保留', () => {
  assert.equal(normalizeTimestamp('2026-01-10 14:57:37'), '2026-01-10 14:57:37')
})

test('ISO 时间戳归一化为 D1 格式', () => {
  assert.equal(normalizeTimestamp('2026-01-10T14:57:37.123Z'), '2026-01-10 14:57:37')
  assert.equal(normalizeTimestamp('2026-01-10T14:57:37'), '2026-01-10 14:57:37')
})

test('缺失或非法时间戳返回 null（交给 CURRENT_TIMESTAMP）', () => {
  assert.equal(normalizeTimestamp(undefined), null)
  assert.equal(normalizeTimestamp(''), null)
  assert.equal(normalizeTimestamp('昨天'), null)
  assert.equal(normalizeTimestamp(1763456000000), null)
})

test('分类导入保留 is_private / description / created_at', () => {
  const values = buildCategoryInsertValues(
    {
      id: 10,
      name: '私密分类',
      position: 3,
      is_private: 1,
      description: '不该丢',
      created_at: '2026-01-10 14:56:50'
    },
    { newParentId: 7, calculatedDepth: 2 }
  )
  assert.deepEqual(values, {
    name: '私密分类',
    position: 3,
    parent_id: 7,
    depth: 2,
    is_private: 1,
    description: '不该丢',
    created_at: '2026-01-10 14:56:50'
  })
})

test('分类缺省字段回落到安全值', () => {
  const values = buildCategoryInsertValues(
    { id: 11, name: '普通分类' },
    { newParentId: null, calculatedDepth: 0 }
  )
  assert.equal(values.position, 0)
  assert.equal(values.parent_id, null)
  assert.equal(values.is_private, 0)
  assert.equal(values.description, '')
  assert.equal(values.created_at, null)
})

test('书签导入保留 tags / notes / is_private / 时间戳', () => {
  const values = buildBookmarkInsertValues(
    {
      name: 'GitHub',
      url: 'https://github.com',
      description: '代码托管',
      icon: 'https://github.com/favicon.ico',
      tags: '源码,工具',
      notes: '常用',
      is_private: 1,
      created_at: '2026-01-10 14:57:37',
      updated_at: '2026-02-01 08:00:00'
    },
    { newCategoryId: 146, position: 5 }
  )
  assert.deepEqual(values, {
    name: 'GitHub',
    url: 'https://github.com',
    description: '代码托管',
    icon: 'https://github.com/favicon.ico',
    category_id: 146,
    position: 5,
    is_private: 1,
    tags: '源码,工具',
    notes: '常用',
    created_at: '2026-01-10 14:57:37',
    updated_at: '2026-02-01 08:00:00'
  })
})

test('书签缺 updated_at 时回落 created_at', () => {
  const values = buildBookmarkInsertValues(
    { name: 'A', url: 'https://a.test', created_at: '2026-03-01 00:00:00' },
    { newCategoryId: 1, position: 0 }
  )
  assert.equal(values.tags, '')
  assert.equal(values.notes, '')
  assert.equal(values.is_private, 0)
  assert.equal(values.created_at, '2026-03-01 00:00:00')
  assert.equal(values.updated_at, '2026-03-01 00:00:00')
})

test('is_private 兼容布尔/数字/字符串写法', () => {
  const opts = { newCategoryId: 1, position: 0 }
  assert.equal(buildBookmarkInsertValues({ name: 'A', url: 'u', is_private: true }, opts).is_private, 1)
  assert.equal(buildBookmarkInsertValues({ name: 'A', url: 'u', is_private: 1 }, opts).is_private, 1)
  assert.equal(buildBookmarkInsertValues({ name: 'A', url: 'u', is_private: '0' }, opts).is_private, 0)
  assert.equal(buildBookmarkInsertValues({ name: 'A', url: 'u', is_private: '1' }, opts).is_private, 1)

  const catOpts = { newParentId: null, calculatedDepth: 0 }
  assert.equal(buildCategoryInsertValues({ name: 'C', is_private: '1' }, catOpts).is_private, 1)
  assert.equal(buildCategoryInsertValues({ name: 'C', is_private: '0' }, catOpts).is_private, 0)
})

test('书签缺时间戳时两者均为 null', () => {
  const values = buildBookmarkInsertValues(
    { name: 'A', url: 'https://a.test' },
    { newCategoryId: 1, position: 0 }
  )
  assert.equal(values.created_at, null)
  assert.equal(values.updated_at, null)
})
