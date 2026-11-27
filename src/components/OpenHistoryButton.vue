<template>
  <button
    class="open-history-fab"
    type="button"
    aria-label="最近打开"
    v-tooltip="'最近打开的书签'"
    @click="showDialog = true"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" stroke-linecap="round" />
    </svg>
  </button>

  <BaseDialog :show="showDialog" title="最近打开" max-width="560px" body-fill @close="showDialog = false">
    <div v-if="rows.length" ref="listRef" class="open-history-list is-grow">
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

    <template #footer>
      <div class="open-history-footer">
        <button
          v-if="rows.length"
          type="button"
          class="open-history-clear"
          @click="handleClear"
        >清空记录</button>
        <button type="button" class="btn-secondary-sm" @click="showDialog = false">完成</button>
      </div>
    </template>
  </BaseDialog>

  <ConfirmDialog ref="confirmDialog" />
</template>

<script setup>
import { computed, ref } from 'vue'
import BaseDialog from './BaseDialog.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import LazyIcon from './LazyIcon.vue'
import { getIconUrl, handleIconError } from '../composables/useIcon'
import { useOpenHistory } from '../composables/useOpenHistory'
import { recordBookmarkOpen } from '../composables/useBookmarkOpen'
import { useIncrementalRender } from '../composables/useIncrementalRender'

const props = defineProps({
  bookmarks: { type: Array, default: () => [] }
})

const { groups, clearHistory } = useOpenHistory()

const showDialog = ref(false)
const listRef = ref(null)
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

const { sentinelRef, rendered } = useIncrementalRender(rows, {
  pageSize: 60,
  scrollRootRef: listRef,
  activateWhen: () => showDialog.value
})

const handleOpen = (bookmark) => {
  recordBookmarkOpen(bookmark.id)
  window.open(bookmark.url, '_blank')
}

const handleClear = async () => {
  const confirmed = await confirmDialog.value?.open('确定要清空全部打开记录吗？此操作不可恢复。', '清空记录')
  if (!confirmed) return
  clearHistory()
}
</script>

<style scoped>
.open-history-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 150;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--nav-primary) 22%, transparent);
  background: var(--nav-glass);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
  color: var(--nav-text-secondary);
  cursor: pointer;
  box-shadow: 0 8px 24px var(--shadow-lg);
  transition: transform 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.open-history-fab:hover {
  color: var(--nav-primary);
  border-color: color-mix(in srgb, var(--nav-primary) 45%, transparent);
  transform: translateY(-2px);
}

.open-history-fab:active {
  transform: translateY(0);
}

.open-history-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 96px;
  margin: -4px -6px;
  padding: 0 6px;
}

.open-history-day {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 2px;
  background: var(--nav-bg);
  font-size: 0.72rem;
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
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--nav-text);
  font-family: inherit;
  font-size: 0.8rem;
  text-align: left;
  cursor: pointer;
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
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
}

.open-history-sentinel {
  height: 1px;
}

.open-history-empty {
  padding: 2rem 0;
  margin: 0;
  text-align: center;
  color: var(--nav-text-secondary);
  font-size: 0.8rem;
}

.open-history-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.open-history-clear {
  margin-right: auto;
  padding: 6px 10px;
  border: 0;
  border-radius: 6px;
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
</style>
