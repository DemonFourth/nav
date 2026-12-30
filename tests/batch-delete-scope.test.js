import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pickVisibleSelectedIds,
  collectCategoryScope,
  countBookmarksInScope
} from '../src/utils/batchDeleteScope.js'

test('pickVisibleSelectedIds 只保留当前可见的已选项', () => {
  assert.deepEqual(pickVisibleSelectedIds([1, 2, 3], [2, 3, 4]), [2, 3])
})

test('pickVisibleSelectedIds 过滤非数字、空值、重复 id', () => {
  assert.deepEqual(pickVisibleSelectedIds(['2', 'x', 2, 3, null, undefined, 0], [2, 3]), [2, 3])
})

test('pickVisibleSelectedIds 没有可见项时返回空数组', () => {
  assert.deepEqual(pickVisibleSelectedIds([1, 2], []), [])
})

test('pickVisibleSelectedIds 可见集合为空/缺省时返回空数组', () => {
  assert.deepEqual(pickVisibleSelectedIds([1, 2], null), [])
})

test('collectCategoryScope 展开选中分类的所有后代', () => {
  const cats = [
    { id: 1, parent_id: null },
    { id: 2, parent_id: 1 },
    { id: 3, parent_id: 2 },
    { id: 4, parent_id: null }
  ]
  assert.deepEqual([...collectCategoryScope([1], cats)].sort(), [1, 2, 3])
  assert.deepEqual([...collectCategoryScope([2, 4], cats)].sort(), [2, 3, 4])
})

test('collectCategoryScope 兼容字符串 id 与字符串 parent_id', () => {
  const cats = [
    { id: '1', parent_id: null },
    { id: '2', parent_id: '1' },
    { id: 3, parent_id: 2 }
  ]
  assert.deepEqual([...collectCategoryScope(['1'], cats)].sort(), [1, 2, 3])
})

test('collectCategoryScope 对环安全（不会死循环）', () => {
  const cats = [
    { id: 1, parent_id: 2 },
    { id: 2, parent_id: 1 }
  ]
  assert.deepEqual([...collectCategoryScope([1], cats)].sort(), [1, 2])
})

test('countBookmarksInScope 只统计范围内的书签，私密书签同样计入', () => {
  const bms = [
    { id: 1, category_id: 2, is_private: 1 },
    { id: 2, category_id: 3, is_private: 0 },
    { id: 3, category_id: 4, is_private: 1 },
    { id: 4, category_id: null, is_private: 0 }
  ]
  assert.equal(countBookmarksInScope(bms, new Set([2, 3])), 2)
  assert.equal(countBookmarksInScope(bms, new Set([4])), 1)
  assert.equal(countBookmarksInScope(bms, new Set()), 0)
})
