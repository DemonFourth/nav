<template>
  <div 
    ref="cardRef"
    class="nav-card-horizontal"
    :class="{
      'reorderable': reorderable,
      'drop-before': isDragOver && dropPosition === 'before',
      'drop-after': isDragOver && dropPosition === 'after'
    }"
    @click="handleCardClick"
    @dragover.prevent="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
    v-tooltip="shouldShowTitle ? hoverTitle : ''"
  >
    <!-- 第一行：图标 + 名称 + 描述 -->
    <div class="nav-card-top">
      <div class="nav-card-icon">
        <LazyIcon v-if="getIconUrl(bookmark)" :size="40">
          <img
            :src="getIconUrl(bookmark)"
            :alt="bookmark.name"
            loading="lazy"
            @error="handleIconError(bookmark)"
          />
        </LazyIcon>
        <div v-else class="letter-icon">
          {{ bookmark.name.charAt(0) }}
        </div>
      </div>
      <div class="nav-card-info">
        <h3 ref="titleRef" class="nav-card-title">{{ bookmark.name }}</h3>
        <p v-if="bookmark.description" ref="descRef" class="nav-card-description">
          {{ bookmark.description }}
        </p>
      </div>
    </div>
    
    <!-- 第二行：标签 + URL -->
    <div class="nav-card-bottom">
      <div v-if="bookmark.tags && bookmark.tags.trim()" class="nav-card-tags">
        <span 
          v-for="(tag, index) in visibleTags" 
          :key="index"
          class="tag-badge"
          @click.stop="handleTagClick(tag)"
        >
          {{ tag }}
        </span>
        <span 
          v-if="remainingCount > 0" 
          class="tag-badge more-tags"
          @click.stop="toggleExpand"
        >
          {{ expanded ? '收起' : `+${remainingCount}` }}
        </span>
      </div>
      <div class="nav-card-url">
        <span
          v-if="linkMeta.label"
          class="link-health-dot"
          :style="{ background: linkMeta.color }"
          role="img"
          :aria-label="'链接状态：' + linkMeta.label"
        ></span>
        <span v-else class="link-health-dot link-health-dot-empty" aria-hidden="true"></span>
        <span ref="urlRef" class="nav-card-url-text">{{ bookmark.url }}</span>
        <!-- 本机使用次数：今天·总计，未打开过则不占位 -->
        <span
          v-if="clickSummary.total > 0"
          class="nav-card-click-count"
          role="img"
          :aria-label="`使用：今天 ${clickSummary.today} 次，共 ${clickSummary.total} 次`"
        ><span class="cnt-today">{{ clickSummary.today }}</span><span class="cnt-sep">·</span><span class="cnt-total">{{ clickSummary.total }}</span></span>
      </div>
      <div v-if="bookmark.notes && bookmark.notes.trim()" ref="notesRef" class="nav-card-notes">
        {{ bookmark.notes }}
      </div>
    </div>
    
    <!-- 详情按钮 -->
    <button 
      v-if="isAuthenticated" 
      class="nav-card-detail-btn" 
      @click.stop="handleShowDetail"
      v-tooltip="'查看详情'"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="16" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>
    </button>

    <!-- 排序拖拽把手：hover 卡片时显现，仅可排序状态下出现 -->
    <div
      v-if="reorderable"
      class="nav-card-drag-handle"
      draggable="true"
      @dragstart="handleDragStart"
      @dragend="handleDragEnd"
      @click.stop
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="9" cy="6" r="1"/>
        <circle cx="15" cy="6" r="1"/>
        <circle cx="9" cy="12" r="1"/>
        <circle cx="15" cy="12" r="1"/>
        <circle cx="9" cy="18" r="1"/>
        <circle cx="15" cy="18" r="1"/>
      </svg>
    </div>

    <!-- 插入位置文字提示 -->
    <div v-if="isDragOver" class="nav-drag-cue" :class="dropPosition">
      {{ dropPosition === 'before' ? '插入左侧' : '插入右侧' }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUpdated, onUnmounted, nextTick } from 'vue'
import { getIconUrl, handleIconError } from '../composables/useIcon'
import { useLinkHealth } from '../composables/useLinkHealth'
import { useClickStats } from '../composables/useClickStats'
import { recordBookmarkOpen } from '../composables/useBookmarkOpen'
import { linkStateMeta, formatCheckedAt } from '../utils/linkHealth'
import LazyIcon from './LazyIcon.vue'

const props = defineProps({
  bookmark: {
    type: Object,
    required: true
  },
  isAuthenticated: {
    type: Boolean,
    default: false
  },
  reorderable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'tag-click',
  'show-detail',
  'dragstart',
  'dragend',
  'drop'
])

const isDragOver = ref(false)
const dropPosition = ref('after')
let dragPreviewEl = null

const expanded = ref(false)
const MAX_VISIBLE_TAGS = 6

const cardRef = ref(null)
const titleRef = ref(null)
const descRef = ref(null)
const urlRef = ref(null)
const notesRef = ref(null)
const isTitleTruncated = ref(false)
const isDescTruncated = ref(false)
const isUrlTruncated = ref(false)
const isNotesTruncated = ref(false)
let resizeObserver = null

// 死链检测状态（结果由浏览器扩展写入 localStorage，这里只读缓存）
const { hasExtension, checksEnabled, stateOf, reasonOf, checkedAtOf } = useLinkHealth()
// 本机点击统计（localStorage，不经过后端）
const { summaryOf } = useClickStats()
const clickSummary = computed(() => summaryOf(props.bookmark.id))
// 关掉检测或没装扩展时，残留缓存也不再显示圆点
const linkState = computed(() => {
  if (!checksEnabled.value || !hasExtension.value) return ''
  return stateOf(props.bookmark.url)
})
const reasonText = computed(() => (linkState.value ? reasonOf(props.bookmark.url) || '' : ''))
const linkMeta = computed(() => linkStateMeta(linkState.value))

// 状态正常时绿点自解释，不额外弹 tooltip；异常状态才并入卡片 tooltip 说明原因
// 任一文本被截断（标题/描述/URL/备注）或状态异常时显示，保证用户能看到被省略的完整内容
// 有本机使用记录时也显示，让「打开次数」有个入口（悬停 500ms 才出现）
const shouldShowTitle = computed(
  () =>
    isTitleTruncated.value ||
    isDescTruncated.value ||
    isUrlTruncated.value ||
    isNotesTruncated.value ||
    (!!linkState.value && linkState.value !== 'ok') ||
    clickSummary.value.total > 0
)

function checkTruncation() {
  nextTick(() => {
    const titleEl = titleRef.value
    const descEl = descRef.value
    const urlEl = urlRef.value
    const notesEl = notesRef.value
    isTitleTruncated.value = titleEl ? titleEl.scrollWidth > titleEl.clientWidth : false
    isDescTruncated.value = descEl ? descEl.scrollHeight > descEl.clientHeight : false
    isUrlTruncated.value = urlEl ? urlEl.scrollWidth > urlEl.clientWidth : false
    isNotesTruncated.value = notesEl ? notesEl.scrollWidth > notesEl.clientWidth : false
  })
}

onMounted(() => {
  checkTruncation()
  // 卡片宽度随窗口/列数变化时重算截断，避免“变窄后仍不弹 tooltip”
  if (window.ResizeObserver && cardRef.value) {
    resizeObserver = new ResizeObserver(checkTruncation)
    resizeObserver.observe(cardRef.value)
  }
})
onUpdated(checkTruncation)
onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

// 标签相关
const parsedTags = computed(() => {
  if (!props.bookmark.tags) return []
  return props.bookmark.tags.split(',').map(t => t.trim()).filter(Boolean)
})

const visibleTags = computed(() => {
  if (expanded.value) {
    return parsedTags.value
  }
  return parsedTags.value.slice(0, MAX_VISIBLE_TAGS)
})

const remainingCount = computed(() => {
  return Math.max(0, parsedTags.value.length - MAX_VISIBLE_TAGS)
})

const toggleExpand = () => {
  expanded.value = !expanded.value
}

// Tooltip
const hoverTitle = computed(() => {
  const parts = []
  if (props.bookmark.name) parts.push(`名称：${props.bookmark.name}`)
  if (props.bookmark.url) parts.push(`地址：${props.bookmark.url}`)
  if (props.bookmark.description) parts.push(`描述：${props.bookmark.description}`)
  if (props.bookmark.tags && props.bookmark.tags.trim()) parts.push(`标签：${props.bookmark.tags}`)
  if (props.bookmark.notes && props.bookmark.notes.trim()) parts.push(`备注：${props.bookmark.notes}`)
  if (linkMeta.value.label) {
    const when = formatCheckedAt(checkedAtOf(props.bookmark.url))
    parts.push(
      `状态：${linkMeta.value.label}${reasonText.value ? ' · ' + reasonText.value : ''}${when ? ' · 检测于 ' + when : ''}`
    )
  }
  if (clickSummary.value.total > 0) {
    const s = clickSummary.value
    parts.push(`使用：打开 ${s.total} 次${s.today ? ` · 今天 ${s.today} 次` : ''}`)
  }
  return parts.join('\n')
})

// 事件处理
const handleCardClick = () => {
  recordBookmarkOpen(props.bookmark.id)
  window.open(props.bookmark.url, '_blank')
}

const handleTagClick = (tag) => {
  emit('tag-click', tag)
}

const handleShowDetail = () => {
  emit('show-detail', { tag: null, bookmark: props.bookmark })
}

// 排序拖拽：仅可排序状态生效
const createDragPreview = () => {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;padding:8px 14px;border-radius:10px;background:var(--nav-bg);border:1px solid var(--nav-border);box-shadow:0 12px 32px var(--shadow-lg);color:var(--nav-text);font-size:13px;font-weight:600;white-space:nowrap;z-index:100000;'
  el.textContent = props.bookmark.name
  document.body.appendChild(el)
  return el
}

const removeDragPreview = () => {
  if (dragPreviewEl?.parentNode) {
    dragPreviewEl.parentNode.removeChild(dragPreviewEl)
    dragPreviewEl = null
  }
}

const handleDragStart = (e) => {
  if (!props.reorderable) return
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('bookmarkId', props.bookmark.id.toString())
  e.dataTransfer.setData('bookmarkData', JSON.stringify({
    id: props.bookmark.id,
    category_id: props.bookmark.category_id,
    name: props.bookmark.name
  }))
  emit('dragstart', props.bookmark)
  dragPreviewEl = createDragPreview()
  e.dataTransfer.setDragImage(dragPreviewEl, 30, 12)
}

const handleDragEnd = () => {
  isDragOver.value = false
  removeDragPreview()
  emit('dragend', props.bookmark.id)
}

const handleDragOver = (e) => {
  if (!props.reorderable) return
  e.preventDefault()
  const rect = e.currentTarget.getBoundingClientRect()
  // Grid 布局：按水平中线判断插入到卡片左(before)/右(after)，随指针实时切换
  dropPosition.value = (e.clientX - rect.left) < rect.width / 2 ? 'before' : 'after'
  isDragOver.value = true
}

const handleDragLeave = (e) => {
  if (!props.reorderable) return
  // 移入卡片内部子元素（图标/文字）时不算离开，避免高亮闪烁
  const toEl = e.relatedTarget
  if (toEl && e.currentTarget.contains(toEl)) return
  isDragOver.value = false
}

const handleDrop = (e) => {
  if (!props.reorderable) return
  e.preventDefault()
  e.stopPropagation()
  const draggedId = e.dataTransfer.getData('bookmarkId')
  if (!draggedId) return
  let draggedBookmarkData = null
  const str = e.dataTransfer.getData('bookmarkData')
  if (str) {
    try { draggedBookmarkData = JSON.parse(str) } catch (err) {}
  }
  emit('drop', {
    draggedId: parseInt(draggedId, 10),
    targetId: props.bookmark.id,
    position: dropPosition.value,
    draggedBookmark: draggedBookmarkData
  })
  isDragOver.value = false
}
</script>

<style scoped>
.nav-card-horizontal {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--nav-border);
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: 100px;
  max-width: 300px;
  overflow: hidden;
}

.nav-card-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.nav-card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-card-bottom {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nav-card-horizontal::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--nav-primary) 5%, transparent) 0%, color-mix(in srgb, var(--primary) 3%, transparent) 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.4s;
  pointer-events: none;
}

.nav-card-horizontal::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 13px;
  background: conic-gradient(from 0deg at 50% 50%,
    transparent 0deg, color-mix(in srgb, var(--nav-primary) 18%, transparent) 45deg,
    transparent 90deg, transparent 270deg,
    color-mix(in srgb, var(--primary) 12%, transparent) 315deg, transparent 360deg
  );
  opacity: 0;
  transition: opacity 0.5s;
  pointer-events: none;
  mask: linear-gradient(#000, #000) content-box, linear-gradient(#000, #000);
  mask-composite: exclude;
  -webkit-mask: linear-gradient(#000, #000) content-box, linear-gradient(#000, #000);
  -webkit-mask-composite: xor;
  padding: 1px;
}

.nav-card-horizontal:hover {
  background: var(--nav-card-hover);
  transform: translateY(-4px);
  box-shadow: 0 12px 40px -8px var(--shadow-lg), 0 0 0 1px color-mix(in srgb, var(--nav-primary) 12%, transparent);
  border-color: color-mix(in srgb, var(--nav-primary) 20%, transparent);
}

.nav-card-horizontal:hover::before { opacity: 1; }
.nav-card-horizontal:hover::after { opacity: 1; }

.nav-card-horizontal:active {
  transform: translateY(-1px) scale(0.98);
}

.nav-card-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--nav-card-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 4px 12px var(--shadow);
}

.nav-card-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.letter-icon {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: white;
  font-weight: 700;
  font-size: 0.875rem;
}

.nav-card-horizontal:hover .nav-card-icon {
  transform: scale(1.08);
}

.nav-card-horizontal:hover .nav-card-title {
  color: var(--nav-primary);
}

.nav-card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--nav-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.3s ease;
  /* 只在标题上让位给右上角按钮，描述可以用满整宽 */
  padding-right: 28px;
}

.nav-card-description {
  font-size: 14px;
  color: var(--nav-text-secondary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.nav-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-badge {
  padding: 2px 8px;
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  color: var(--nav-primary);
  border: none;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 500;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.tag-badge:hover {
  background: color-mix(in srgb, var(--nav-primary) 25%, transparent);
}

.tag-badge.more-tags {
  cursor: pointer;
  background: var(--nav-card-bg);
  color: var(--nav-text-secondary);
}

.tag-badge.more-tags:hover {
  background: var(--nav-card-hover);
  color: var(--nav-text);
}

.nav-card-url {
  font-size: 12px;
  color: var(--nav-text-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.nav-card-url-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 本机使用次数：今天·总计，胶囊样式，贴 URL 行右端 */
.nav-card-click-count {
  flex-shrink: 0;
  margin-left: auto;
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  padding: 2px 7px;
  border-radius: 8px;
  font-size: 11px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  color: var(--nav-text-secondary);
  background: color-mix(in srgb, var(--nav-primary) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--nav-primary) 16%, transparent);
}

.nav-card-click-count .cnt-today {
  color: var(--nav-primary);
  font-weight: 600;
}

.nav-card-click-count .cnt-sep {
  opacity: 0.4;
}

/* 死链检测圆点：位置固定，未检测时用同尺寸透明占位保证 URL 不抖动 */
.link-health-dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.link-health-dot-empty {
  background: transparent;
}

.nav-card-notes {
  font-size: 14px;
  color: var(--nav-text-secondary);
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-card-detail-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--nav-card-bg);
  border: none;
  color: var(--nav-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.2s ease;
  z-index: 10;
}

.nav-card-detail-btn svg {
  width: 14px;
  height: 14px;
}

.nav-card-horizontal:hover .nav-card-detail-btn {
  opacity: 1;
}

.nav-card-detail-btn:hover {
  background: color-mix(in srgb, var(--nav-primary) 45%, transparent);
  color: var(--nav-text);
  transform: scale(1.1);
}

/* 排序拖拽把手 */
.reorderable .nav-card-title {
  padding-right: 68px;
}

.nav-card-drag-handle {
  position: absolute;
  top: 12px;
  right: 42px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  background: var(--nav-card-bg);
  color: var(--nav-text-secondary);
  cursor: grab;
  opacity: 0;
  transition: opacity 0.2s ease, background 0.2s ease, color 0.2s ease;
  z-index: 11;
}

.nav-card-drag-handle svg {
  width: 15px;
  height: 15px;
}

.nav-card-horizontal:hover .nav-card-drag-handle {
  opacity: 1;
}

/* 触屏没有 hover，原生拖拽也不可用，把手不渲染交互区 */
@media (hover: none) {
  .nav-card-drag-handle {
    display: none;
  }
}

.nav-card-drag-handle:hover {
  background: color-mix(in srgb, var(--nav-primary) 20%, transparent);
  color: var(--nav-primary);
}

.nav-card-drag-handle:active {
  cursor: grabbing;
}

.nav-card-horizontal.drop-before {
  outline: 2px solid var(--nav-primary);
  outline-offset: 3px;
  box-shadow: inset 5px 0 0 0 var(--nav-primary);
}

.nav-card-horizontal.drop-after {
  outline: 2px solid var(--nav-primary);
  outline-offset: 3px;
  box-shadow: inset -5px 0 0 0 var(--nav-primary);
}

/* 插入位置文字提示 */
.nav-drag-cue {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  padding: 2px 10px;
  border-radius: 9999px;
  background: var(--nav-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  z-index: 12;
  pointer-events: none;
  box-shadow: 0 2px 10px color-mix(in srgb, var(--nav-primary) 40%, transparent);
}

.nav-drag-cue.before {
  left: 40px;
}

.nav-drag-cue.after {
  right: 40px;
}
</style>
