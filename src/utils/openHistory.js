// 书签「打开历史」的纯逻辑：事件级流水（每条 = 一次打开），按天分组展示。
// 不依赖 Vue / localStorage，可直接被 Node 单测（tests/open-history.test.js）。
//
// 与 clickStats 的分工：
// - clickStats 按书签聚合（累计/日桶/最后时间），回答「打开过几次」；
// - openHistory 按事件追加（id + 时刻），回答「什么时候打开了哪个」。
// 两者刻意分开存储：聚合口径永不裁剪，事件流按条数上限淘汰，互不拖累。
//
// 存储结构：
// { v: 1, events: [{ id: 书签id, at: 毫秒戳 }] }   // 末尾为最新
//
// 保留策略：只保留最近 OPEN_HISTORY_MAX_ENTRIES 条，超出淘汰最旧的。

import { toDateKey } from './clickStats.js'

export const OPEN_HISTORY_VERSION = 1
export const OPEN_HISTORY_MAX_ENTRIES = 2000

function sanitizeEvent(event) {
  if (!event || typeof event !== 'object') return null
  const id = Number(event.id)
  const at = Number(event.at)
  if (!Number.isInteger(id) || id <= 0) return null
  if (!Number.isFinite(at) || at <= 0) return null
  return { id, at }
}

/**
 * @returns {{ v: number, events: Array<{ id: number, at: number }> }}
 */
export function createOpenHistoryState() {
  return { v: OPEN_HISTORY_VERSION, events: [] }
}

/**
 * 容错解析；损坏 / 旧结构 / 非法事件时尽量保留可用部分。
 * @param {string|object|null|undefined} raw
 */
export function parseOpenHistory(raw) {
  let parsed = null
  if (typeof raw === 'string' && raw) {
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = null
    }
  } else if (raw && typeof raw === 'object') {
    parsed = raw
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
    return createOpenHistoryState()
  }

  const events = []
  for (const raw_event of parsed.events) {
    const clean = sanitizeEvent(raw_event)
    if (clean) events.push(clean)
  }
  return pruneOpenHistory({ v: OPEN_HISTORY_VERSION, events })
}

/**
 * 记一次打开；返回新 state，不修改入参。末尾追加，保持时间顺序。
 * @param {{ events: Array<object> }} state
 * @param {number|string} id
 * @param {number} [now]
 */
export function recordOpen(state, id, now = Date.now()) {
  const event = sanitizeEvent({ id, at: now })
  const base = state && Array.isArray(state.events) ? state.events : []
  if (!event) {
    return { v: OPEN_HISTORY_VERSION, events: base.slice() }
  }
  return pruneOpenHistory({
    v: OPEN_HISTORY_VERSION,
    events: [...base, event]
  })
}

/**
 * 裁剪：只保留最近 maxEntries 条（末尾为最新）。
 * @param {{ events?: Array<object> }} state
 * @param {{ maxEntries?: number }} [options]
 */
export function pruneOpenHistory(state, { maxEntries = OPEN_HISTORY_MAX_ENTRIES } = {}) {
  const source = state && Array.isArray(state.events) ? state.events : []
  const events = []
  for (const raw_event of source) {
    const clean = sanitizeEvent(raw_event)
    if (clean) events.push(clean)
  }
  const limit = Math.max(0, Math.floor(maxEntries))
  return {
    v: OPEN_HISTORY_VERSION,
    events: events.length > limit ? events.slice(events.length - limit) : events
  }
}

/**
 * 时刻 → HH:MM:SS（本地时区）。
 * @param {number} ms
 */
export function formatOpenTime(ms) {
  const d = new Date(ms)
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')
  return `${hour}:${minute}:${second}`
}

/**
 * 日期键 → 分组标签：今天 / 昨天 / M月D日 / YYYY年M月D日。
 * @param {string} dayKey YYYY-MM-DD
 * @param {number} [now]
 */
export function formatDayLabel(dayKey, now = Date.now()) {
  const todayKey = toDateKey(now)
  if (dayKey === todayKey) return '今天'
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (dayKey === toDateKey(yesterday.getTime())) return '昨天'

  const [y, m, d] = dayKey.split('-').map(Number)
  const sameYear = String(new Date(now).getFullYear()) === String(y)
  return sameYear ? `${m}月${d}日` : `${y}年${m}月${d}日`
}

/**
 * 事件流水 → 按天分组（新的一天在前，组内按时刻倒序）。
 * @param {Array<{ id: number, at: number }>|null|undefined} events
 * @param {number} [now]
 * @returns {Array<{ key: string, label: string, items: Array<{ id: number, at: number, timeLabel: string }> }>}
 */
export function groupOpenHistory(events, now = Date.now()) {
  const byDay = new Map()
  for (const raw_event of Array.isArray(events) ? events : []) {
    const clean = sanitizeEvent(raw_event)
    if (!clean) continue
    const key = toDateKey(clean.at)
    if (!byDay.has(key)) byDay.set(key, [])
    byDay.get(key).push({ id: clean.id, at: clean.at, timeLabel: formatOpenTime(clean.at) })
  }

  const keys = [...byDay.keys()].sort().reverse()
  return keys.map(key => ({
    key,
    label: formatDayLabel(key, now),
    items: byDay.get(key).sort((a, b) => b.at - a.at)
  }))
}

/**
 * 清空历史，保留结构。
 * @param {object} [state]
 */
export function clearOpenHistory(state) {
  return { v: state && state.v ? state.v : OPEN_HISTORY_VERSION, events: [] }
}

/**
 * @param {object} state
 * @returns {string}
 */
export function serializeOpenHistory(state) {
  return JSON.stringify(state)
}
