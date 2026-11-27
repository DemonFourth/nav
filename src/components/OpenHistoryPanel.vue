<template>
  <div class="open-history-view">
    <div class="open-history-bar">
      <span class="open-history-bar-text">
        最近打开 · 共 <strong>{{ total }}</strong> 条<template v-if="trackedCount"> · {{ trackedCount }} 个书签</template>
        <span class="open-history-bar-policy">· 只记录最近 {{ maxEntries }} 次打开</span>
      </span>
      <span class="open-history-bar-actions">
        <button v-if="total" type="button" class="open-history-clear" @click="handleClear">清空历史</button>
        <button type="button" class="open-history-exit" @click="emit('close')">退出</button>
      </span>
    </div>

    <div v-if="rows.length" class="open-history-groups">
      <template v-for="row in rendered" :key="row.key">
        <div v-if="row.type === 'header'" class="open-history-day">
          <span>{{ row.label }}</span>
          <span class="open-history-day-count">{{ row.count }}</span>
        </div>
        <button
          v-else
          type="button"
          class="open-history-item"
          :title="row.bookmark.url"
          @click="handleOpen(row.bookmark)"
        >
          <LazyIcon v-if="getIconUrl(row.bookmark)" :size="20">
            <img
              :src="getIconUrl(row.bookmark)"
              :alt="row.bookmark.name"
              loading="lazy"
              @error="handleIconError(row.bookmark)"
            />
          </LazyIcon>
          <span v-else class="open-history-letter">{{ row.bookmark.name.charAt(0) }}</span>
          <span class="open-history-name">{{ row.bookmark.name }}</span>
          <span class="open-history-time">{{ row.timeLabel }}</span>
        </button>
      </template>
      <div ref="sentinelRef" class="open-history-sentinel"></div>
    </div>
    <p v-else class="open-history-empty">还没有打开记录</p>

    <ConfirmDialog ref="confirmDialog" />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import ConfirmDialog from './ConfirmDialog.vue'
import LazyIcon from './LazyIcon.vue'
import { getIconUrl, handleIconError } from '../composables/useIcon'
import { useOpenHistory } from '../composables/useOpenHistory'
import { recordBookmarkOpen } from '../composables/useBookmarkOpen'
import { useIncrementalRender } from '../composables/useIncrementalRender'
import { OPEN_HISTORY_MAX_ENTRIES } from '../utils/openHistory'

const props = defineProps({
  bookmarks: { type: Array, default: () => [] }
})
const emit = defineEmits(['close'])

const maxEntries = OPEN_HISTORY_MAX_ENTRIES

const { groups, clearHistory } = useOpenHistory()
const confirmDialog = ref(null)

const bookmarkMap = computed(() => {
  const map = new Map()
  for (const b of props.bookmarks) map.set(Number(b.id), b)
  return map
})

// 已删除的书签不再出现在历史里（id 在当前书签集找不到就跳过）
const filteredGroups = computed(() => {
  const map = bookmarkMap.value
  return groups.value
    .map(group => ({
      ...group,
      items: group.items.filter(item => map.has(item.id))
    }))
    .filter(group => group.items.length)
})

const total = computed(() =>
  filteredGroups.value.reduce((sum, group) => sum + group.items.length, 0)
)

const trackedCount = computed(() => {
  const ids = new Set()
  for (const group of filteredGroups.value) {
    for (const item of group.items) ids.add(item.id)
  }
  return ids.size
})

// 扁平化供增量渲染：组头 + 条目
const rows = computed(() => {
  const list = []
  for (const group of filteredGroups.value) {
    list.push({ type: 'header', key: `h-${group.key}`, label: group.label, count: group.items.length })
    for (const item of group.items) {
      list.push({
        type: 'item',
        key: `i-${item.id}-${item.at}`,
        timeLabel: item.timeLabel,
        bookmark: bookmarkMap.value.get(item.id)
      })
    }
  }
  return list
})

// 内联视图随窗口滚动，滚动根为视口（不传 scrollRootRef）
const { sentinelRef, rendered, setup } = useIncrementalRender(rows, { pageSize: 60 })
onMounted(() => nextTick(setup))

const handleOpen = (bookmark) => {
  recordBookmarkOpen(bookmark.id)
  window.open(bookmark.url, '_blank')
}

const handleClear = async () => {
  const confirmed = await confirmDialog.value?.open('确定要清空全部打开历史吗？此操作不可恢复（只清历史，不影响卡片使用次数）。', '清空历史')
  if (!confirmed) return
  clearHistory()
}
</script>

<style scoped>
.open-history-view {
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
  padding-top: 1rem;
}

.open-history-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0.35rem 0 0.75rem;
  color: var(--nav-text-secondary);
  font-size: 0.8rem;
}

.open-history-bar strong {
  color: var(--nav-primary);
  font-variant-numeric: tabular-nums;
}

.open-history-bar-policy {
  margin-left: 4px;
  opacity: 0.75;
}

.open-history-bar-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.open-history-clear {
  padding: 4px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--nav-text-secondary);
  font-family: inherit;
  font-size: 0.75rem;
  cursor: pointer;
}

.open-history-clear:hover {
  color: var(--error);
  background: color-mix(in srgb, var(--error) 10%, transparent);
}

.open-history-exit {
  padding: 3px 12px;
  border: 1px solid var(--nav-border);
  border-radius: 999px;
  background: transparent;
  color: var(--nav-text-secondary);
  font-family: inherit;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.open-history-exit:hover {
  color: var(--nav-primary);
  border-color: var(--nav-primary);
  background: color-mix(in srgb, var(--nav-primary) 10%, transparent);
}

.open-history-groups {
  padding-bottom: 1rem;
}

.open-history-day {
  position: sticky;
  top: var(--nav-bar-height, 56px);
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 -6px;
  padding: 8px 8px 6px;
  background: var(--nav-glass);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--nav-text-secondary);
}

.open-history-day-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--nav-border);
  font-size: 0.58rem;
  font-weight: 600;
  line-height: 1;
}

.open-history-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--nav-text);
  font-family: inherit;
  font-size: 0.85rem;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}

.open-history-item:hover {
  background: var(--nav-card-hover);
}

.open-history-item img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.open-history-letter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--nav-primary) 14%, transparent);
  color: var(--nav-primary);
  font-size: 0.62rem;
  font-weight: 700;
  flex-shrink: 0;
}

.open-history-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.open-history-time {
  flex-shrink: 0;
  color: var(--nav-text-secondary);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.open-history-sentinel {
  height: 1px;
}

.open-history-empty {
  margin: 0;
  padding: 4rem 1rem;
  text-align: center;
  color: var(--nav-text-secondary);
  font-size: 0.875rem;
}

@media (max-width: 640px) {
  .open-history-bar {
    flex-wrap: wrap;
    row-gap: 6px;
  }
}
</style>