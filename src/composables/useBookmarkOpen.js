import { useClickStats } from './useClickStats'
import { useOpenHistory } from './useOpenHistory'

// 打开书签的统一写入入口：一次调用同时记账两种本地数据。
// - clickStats：按书签聚合（今天/本周/累计），卡片胶囊与设置页使用
// - openHistory：事件流水（何时打开了哪个），右下角历史时间线使用
// 新增记录点只调这里，不要分别调用两个 composable。

const { recordClick } = useClickStats()
const { recordOpen } = useOpenHistory()

export function recordBookmarkOpen(bookmarkId) {
  recordClick(bookmarkId)
  recordOpen(bookmarkId)
}
