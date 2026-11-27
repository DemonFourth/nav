import { computed, reactive, ref } from 'vue'
import {
  clearOpenHistory,
  groupOpenHistory,
  parseOpenHistory,
  recordOpen as applyOpen,
  serializeOpenHistory
} from '../utils/openHistory.js'
import { toDateKey } from '../utils/clickStats.js'

// 书签「打开历史」（纯本地）。
// 只写 localStorage，不发请求、不上传 D1：这是本机浏览轨迹，不做跨设备同步。
// 与 useClickStats 分开存储：聚合口径永不裁剪，事件流按 2000 条上限淘汰。

export const OPEN_HISTORY_KEY = 'bookmarkOpenHistory'

const TICK_MS = 60 * 1000

const state = reactive(loadState())

// 「今天 / 昨天」按调用时刻计算，dayKey 只做跨天触发器（与 useClickStats 同一套路）
const dayKey = ref(toDateKey(Date.now()))

function refreshDayKey() {
  const key = toDateKey(Date.now())
  if (key !== dayKey.value) dayKey.value = key
}

function loadState() {
  try {
    return parseOpenHistory(localStorage.getItem(OPEN_HISTORY_KEY))
  } catch {
    return parseOpenHistory(null)
  }
}

function persist() {
  try {
    localStorage.setItem(OPEN_HISTORY_KEY, serializeOpenHistory(state))
  } catch (e) {
    // 隐私模式 / 配额满：历史丢失可以接受，绝不能影响正常打开书签
    console.warn('Failed to persist open history:', e)
  }
}

if (typeof window !== 'undefined') {
  window.setInterval(refreshDayKey, TICK_MS)
  window.addEventListener('focus', refreshDayKey)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshDayKey()
    })
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== OPEN_HISTORY_KEY) return
    Object.assign(state, parseOpenHistory(event.newValue))
    refreshDayKey()
  })
}

/**
 * 记一次打开（只写历史）。
 * @param {number|string} bookmarkId
 */
function recordOpen(bookmarkId) {
  const id = Number(bookmarkId)
  if (!Number.isFinite(id)) return
  Object.assign(state, applyOpen(state, id, Date.now()))
  refreshDayKey()
  persist()
}

function clearHistory() {
  Object.assign(state, clearOpenHistory(state))
  persist()
}

export function useOpenHistory() {
  return {
    recordOpen,
    clearHistory,
    // 按天分组的时间线：新的一天在前，组内按时刻倒序
    groups: computed(() => {
      void dayKey.value
      return groupOpenHistory(state.events, Date.now())
    }),
    // 有效事件条数（含已删除书签，调用方按当前书签集过滤展示）
    count: computed(() => state.events.length),
    state
  }
}
