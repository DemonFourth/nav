import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createOpenHistoryState,
  parseOpenHistory,
  recordOpen,
  pruneOpenHistory,
  groupOpenHistory,
  formatOpenTime,
  formatDayLabel,
  clearOpenHistory,
  serializeOpenHistory,
  OPEN_HISTORY_MAX_ENTRIES
} from '../src/utils/openHistory.js'

const at = (y, m, d, h = 12, min = 0, sec = 0) => new Date(y, m - 1, d, h, min, sec).getTime()

test('formatOpenTime 补零到 HH:MM:SS', () => {
  assert.equal(formatOpenTime(at(2026, 11, 18, 9, 5) + 7000), '09:05:07')
  assert.equal(formatOpenTime(at(2026, 11, 18, 23, 59, 59)), '23:59:59')
})

test('parseOpenHistory 容错并返回空结构', () => {
  assert.deepEqual(parseOpenHistory(null), { v: 1, events: [] })
  assert.deepEqual(parseOpenHistory('not-json'), { v: 1, events: [] })
  assert.deepEqual(parseOpenHistory('{}'), { v: 1, events: [] })
  assert.deepEqual(parseOpenHistory({ events: 'x' }), { v: 1, events: [] })
})

test('parseOpenHistory 丢弃非法事件并保留顺序', () => {
  const raw = JSON.stringify({
    v: 1,
    events: [
      { id: 1, at: 5 },
      { id: 'x', at: 5 },
      { id: 2, at: 0 },
      { id: 3 },
      { id: -1, at: 3 },
      { id: 4, at: 6 }
    ]
  })
  assert.deepEqual(parseOpenHistory(raw).events, [
    { id: 1, at: 5 },
    { id: 4, at: 6 }
  ])
})

test('recordOpen 追加事件且不修改入参', () => {
  const now = at(2026, 11, 18)
  const base = createOpenHistoryState()
  const once = recordOpen(base, 1164, now)
  const twice = recordOpen(once, 1164, now + 1000)
  assert.deepEqual(base.events, [])
  assert.deepEqual(once.events, [{ id: 1164, at: now }])
  assert.deepEqual(twice.events, [
    { id: 1164, at: now },
    { id: 1164, at: now + 1000 }
  ])
})

test('recordOpen 忽略非法 id', () => {
  const state = createOpenHistoryState()
  assert.deepEqual(recordOpen(state, 'abc', 1).events, [])
  assert.deepEqual(recordOpen(state, 0, 1).events, [])
})

test('pruneOpenHistory 只保留最近 N 条', () => {
  const events = [1, 2, 3, 4, 5].map(i => ({ id: i, at: i }))
  const pruned = pruneOpenHistory({ v: 1, events }, { maxEntries: 3 })
  assert.deepEqual(pruned.events.map(e => e.id), [3, 4, 5])
  assert.equal(OPEN_HISTORY_MAX_ENTRIES, 2000)
})

test('pruneOpenHistory 上限为 0 时清空', () => {
  const pruned = pruneOpenHistory({ v: 1, events: [{ id: 1, at: 1 }] }, { maxEntries: 0 })
  assert.deepEqual(pruned.events, [])
})

test('formatDayLabel 今天 / 昨天 / 同年 / 跨年', () => {
  const now = at(2026, 11, 18)
  assert.equal(formatDayLabel('2026-11-18', now), '今天')
  assert.equal(formatDayLabel('2026-11-17', now), '昨天')
  assert.equal(formatDayLabel('2026-01-05', now), '1月5日')
  assert.equal(formatDayLabel('2025-12-31', now), '2025年12月31日')
})

test('groupOpenHistory 按天分组并组内倒序', () => {
  const now = at(2026, 11, 18, 15)
  const events = [
    { id: 1, at: at(2026, 11, 18, 9) },
    { id: 2, at: at(2026, 11, 18, 14, 30) },
    { id: 3, at: at(2026, 11, 17, 20) },
    { id: 4, at: at(2026, 11, 17, 8) },
    { id: 5, at: at(2026, 1, 5, 10) }
  ]
  const groups = groupOpenHistory(events, now)
  assert.deepEqual(groups.map(g => g.label), ['今天', '昨天', '1月5日'])
  assert.deepEqual(groups[0].items.map(i => i.id), [2, 1])
  assert.deepEqual(groups[1].items.map(i => i.id), [3, 4])
  assert.equal(groups[0].items[0].timeLabel, '14:30:00')
  assert.equal(groups[0].items[0].at, at(2026, 11, 18, 14, 30))
})

test('groupOpenHistory 容错：空数组与非法事件', () => {
  assert.deepEqual(groupOpenHistory(null), [])
  const groups = groupOpenHistory([
    { id: 1, at: at(2026, 11, 18) },
    { id: 2, at: NaN },
    { id: 3 }
  ], at(2026, 11, 18))
  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].items.map(i => i.id), [1])
})

test('clearOpenHistory 归零', () => {
  const state = { v: 1, events: [{ id: 1, at: 1 }] }
  assert.deepEqual(clearOpenHistory(state), { v: 1, events: [] })
})

test('serializeOpenHistory 可被 parse 回来', () => {
  const now = at(2026, 11, 18)
  const state = recordOpen(createOpenHistoryState(), 7, now)
  assert.deepEqual(parseOpenHistory(serializeOpenHistory(state)), state)
})
