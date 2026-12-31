<template>
  <div class="nav-card-grid">
    <div v-if="totalCount > 0 || showAddCard" :class="[isGrouped ? 'card-groups' : 'cards-container', animationClass, { 'grid-append': gridAppendActive, 'with-index': !isGrouped && showIndex }]" @dragover.prevent="handleGridDragOver" @drop="handleGridDrop">
      <template v-for="group in displayGroups" :key="group.key">
        <button
          v-if="group.categoryId !== undefined"
          type="button"
          class="card-group-header"
          :class="{ 'is-clickable': group.categoryId !== null }"
          :disabled="group.categoryId === null"
          @click="handleGroupClick(group)"
        >
          <span class="card-group-path">
            <span v-if="group.parentText" class="card-group-parent">{{ group.parentText }} / </span>
            <span class="card-group-leaf">{{ group.leaf }}</span>
          </span>
          <span class="card-group-count">{{ group.bookmarks.length }}</span>
        </button>

        <div v-if="isGrouped" class="cards-container">
          <div
            v-for="(bookmark, index) in group.bookmarks"
            :key="bookmark.id"
            class="card-slot"
          >
            <div v-if="bookmark.is_private" class="card-badges">
              <span class="card-private-top" :style="getIndexStyle(index)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                私密
              </span>
            </div>
            <span v-if="bookmark.is_private" class="card-private" :style="getIndexStyle(index)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              私密
            </span>
            <NavCard
              :bookmark="bookmark"
              :isAuthenticated="isAuthenticated"
              :reorderable="reorderable"
              :style="getCardStyle(index)"
              @tag-click="handleTagClick"
              @show-detail="handleShowDetail"
              @dragstart="handleDragStart"
              @dragend="handleDragEnd"
              @drop="handleCardDrop"
            />
          </div>
        </div>
        <template v-else>
          <div
            v-for="(bookmark, index) in group.bookmarks"
            :key="bookmark.id"
            class="card-slot"
          >
            <div v-if="showIndex || bookmark.is_private" class="card-badges">
              <span
                v-if="showIndex"
                class="card-index"
                :style="getIndexStyle(index)"
                aria-hidden="true"
              >{{ index + 1 }}</span>
              <span v-if="bookmark.is_private" class="card-private-top" :style="getIndexStyle(index)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                私密
              </span>
            </div>
            <NavCard
              :bookmark="bookmark"
              :isAuthenticated="isAuthenticated"
              :reorderable="reorderable"
              :style="getCardStyle(index)"
              @tag-click="handleTagClick"
              @show-detail="handleShowDetail"
              @dragstart="handleDragStart"
              @dragend="handleDragEnd"
              @drop="handleCardDrop"
            />
            <span v-if="bookmark.is_private" class="card-private" :style="getIndexStyle(index)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              私密
            </span>
          </div>
          <button
            v-if="showAddCard && !isGrouped"
            type="button"
            class="nav-add-card"
            @click="emit('add-bookmark')"
          >
            <span class="nav-add-card-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M12 5v14M5 12h14"/>
              </svg>
            </span>
            <span class="nav-add-card-title">新增书签</span>
            <span v-if="addCardHint" class="nav-add-card-hint">{{ addCardHint }}</span>
          </button>
          <div v-if="gridAppendActive" class="nav-grid-append-cue">移动到末尾</div>
        </template>
      </template>
    </div>

    <div v-else class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
      <p>{{ emptyText }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import NavCard from './NavCard.vue'
import { useSettings } from '../composables/useSettings'
import { useTheme } from '../composables/useTheme'

const props = defineProps({
  bookmarks: {
    type: Array,
    default: () => []
  },
  isAuthenticated: {
    type: Boolean,
    default: false
  },
  reorderable: {
    type: Boolean,
    default: false
  },
  groups: {
    type: Array,
    default: null
  },
  emptyText: {
    type: String,
    default: '该分类下暂无书签'
  },
  showAddCard: {
    type: Boolean,
    default: false
  },
  addCardHint: {
    type: String,
    default: ''
  },
  // 在卡片左上角显示当前视图位次（仅分类浏览时开启）
  showIndex: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['tag-click', 'show-detail', 'dragstart', 'dragend', 'reorder', 'group-click', 'add-bookmark'])

const gridAppendActive = ref(false)

const isGrouped = computed(() => props.groups !== null)
const displayGroups = computed(() =>
  isGrouped.value
    ? props.groups
    : [{ key: '__flat__', categoryId: undefined, bookmarks: props.bookmarks }]
)
const totalCount = computed(() =>
  displayGroups.value.reduce((sum, group) => sum + group.bookmarks.length, 0)
)

const { navCardBlur, navCardOpacity } = useSettings()
const { isDark } = useTheme()

const animationClass = ref('')

watch(() => props.bookmarks.length, (newLen, oldLen) => {
  if (newLen > 0 && newLen !== oldLen) {
    animationClass.value = ''
    requestAnimationFrame(() => {
      animationClass.value = 'animate-slideUp'
    })
  }
})

function getCardStyle(index) {
  const baseAlpha = isDark.value ? 0.15 : 0.85
  const opacityFactor = navCardOpacity.value / 100
  const effectiveAlpha = baseAlpha * opacityFactor
  const style = {
    backdropFilter: `blur(${navCardBlur.value}px)`,
    WebkitBackdropFilter: `blur(${navCardBlur.value}px)`,
    background: `rgba(${isDark.value ? '0, 0, 0' : '255, 255, 255'}, ${effectiveAlpha})`
  }
  if (animationClass.value) {
    style.animationDelay = `${Math.min(0.03 + index * 0.035, 0.8)}s`
  }
  return style
}

// 序号跟着卡片一起入场，避免卡片滑入时角标已经停在终点
function getIndexStyle(index) {
  if (!animationClass.value) return undefined
  return { animationDelay: `${Math.min(0.03 + index * 0.035, 0.8)}s` }
}

const handleTagClick = (tag) => {
  emit('tag-click', tag)
}

const handleShowDetail = (payload) => {
  emit('show-detail', payload)
}

const handleGroupClick = (group) => {
  if (!group || group.categoryId == null) return
  emit('group-click', group)
}

// 排序拖拽：drop 时按 dropInfo 计算重排 items（仅当前分类内排序）
const handleCardDrop = (dropInfo) => {
  if (isGrouped.value) return
  if (!dropInfo || dropInfo.draggedId === dropInfo.targetId) {
    return
  }
  const draggedIndex = props.bookmarks.findIndex(b => b.id === dropInfo.draggedId)
  const targetIndex = props.bookmarks.findIndex(b => b.id === dropInfo.targetId)
  if (draggedIndex === -1 || targetIndex === -1) {
    return
  }
  const bookmarksCopy = [...props.bookmarks]
  let insertIndex = dropInfo.position === 'after' ? targetIndex + 1 : targetIndex
  const [removed] = bookmarksCopy.splice(draggedIndex, 1)
  if (draggedIndex < insertIndex) insertIndex -= 1
  bookmarksCopy.splice(insertIndex, 0, removed)
  // 拖到相邻卡片的"无变化侧"时顺序没变，跳过写库
  const sameOrder = bookmarksCopy.every((b, index) => b.id === props.bookmarks[index].id)
  if (sameOrder) return
  const items = bookmarksCopy.map((b, index) => ({ id: b.id, position: index }))
  emit('reorder', items)
}

// 拖拽生命周期：向上转发，供父级在拖拽时隐藏顶部菜单
const handleDragStart = () => {
  emit('dragstart')
}

const handleDragEnd = () => {
  emit('dragend')
}

// 拖到卡片网格空白区域：把拖拽卡片移动到末尾（底部）
const handleGridDragOver = (e) => {
  if (!props.reorderable || isGrouped.value) return
  const onCard = !!(e.target && e.target.closest && e.target.closest('.nav-card-horizontal'))
  gridAppendActive.value = !onCard
}

const handleGridDrop = (e) => {
  if (!props.reorderable || isGrouped.value) return
  gridAppendActive.value = false
  const draggedId = e.dataTransfer?.getData('bookmarkId')
  if (!draggedId) return
  const id = parseInt(draggedId, 10)
  if (!props.bookmarks.some(b => b.id === id)) return
  if (props.bookmarks[props.bookmarks.length - 1]?.id === id) return
  const others = props.bookmarks.filter(b => b.id !== id)
  const dragged = props.bookmarks.find(b => b.id === id)
  const items = [...others, dragged].map((b, index) => ({ id: b.id, position: index }))
  emit('reorder', items)
}
</script>

<style scoped>
.nav-card-grid {
  width: 100%;
  display: flex;
  justify-content: center;
}

.cards-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 300px));
  gap: 16px;
  justify-content: center;
  width: 100%;
  position: relative;
}

.card-groups {
  width: 100%;
}

/* 分组视图没有序号，私密徽标同样骑在上边框线上，顶部留出溢出空间 */
.card-groups .cards-container {
  padding-top: 10px;
}

.card-group-header {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  margin: 16px 0 9px;
  padding: 0;
  background: none;
  border: 0;
  font-family: inherit;
  text-align: left;
}

.card-group-header:first-child {
  margin-top: 12px;
}

.card-group-header:disabled {
  cursor: default;
}

.card-group-header:focus-visible {
  outline: 2px solid var(--nav-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

.card-group-header .card-group-path {
  min-width: 0;
  font-size: 0.78rem;
  color: var(--nav-text);
  overflow-wrap: anywhere;
}

.card-group-header .card-group-parent {
  color: var(--nav-text-secondary);
}

.card-group-header .card-group-leaf {
  font-weight: 600;
}

.card-group-header .card-group-count {
  flex-shrink: 0;
  font-size: 0.55rem;
  font-weight: 600;
  color: var(--nav-text-secondary);
  background: var(--nav-border);
  border-radius: 999px;
  padding: 1px 6px;
}

.card-group-header.is-clickable {
  cursor: pointer;
}

.card-group-header.is-clickable:hover .card-group-leaf {
  color: var(--nav-primary);
}

.cards-container.grid-append {
  outline: 2px dashed color-mix(in srgb, var(--nav-primary) 50%, transparent);
  outline-offset: 6px;
  border-radius: 12px;
}

/* 序号角标骑在卡片边框左上角，给第一行留出溢出空间 */
.cards-container.with-index {
  padding-top: 10px;
}

.card-slot {
  position: relative;
  display: flex;
  min-width: 0;
}

/* 包一层定位容器后，卡片需要自己撑满格子（原本由 grid 拉伸） */
.card-slot :deep(.nav-card-horizontal) {
  width: 100%;
}

.card-badges {
  position: absolute;
  top: -10px;
  left: -10px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  pointer-events: none;
}

.card-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  border: 1px solid var(--nav-border);
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(10px) saturate(1.3);
  -webkit-backdrop-filter: blur(10px) saturate(1.3);
  color: color-mix(in srgb, var(--nav-primary) 60%, var(--nav-text));
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  pointer-events: none;
  user-select: none;
  transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.28s ease,
              border-color 0.28s ease,
              background-color 0.28s ease,
              color 0.28s ease;
}

html.dark .card-index {
  background: rgba(20, 24, 32, 0.5);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

/* 跟随卡片交互：悬停轻弹并加主色环，按下回弹 */
.card-slot:hover .card-index {
  transform: translateY(-2px) scale(1.06);
  border-color: color-mix(in srgb, var(--nav-primary) 45%, var(--nav-border));
  color: color-mix(in srgb, var(--nav-primary) 72%, var(--nav-text));
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.12),
              0 0 0 2px color-mix(in srgb, var(--nav-primary) 14%, transparent),
              inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

html.dark .card-slot:hover .card-index {
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.4),
              0 0 0 2px color-mix(in srgb, var(--nav-primary) 20%, transparent),
              inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.card-slot:active .card-index {
  transform: translateY(0) scale(0.96);
}

/* 私密徽标同样骑在边框上，不占卡片内部布局 */
.card-private,
.card-private-top {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #ff9800 40%, transparent);
  background: color-mix(in srgb, #ff9800 14%, var(--nav-bg));
  color: #a35f00;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  pointer-events: none;
  user-select: none;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
  transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.28s ease,
              border-color 0.28s ease;
}

.card-private {
  position: absolute;
  right: -10px;
  bottom: -10px;
  z-index: 3;
}

html.dark .card-private,
html.dark .card-private-top {
  border-color: color-mix(in srgb, #ff9800 32%, transparent);
  color: #ffb74d;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

.card-private svg,
.card-private-top svg {
  width: 10px;
  height: 10px;
}

.card-slot:hover .card-private,
.card-slot:hover .card-private-top {
  border-color: color-mix(in srgb, #ff9800 60%, transparent);
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.12),
              0 0 0 2px color-mix(in srgb, #ff9800 14%, transparent);
}

.card-slot:hover .card-private {
  transform: translateY(2px) scale(1.06);
}

.card-slot:hover .card-private-top {
  transform: translateY(-2px) scale(1.06);
}

html.dark .card-slot:hover .card-private,
html.dark .card-slot:hover .card-private-top {
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.4),
              0 0 0 2px color-mix(in srgb, #ff9800 20%, transparent);
}

.animate-slideUp .card-private,
.animate-slideUp .card-private-top {
  animation: slideUpIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

/* 只用 backwards：入场结束后恢复基础样式，悬停/按下的 transform 才不会被动画锁死 */
.animate-slideUp .card-index {
  animation: slideUpIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

.nav-add-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 100px;
  max-width: 300px;
  padding: 16px;
  border-radius: 12px;
  border: 1.5px dashed color-mix(in srgb, var(--nav-primary) 35%, var(--nav-border));
  background: transparent;
  color: var(--nav-text-secondary);
  font-family: inherit;
  cursor: pointer;
  transition: all 0.25s ease;
}

.nav-add-card:hover {
  border-color: var(--nav-primary);
  color: var(--nav-primary);
  background: color-mix(in srgb, var(--nav-primary) 8%, transparent);
}

.nav-add-card-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid currentColor;
  opacity: 0.8;
}

.nav-add-card-icon svg {
  width: 18px;
  height: 18px;
}

.nav-add-card-title {
  font-size: 0.875rem;
  font-weight: 600;
}

.nav-add-card-hint {
  font-size: 0.75rem;
  opacity: 0.75;
}

.nav-grid-append-cue {  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 14px;
  border-radius: 9999px;
  background: var(--nav-primary);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  pointer-events: none;
  z-index: 12;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--nav-primary) 40%, transparent);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  margin: 0 auto;
  padding: 4rem 1rem;
  color: var(--nav-text-secondary);
  box-sizing: border-box;
  width: 100%;
  gap: 12px;
}

.empty-state svg {
  width: 48px;
  height: 48px;
  opacity: 0.3;
}

.empty-state p {
  font-size: 0.875rem;
  font-weight: 500;
}

.animate-slideUp :deep(.nav-card-horizontal) {
  animation: slideUpIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  opacity: 0;
  transform: translateY(20px);
}

@keyframes slideUpIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 640px) {
  .cards-container {
  max-width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-slideUp :deep(.nav-card-horizontal) {
    animation: none;
    opacity: 1;
    transform: none;
  }
  .animate-slideUp .card-index {
    animation: none;
  }
  .card-index {
    transition: none;
  }
  .card-slot:hover .card-index,
  .card-slot:active .card-index {
    transform: none;
  }
  .animate-slideUp .card-private,
  .animate-slideUp .card-private-top {
    animation: none;
  }
  .card-private,
  .card-private-top {
    transition: none;
  }
  .card-slot:hover .card-private,
  .card-slot:hover .card-private-top {
    transform: none;
  }
}
</style>
