import test from 'node:test'
import assert from 'node:assert/strict'
import { planReorder } from '../functions/api/_positions.js'

// rows 是「目标分类里除自己以外的兄弟」，已按 (position, id) 排好；
// insertIndex 是自己要插入的位置（0-based）。返回含自己的完整整组，position 连续 0..n。

test('planReorder：插入到最前面', () => {
  const result = planReorder([{ id: 2 }, { id: 3 }], 1, 0)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：插入到中间', () => {
  const result = planReorder([{ id: 1 }, { id: 3 }], 2, 1)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：插入到最后面', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 3, 2)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：目标分类是空的，自己落 0', () => {
  assert.deepEqual(planReorder([], 7, 0), [{ id: 7, position: 0 }])
})

test('planReorder：insertIndex 越界时夹取（负数 → 最前）', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 9, -5)
  assert.deepEqual(result.map(r => r.id), [9, 1, 2])
  assert.deepEqual(result.map(r => r.position), [0, 1, 2])
})

test('planReorder：insertIndex 越界时夹取（过大 → 最后）', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 9, 999)
  assert.deepEqual(result.map(r => r.id), [1, 2, 9])
  assert.deepEqual(result.map(r => r.position), [0, 1, 2])
})

test('planReorder：结果 position 始终是连续的 0..n，无并列无空洞', () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
  for (let idx = 0; idx <= rows.length; idx++) {
    const result = planReorder(rows, 99, idx)
    assert.equal(result.length, rows.length + 1)
    assert.deepEqual(
      result.map(r => r.position),
      Array.from({ length: result.length }, (_, i) => i)
    )
    // 自己是唯一被插入的那一个，且落在 idx
    assert.equal(result[idx].id, 99)
  }
})
