import { computed, reactive, ref } from 'vue'
import {
  clearClickStats,
  getClickSummary,
  getClickTotals,
  parseClickState,
  recordClick as applyClick,
  serializeClickState,
  toDateKey
} from '../utils/clickStats'

// 书签点击统计（本地版）。
// 只写 localStorage，不发请求；deviceId 与统计同存在一个 key 里，
// 清掉统计即视为新设备（避免以后上传时旧水位压住新数据）。

export const CLICK_STATS_KEY = 'bookmarkClickStats'

// 跨天检测的轮询间隔；只用于在页面空闲时把 dayKey 推到新的一天
const TICK_MS = 60 * 1000

const state = reactive(loadState())

// 「今日 / 本周」永远按调用时刻的 Date.now() 计算，dayKey 只做响应式触发器：
// 缓存 now 的旧写法会让零点后最多一分钟内的汇总仍按昨天算（今天那次点击
// 还会被 `key <= todayKey` 排除出本周）。现在只要 dayKey 变化就重新求值。
const dayKey = ref(toDateKey(Date.now()))

function refreshDayKey() {
  const key = toDateKey(Date.now())
  if (key !== dayKey.value) dayKey.value = key
}

function loadState() {
  try {
    return parseClickState(localStorage.getItem(CLICK_STATS_KEY))
  } catch {
    return parseClickState(null)
  }
}

function persist() {
  try {
    localStorage.setItem(CLICK_STATS_KEY, serializeClickState(state))
  } catch (e) {
    // 隐私模式 / 配额满：统计丢失可以接受，绝不能影响正常打开书签
    console.warn('Failed to persist click stats:', e)
  }
}

if (typeof window !== 'undefined') {
  // 分钟级轮询只在页面空闲跨过零点时补一次；正文口径不依赖它是否准时
  window.setInterval(refreshDayKey, TICK_MS)

  // 休眠唤醒 / 切回标签页时立刻校准，避免用到昨天的口径
  window.addEventListener('focus', refreshDayKey)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshDayKey()
    })
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== CLICK_STATS_KEY) return
    Object.assign(state, parseClickState(event.newValue))
    refreshDayKey()
  })
}

/**
 * 记一次点击。登录与否都记录（公开模式下常常不登录）。
 * @param {number|string} bookmarkId
 */
function recordClick(bookmarkId) {
  const id = Number(bookmarkId)
  if (!Number.isFinite(id)) return
  Object.assign(state, applyClick(state, id, Date.now()))
  // 零点后的第一下点击也要立刻按新的一天显示，不再等下一次轮询
  refreshDayKey()
  persist()
}

/**
 * @param {number|string} bookmarkId
 * @returns {{ today: number, week: number, total: number, lastAt: number }}
 */
function summaryOf(bookmarkId) {
  // 读 dayKey 建立响应依赖：跨天时让调用方的 computed 重新求值
  void dayKey.value
  const id = Number(bookmarkId)
  if (!Number.isFinite(id)) return { today: 0, week: 0, total: 0, lastAt: 0 }
  return getClickSummary(state.stats[String(id)], Date.now())
}

/**
 * 清空所有点击记录（保留 deviceId），由用户在设置里手动触发。
 */
function clearStats() {
  Object.assign(state, clearClickStats(state))
  persist()
}

export function useClickStats() {
  return {
    recordClick,
    summaryOf,
    clearStats,
    totals: computed(() => {
      // 读 dayKey 建立跨天依赖；口径本身按调用时刻计算
      void dayKey.value
      return getClickTotals(state, Date.now())
    }),
    // 当前占用的字节数，用于在设置里如实展示存储成本
    statsBytes: computed(() => serializeClickState(state).length),
    deviceId: computed(() => state.deviceId),
    state
  }
}
