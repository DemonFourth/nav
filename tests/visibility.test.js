import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHiddenCategoryIds, filterVisibleRows } from '../functions/api/_visibility.js'

const cat = (id, parent_id, is_private = 0) => ({ id, parent_id, is_private })

test('私密分类自身不可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 1)])
  assert.equal(hidden.has(1), true)
})

test('私密分类的整棵子树不可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 1), cat(2, 1), cat(3, 2), cat(4, null)])
  assert.deepEqual([...hidden].sort((a, b) => a - b), [1, 2, 3])
  assert.equal(hidden.has(4), false)
})

test('公开分类的子分类保持可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 0), cat(2, 1)])
  assert.equal(hidden.size, 0)
})

test('五层深度全部被标记且不重复', () => {
  const rows = [cat(1, null, 1), cat(2, 1), cat(3, 2), cat(4, 3), cat(5, 4), cat(6, null, 0)]
  const hidden = buildHiddenCategoryIds(rows)
  assert.deepEqual([...hidden].sort((a, b) => a - b), [1, 2, 3, 4, 5])
  assert.equal(hidden.has(6), false)
})

test('filterVisibleRows 按 category_id 过滤；null 时原样返回', () => {
  const rows = [{ category_id: 1 }, { category_id: 2 }]
  assert.deepEqual(filterVisibleRows(rows, new Set([1])), [{ category_id: 2 }])
  assert.equal(filterVisibleRows(rows, null).length, 2)
})

test('filterVisibleRows 支持自定义 idKey', () => {
  const rows = [{ id: 1 }, { id: 2 }]
  assert.deepEqual(filterVisibleRows(rows, new Set([2]), 'id'), [{ id: 1 }])
})
