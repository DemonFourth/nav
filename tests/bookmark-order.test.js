import test from 'node:test'
import assert from 'node:assert/strict'
import { applyMove } from '../src/utils/bookmarkOrder.js'

// list 是全量 bookmarks（{ id, category_id, position, ... }）。
// applyMove 把 movingId 放到 targetCategoryId 的第 targetIndex 位（0-based，已 clamp），
// 重写目标分类、以及跨分类时旧分类的 position，返回新数组，被移动项其余字段不变。

const make = (id, categoryId, position, extra = {}) => ({
  id,
  category_id: categoryId,
  position,
  name: `书签${id}`,
  ...extra
})

// 取某分类按展示顺序的 id 列表
const orderOf = (list, categoryId) =>
  list
    .filter((b) => b.category_id === categoryId)
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .map((b) => b.id)

const positionsOf = (list, categoryId) =>
  list
    .filter((b) => b.category_id === categoryId)
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .map((b) => b.position)

test('applyMove：同分类内移到第一位', () => {
  const list = [make(1, 1, 0), make(2, 1, 1), make(3, 1, 2), make(4, 1, 3)]
  const next = applyMove(list, 3, 1, 0)

  assert.deepEqual(orderOf(next, 1), [3, 1, 2, 4])
  assert.deepEqual(positionsOf(next, 1), [0, 1, 2, 3])
})

test('applyMove：同分类内移到中间', () => {
  const list = [make(1, 1, 0), make(2, 1, 1), make(3, 1, 2), make(4, 1, 3)]
  const next = applyMove(list, 1, 1, 2)

  assert.deepEqual(orderOf(next, 1), [2, 3, 1, 4])
  assert.deepEqual(positionsOf(next, 1), [0, 1, 2, 3])
})

test('applyMove：同分类内移到末尾', () => {
  const list = [make(1, 1, 0), make(2, 1, 1), make(3, 1, 2)]
  const next = applyMove(list, 1, 1, 2)

  assert.deepEqual(orderOf(next, 1), [2, 3, 1])
  assert.deepEqual(positionsOf(next, 1), [0, 1, 2])
})

test('applyMove：targetIndex 越界时夹取', () => {
  const list = [make(1, 1, 0), make(2, 1, 1), make(3, 1, 2)]

  const first = applyMove(list, 3, 1, -10)
  assert.deepEqual(orderOf(first, 1), [3, 1, 2])

  const last = applyMove(list, 1, 1, 999)
  assert.deepEqual(orderOf(last, 1), [2, 3, 1])
})

test('applyMove：跨分类移动，旧分类重排无空洞', () => {
  const list = [
    make(1, 1, 0), make(2, 1, 1), make(3, 1, 2), make(4, 1, 3),
    make(101, 2, 0), make(102, 2, 1)
  ]
  const next = applyMove(list, 2, 2, 1) // 2 号移到分类 2 的第 2 位

  assert.deepEqual(orderOf(next, 1), [1, 3, 4])
  assert.deepEqual(positionsOf(next, 1), [0, 1, 2])
  assert.deepEqual(orderOf(next, 2), [101, 2, 102])
  assert.deepEqual(positionsOf(next, 2), [0, 1, 2])
})

test('applyMove：跨分类追加到末尾', () => {
  const list = [make(1, 1, 0), make(2, 1, 1), make(101, 2, 0)]
  const next = applyMove(list, 2, 2, 1)

  assert.deepEqual(orderOf(next, 2), [101, 2])
  assert.deepEqual(positionsOf(next, 1), [0])
})

test('applyMove：被移动项除 position/category 外的字段不变', () => {
  const list = [make(1, 1, 0, { name: '重要', url: 'https://x.test', tags: 'a' })]
  const next = applyMove(list, 1, 2, 0)

  const moved = next.find((b) => b.id === 1)
  assert.equal(moved.name, '重要')
  assert.equal(moved.url, 'https://x.test')
  assert.equal(moved.tags, 'a')
})

test('applyMove：返回新数组，不修改原数组', () => {
  const list = [make(1, 1, 0), make(2, 1, 1)]
  const snapshot = JSON.parse(JSON.stringify(list))
  const next = applyMove(list, 1, 1, 1)

  assert.notEqual(next, list)
  assert.deepEqual(list, snapshot)
  assert.deepEqual(orderOf(next, 1), [2, 1])
})

test('applyMove：目标分类只有自己时位置为 0', () => {
  const list = [make(1, 1, 0)]
  const next = applyMove(list, 1, 1, 0)

  assert.deepEqual(positionsOf(next, 1), [0])
})

test('applyMove：找不到被移动项时原样返回副本', () => {
  const list = [make(1, 1, 0)]
  const next = applyMove(list, 999, 1, 0)

  assert.deepEqual(next, list)
  assert.notEqual(next, list)
})
