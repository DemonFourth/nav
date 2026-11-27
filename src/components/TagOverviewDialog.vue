<template>
  <BaseDialog
    :show="show"
    title="全部标签"
    max-width="min(1080px, 80vw)"
    body-padding="0.625rem 1.25rem 1.25rem"
    body-fill
    @close="emit('close')"
  >
    <div class="tag-overview is-grow">
      <div v-if="activeTags.length" class="tag-overview-selected">
        <span class="tag-overview-selected-label">已选</span>
        <span v-for="name in activeTags" :key="name" class="tag-overview-chip">
          <span class="tag-overview-chip-name">{{ displayName(name) }}</span>
          <button
            type="button"
            class="tag-overview-chip-remove"
            :aria-label="`取消 ${displayName(name)}`"
            @click="emit('toggle', name)"
          >×</button>
        </span>
      </div>

      <div class="tag-overview-toolbar">
        <div class="tag-overview-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref="searchInputRef"
            v-model="query"
            type="text"
            placeholder="搜索标签…"
            aria-label="搜索标签"
          />
        </div>
        <div class="tag-overview-sort">
          <button :class="{ active: sortBy === 'count' }" :aria-pressed="sortBy === 'count'" @click="sortBy = 'count'">数量 ↓</button>
          <button :class="{ active: sortBy === 'name' }" :aria-pressed="sortBy === 'name'" @click="sortBy = 'name'">名称</button>
        </div>
      </div>

      <div v-if="list.length" class="tag-overview-list">
        <button
          v-for="tag in list"
          :key="tag.name"
          class="tag-overview-item"
          :class="{ active: isActive(tag.name) }"
          :aria-pressed="isActive(tag.name)"
          @click="emit('toggle', tag.name)"
        >
          <span class="tag-overview-name">{{ tag.name }}</span>
          <span class="tag-overview-count">{{ tag.count }}</span>
        </button>
      </div>
      <p v-else class="tag-overview-empty">没有匹配的标签</p>
    </div>

    <template #footer>
      <div class="tag-overview-footer">
        <span>
          <template v-if="activeTags.length">
            已选 {{ activeTags.length }} 个 · 当前命中 {{ matchCount }} 个书签
          </template>
          <template v-else>
            共 {{ tags.length }} 个标签 · 覆盖 {{ bookmarkCount }} 个书签
          </template>
        </span>
        <span class="tag-overview-actions">
          <span class="tag-overview-hint">点标签累加筛选 · 再点取消</span>
          <button class="tag-overview-done" @click="emit('close')">完成</button>
        </span>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import BaseDialog from './BaseDialog.vue'
import { filterAndSortTags } from '../utils/tagBrowse.js'

const props = defineProps({
  show: { type: Boolean, default: false },
  tags: { type: Array, default: () => [] },
  activeTags: { type: Array, default: () => [] },
  bookmarkCount: { type: Number, default: 0 },
  matchCount: { type: Number, default: 0 }
})
const emit = defineEmits(['close', 'toggle'])

const query = ref('')
const sortBy = ref('count')
const searchInputRef = ref(null)

const list = computed(() => filterAndSortTags(props.tags, query.value, sortBy.value))
const isActive = (name) =>
  props.activeTags.some(tag => tag.toLowerCase() === name.toLowerCase())

// 卡片标签可能是任意大小写写法，已选区统一显示规范写法
const canonicalNames = computed(() => new Map(
  props.tags.map(tag => [tag.name.toLowerCase(), tag.name])
))
const displayName = (name) => canonicalNames.value.get(String(name).toLowerCase()) ?? name

watch(() => props.show, (visible) => {
  if (!visible) return
  // 每次打开重置为「数量」排序并清空搜索，便于键盘用户直接输入
  query.value = ''
  sortBy.value = 'count'
  nextTick(() => searchInputRef.value?.focus())
})
</script>

<style scoped>
.tag-overview {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.tag-overview-selected {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--nav-border);
}
.tag-overview-selected-label {
  flex-shrink: 0;
  font-size: 0.72rem;
  color: var(--nav-text-secondary);
}
.tag-overview-chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 22px;
  padding: 0 3px 0 8px;
  border: 1px solid color-mix(in srgb, var(--nav-primary) 35%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--nav-primary) 10%, transparent);
  color: var(--nav-primary);
  font-size: 0.72rem;
  font-weight: 600;
}
.tag-overview-chip-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tag-overview-chip-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 0.8rem;
  line-height: 1;
  cursor: pointer;
  opacity: 0.65;
}
.tag-overview-chip-remove:hover,
.tag-overview-chip-remove:focus-visible {
  background: color-mix(in srgb, var(--nav-primary) 22%, transparent);
  opacity: 1;
}
.tag-overview-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.tag-overview-search {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 9px;
  border: 1px solid var(--nav-border);
  border-radius: 6px;
  color: var(--nav-text-secondary);
}
.tag-overview-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--nav-text);
  font-size: 0.8rem;
  outline: none;
}
.tag-overview-search input::placeholder {
  color: var(--nav-text-secondary);
  opacity: 0.75;
}
.tag-overview-sort {
  display: flex;
  gap: 2px;
}
.tag-overview-sort button {
  padding: 4px 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--nav-text-secondary);
  font-size: 0.72rem;
  cursor: pointer;
}
.tag-overview-sort button.active {
  color: var(--nav-primary);
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
}
.tag-overview-list {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 2px 8px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.tag-overview-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 7px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--nav-text-secondary);
  font-family: inherit;
  font-size: 0.76rem;
  text-align: left;
  cursor: pointer;
}
.tag-overview-item:hover {
  background: var(--nav-card-hover);
}
.tag-overview-item.active {
  color: #fff;
  background: var(--nav-primary);
  font-weight: 600;
}
.tag-overview-item.active:hover {
  background: color-mix(in srgb, var(--nav-primary) 85%, #0b2545);
}
.tag-overview-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tag-overview-count {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--nav-border);
  font-size: 0.55rem;
  font-weight: 600;
  line-height: 1;
  color: var(--nav-text-secondary);
}
.tag-overview-item.active .tag-overview-count {
  background: rgba(255, 255, 255, 0.24);
  color: #fff;
}
.tag-overview-empty {
  padding: 2rem 0;
  margin: 0;
  text-align: center;
  color: var(--nav-text-secondary);
  font-size: 0.8rem;
}
.tag-overview-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  font-size: 0.72rem;
  color: var(--nav-text-secondary);
}
.tag-overview-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.tag-overview-done {
  padding: 4px 12px;
  border: 1px solid color-mix(in srgb, var(--nav-primary) 35%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  color: var(--nav-primary);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}
.tag-overview-done:hover {
  background: color-mix(in srgb, var(--nav-primary) 20%, transparent);
}
@media (max-width: 640px) {
  .tag-overview-list {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  }
  .tag-overview-footer {
    flex-wrap: wrap;
  }
  .tag-overview-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
