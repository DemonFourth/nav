<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="show" class="detail-modal-overlay" @click="handleClose">
        <div class="detail-modal" @click.stop>
          <div class="dialog-header">
            <div class="dialog-header-left">
              <div v-if="internalBookmark" class="header-icon">
                <img
                  v-if="!headerIconError && effectiveIconUrl"
                  :src="effectiveIconUrl"
                  :alt="internalBookmark?.name"
                  :key="(internalBookmark?.id || '') + '-' + form.icon"
                  @error="handleHeaderIconError"
                />
                <div v-else class="letter-icon-sm">{{ internalBookmark?.name?.charAt(0) || '?' }}</div>
              </div>
              <div class="dialog-header-text">
                <h3>{{ isEdit ? '编辑书签' : '新增书签' }}</h3>
                <span v-if="isEdit && usageSummary.total > 0" class="dialog-usage">
                  今日 {{ usageSummary.today }} · 本周 {{ usageSummary.week }} · 共 {{ usageSummary.total }} 次
                </span>
              </div>
            </div>
            <button class="dialog-close-btn" @click="handleClose">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="detail-body">
            <div class="form-grid">
              <div class="detail-section">
                <div class="detail-section-title">名称</div>
                <input v-model="form.name" type="text" class="detail-input" placeholder="书签名称" />
              </div>

              <div class="detail-section">
                <div class="detail-section-title">图标URL</div>
                <div class="icon-field-row">
                  <input v-model="form.icon" type="text" class="detail-input" placeholder="可选，自定义图标 URL（留空则自动获取）" />
                  <button
                    type="button"
                    class="icon-clear-btn"
                    :title="form.icon ? '清除自定义图标' : '清除图标缓存并请求新图标'"
                    @click="handleClearIcon"
                  >
                    <svg v-if="!form.icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                      <path d="M23 4v6h-6M1 20v-6h6"/>
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                    </svg>
                    <span v-else>×</span>
                  </button>
                </div>
              </div>

              <div class="detail-section-row">
                <div class="detail-section">
                  <div class="detail-section-title">URL</div>
                  <div class="input-with-btn">
                    <input v-model="form.url" type="text" class="detail-input" placeholder="https://..." />
                    <button
                      type="button"
                      class="fetch-meta-btn"
                      :class="{ 'is-fetching': fetchingMetadata }"
                      :disabled="!form.url || fetchingMetadata"
                      @click="fetchMetadata"
                      v-tooltip="fetchingMetadata ? '正在获取网页标题与描述…' : '从网页获取标题与描述，只填入空字段'"
                    >
                      <div v-if="fetchingMetadata" class="mini-spinner"></div>
                      <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 13v8"/>
                        <path d="M8 17l4 4 4-4"/>
                        <path d="M20 16.7A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/>
                      </svg>
                      <span class="fetch-meta-label">{{ fetchingMetadata ? '获取中' : '获取' }}</span>
                    </button>
                    <button
                      v-if="form.url"
                      type="button"
                      class="url-open-btn"
                      @click="openUrl(form.url)"
                      v-tooltip="'在新标签页中打开'"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                        <polyline points="15 3 21 3 21 9"/>
                        <line x1="10" y1="14" x2="21" y2="3"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <!-- 排序位置：只有编辑已有书签、且能算出位次时才有意义 -->
                <div v-if="positionVisible" class="detail-section">
                  <div class="detail-section-title">位置</div>
                  <div class="position-field" :class="{ 'is-disabled': positionDisabled }" v-tooltip="positionHint">
                    <svg class="position-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M4 6h10M4 12h7M4 18h4"/>
                      <path d="M18 8v8"/>
                      <path d="M15 13l3 3 3-3"/>
                    </svg>
                    <input
                      v-model.number="positionInput"
                      type="number"
                      inputmode="numeric"
                      min="1"
                      :max="positionTotal"
                      class="position-input"
                      :style="{ width: positionInputWidth }"
                      :disabled="positionDisabled"
                      @input="onPositionInput"
                      @change="normalizePosition"
                      @blur="normalizePosition"
                    />
                    <div class="position-arrows">
                      <button
                        type="button"
                        class="position-arrow"
                        :disabled="positionDisabled || positionAtMin"
                        aria-label="前移一位"
                        @click="stepPosition(-1)"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 15l6-6 6 6"/></svg>
                      </button>
                      <button
                        type="button"
                        class="position-arrow"
                        :disabled="positionDisabled || positionAtMax"
                        aria-label="后移一位"
                        @click="stepPosition(1)"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 9l6 6 6-6"/></svg>
                      </button>
                    </div>
                    <span class="position-divider" aria-hidden="true"></span>
                    <span class="position-suffix">共 {{ positionTotal }} 位</span>
                  </div>
                </div>
              </div>

              <div class="detail-section">
                <div class="detail-section-title title-with-action">
                  <span>分类</span>
                  <button v-if="aiEnabled && props.categoryOptions.length" type="button" class="ai-btn ai-btn-sm" :disabled="suggestingCategory || !form.name || !form.url" @click="handleSuggestCategory" v-tooltip="'AI 推荐分类'">
                    <div v-if="suggestingCategory" class="mini-spinner"></div>
                    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path d="M12 20v-6"/>
                      <path d="M6 14l6-6 6 6"/>
                      <path d="M4 10h16"/>
                    </svg>
                    {{ suggestingCategory ? '推荐中...' : 'AI 推荐' }}
                  </button>
                </div>
                <div class="custom-select" :class="{ open: selectOpen }" ref="selectWrapRef">
                    <div class="select-trigger" @click="selectOpen = !selectOpen">
                      <span class="select-value" :class="{ placeholder: !selectedCategoryName }">{{ selectedCategoryName || '请选择分类' }}</span>
                      <svg class="select-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </div>
                    <Teleport to="body">
                      <div v-if="selectOpen" class="select-dropdown" :style="selectDropdownStyle" ref="selectDropdownRef">
                        <input
                          v-model="selectSearch"
                          type="text"
                          class="select-search"
                          placeholder="搜索分类..."
                          @click.stop
                          ref="selectSearchInput"
                        />
                        <div class="select-options" ref="selectOptionsRef">
                          <div
                            v-for="cat in filteredCategoryOptions"
                            :key="cat.id"
                            class="select-option"
                            :class="{ selected: cat.id === form.category_id }"
                            @click="selectCategory(cat)"
                          >
                            {{ cat.displayName }}
                          </div>
                          <div v-if="filteredCategoryOptions.length === 0" class="select-no-results">未找到分类</div>
                        </div>
                      </div>
                    </Teleport>
                  </div>
                <p v-if="aiSuggestion" class="ai-suggestion">{{ aiSuggestion }}</p>
              </div>

              <div class="detail-section">
                <div class="detail-section-title">标签</div>
                <div class="tags-input-container" ref="tagsContainerRef">
                  <div class="tags-list">
                    <span
                      v-for="(tag, index) in tagItems"
                      :key="index"
                      class="tag-item"
                      :class="{ editing: editingTagIndex === index }"
                      @dblclick="startEditTag(index)"
                    >
                      <input
                        v-if="editingTagIndex === index"
                        v-model="tagItems[index]"
                        type="text"
                        class="tag-edit-input"
                        @keydown.enter="finishEditTag"
                        @keydown.backspace="handleTagBackspace(index)"
                        @blur="finishEditTag"
                        ref="tagEditInput"
                      />
                      <span v-else>{{ tag }}</span>
                      <button v-if="editingTagIndex !== index" class="tag-remove" @click="removeTag(index)">×</button>
                    </span>
                  </div>
                  <input
                    v-model="newTagInput"
                    type="text"
                    class="tag-input"
                    placeholder="输入标签后回车添加"
                    ref="tagInputRef"
                    @input="tagSuggestionsOpen = true"
                    @keydown.enter.prevent="addTag()"
                    @keydown.backspace="handleInputBackspace"
                    @mousedown="showAllTagSuggestions"
                    @blur="handleTagInputBlur"
                    @keydown.escape="tagSuggestionsOpen = false"
                  />
                  <Teleport to="body">
                    <div v-if="tagSuggestionsOpen && displayedTagSuggestions.length > 0" class="tag-suggestions" :style="tagSuggestionsStyle">
                      <div
                        v-for="tag in displayedTagSuggestions"
                        :key="tag"
                        class="tag-suggestion-item"
                        @mousedown.prevent="selectTag(tag)"
                      >
                        {{ tag }}
                      </div>
                    </div>
                  </Teleport>
                </div>
              </div>

              <div class="detail-section full-width">
                <div class="detail-section-title title-with-action">
                  <span>描述</span>
                  <button v-if="aiEnabled" type="button" class="ai-btn ai-btn-sm" :disabled="!form.name || !form.url || generatingDesc" @click="handleGenerateDescription">
                    <svg v-if="!generatingDesc" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                      <path d="M2 17l10 5 10-5"/>
                      <path d="M2 12l10 5 10-5"/>
                    </svg>
                    <div v-else class="mini-spinner"></div>
                    {{ generatingDesc ? '生成中...' : 'AI 生成' }}
                  </button>
                </div>
                <textarea v-model="form.description" rows="2" class="detail-textarea" placeholder="添加描述"></textarea>
              </div>

              <div class="detail-section full-width">
                <div class="detail-section-title">备注</div>
                <textarea v-model="form.notes" class="detail-textarea" placeholder="添加备注信息"></textarea>
              </div>

            </div>
          </div>

          <div class="detail-footer">
            <div class="footer-left">
              <button v-if="isEdit" class="detail-btn danger" @click="handleDelete">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                </svg>
                删除
              </button>
              <label class="detail-checkbox footer-checkbox">
                <input v-model="form.is_private" type="checkbox" />
                <span class="checkbox-label">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  私密书签
                </span>
              </label>
            </div>
            <div class="footer-right">
              <button class="detail-btn secondary" @click="handleClose">取消</button>
              <button class="detail-btn primary" @click="handleSave">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                保存
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { useAI } from '@/composables/useAI'
import { useToast } from '@/composables/useToast'
import { getIconUrl, handleIconError, refreshBookmarkIcon } from '@/composables/useIcon'
import { useClickStats } from '@/composables/useClickStats'
import { fetchPageMetadata } from '@/utils/pageMetadata'

const props = defineProps({
  show: { type: Boolean, default: false },
  categoryOptions: { type: Array, default: () => [] },
  allTags: { type: Array, default: () => [] },
  // 全量书签：位次必须按完整数据算，可见列表在标签筛选/搜索态下不完整
  allBookmarks: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'save', 'delete'])

const { aiEnabled, checkAIAvailability, generateDescription, suggestCategory } = useAI()
const { success: toastSuccess, error: toastError, info: toastInfo } = useToast()
const { summaryOf } = useClickStats()

const internalBookmark = ref(null)
// 这条书签在本机的打开次数（今日 · 本周 · 共）
const usageSummary = computed(() =>
  internalBookmark.value ? summaryOf(internalBookmark.value.id) : { today: 0, week: 0, total: 0 }
)
const form = reactive({
  name: '',
  url: '',
  category_id: '',
  description: '',
  tags: '',
  notes: '',
  is_private: false,
  icon: ''
})
const tagItems = ref([])
const newTagInput = ref('')
const editingTagIndex = ref(null)
const tagEditInput = ref(null)
const selectOpen = ref(false)
const selectSearch = ref('')
const selectSearchInput = ref(null)
const headerIconError = ref(false)
const generatingDesc = ref(false)
const suggestingCategory = ref(false)
const fetchingMetadata = ref(false)
// 元数据请求按「发起时的书签」归属，弹窗关闭后结果不写当前表单，留给重开时填入
const metaRequestSeq = ref(0)
const inflightMeta = ref(null)  // { seq, bookmarkId, url }
const pendingMeta = ref(null)   // { bookmarkId, url, title, description }
const aiSuggestion = ref('')
const tagSuggestionsOpen = ref(false)
const tagInputRef = ref(null)
const tagsContainerRef = ref(null)
const selectWrapRef = ref(null)
const selectDropdownRef = ref(null)
const selectOptionsRef = ref(null)
const tagSuggestionsStyle = ref({})
const selectDropdownStyle = ref({})

// 浮层固定定位：弹窗 body 是滚动容器，绝对定位会被裁掉，改为 Teleport 到 body
const computeDropdownStyle = (anchor, { offset = 4, maxHeight = 200, minBelow = 120 } = {}) => {
  const rect = anchor.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  const spaceBelow = viewportHeight - rect.bottom - 8
  const spaceAbove = rect.top - 8
  const openUp = spaceBelow < minBelow && spaceAbove > spaceBelow
  if (openUp) {
    return {
      position: 'fixed',
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      bottom: `${viewportHeight - rect.top + offset}px`,
      maxHeight: `${Math.max(0, Math.min(maxHeight, spaceAbove - offset))}px`,
      zIndex: 100000
    }
  }
  return {
    position: 'fixed',
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    top: `${rect.bottom + offset}px`,
    maxHeight: `${Math.max(0, Math.min(maxHeight, spaceBelow - offset))}px`,
    zIndex: 100000
  }
}

const updateTagSuggestionsPosition = () => {
  if (!tagSuggestionsOpen.value || !tagsContainerRef.value) return
  tagSuggestionsStyle.value = computeDropdownStyle(tagsContainerRef.value, { offset: 4, maxHeight: 200, minBelow: 120 })
}

const updateSelectDropdownPosition = () => {
  if (!selectOpen.value || !selectWrapRef.value) return
  selectDropdownStyle.value = computeDropdownStyle(selectWrapRef.value, { offset: 6, maxHeight: 280, minBelow: 180 })
}

// 打开下拉时把当前分类滚到列表中央，长列表不会停在顶部看不到选中项
const scrollSelectedOptionIntoView = () => {
  const container = selectOptionsRef.value
  if (!container) return
  const selected = container.querySelector('.select-option.selected')
  if (!selected) {
    container.scrollTop = 0
    return
  }
  const containerRect = container.getBoundingClientRect()
  const selectedRect = selected.getBoundingClientRect()
  const delta = selectedRect.top + selectedRect.height / 2 - (containerRect.top + containerRect.height / 2)
  container.scrollTop += delta
}

watch(tagSuggestionsOpen, (open) => {
  if (open) nextTick(updateTagSuggestionsPosition)
})

const handleViewportChange = () => {
  updateTagSuggestionsPosition()
  updateSelectDropdownPosition()
}

const handleDocumentMouseDown = (e) => {
  if (!selectOpen.value) return
  if (selectWrapRef.value?.contains(e.target)) return
  if (selectDropdownRef.value?.contains(e.target)) return
  selectOpen.value = false
  selectSearch.value = ''
}

const isEdit = computed(() => !!internalBookmark.value)

// ---------- 排序位置 ----------
// 1-based 的输入值；null 表示「用户没动过」，保存时不传 position。
const positionInput = ref(null)
const positionDirty = ref(false)

const normalizeCatId = (value) => (value === '' || value == null ? null : Number(value))

// 当前表单选中的分类下、按展示顺序排好的书签
const categorySiblings = computed(() => {
  const catId = normalizeCatId(form.category_id)
  return props.allBookmarks
    .filter(b => normalizeCatId(b.category_id) === catId)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id)
})

const isCategoryChanged = computed(
  () => normalizeCatId(form.category_id) !== normalizeCatId(internalBookmark.value?.category_id)
)

// 分母永远是「移动之后」的条数：改分类时要 +1（自己还没进去）
const positionTotal = computed(() => {
  const siblings = categorySiblings.value
  const total = siblings.length + (isCategoryChanged.value ? 1 : 0)
  return total > 0 ? total : 0
})

// 默认落点：没改分类就是自己当前位次；改分类则落在目标分类末尾
const defaultPosition = computed(() => {
  if (isCategoryChanged.value) return positionTotal.value
  const id = internalBookmark.value?.id
  const idx = categorySiblings.value.findIndex(b => b.id === id)
  return idx < 0 ? 1 : idx + 1
})

const positionVisible = computed(
  () => isEdit.value && positionTotal.value > 0 && !!internalBookmark.value?.id
)

// 只有一条时无处可调
const positionDisabled = computed(() => positionTotal.value <= 1)

const positionHint = computed(() => {
  if (positionDisabled.value) return '该分类只有这一条书签，无需调整位置'
  if (isCategoryChanged.value) return '已切换分类：默认放在末尾，可改数字指定位置'
  return '输入序号后保存，书签会移动到该位置'
})

// 位置输入的唯一同步入口：
// - 分类变了 → 先清掉「已改过」标记，再落到新分类的默认位次（末尾）
// - 其它基线变化（数据刷新）→ 只有用户没动过输入时才跟随
// 拆成两个 watch 时，改分类同时也会让 total/defaultPosition 变化，两处各自写一遍值，容易互相覆盖。
let lastPositionCategoryId = normalizeCatId(form.category_id)
watch(
  () => [
    normalizeCatId(form.category_id),
    positionTotal.value,
    defaultPosition.value,
    positionVisible.value
  ].join('|'),
  () => {
    const catId = normalizeCatId(form.category_id)
    if (catId !== lastPositionCategoryId) {
      lastPositionCategoryId = catId
      positionDirty.value = false
    }
    if (!positionVisible.value) {
      positionInput.value = null
      return
    }
    if (!positionDirty.value) positionInput.value = defaultPosition.value
  },
  { immediate: true }
)

// 步进按钮的可用状态：到头就不再往同方向走
const positionAtMin = computed(() => Number(positionInput.value) <= 1)
const positionAtMax = computed(() => Number(positionInput.value) >= positionTotal.value)

// 输入框宽度按位数预留：至少 2 位，且覆盖总数与当前值的位数（如「106」「999」）。
// 用 ch 单位配合 tabular-nums，数字宽度一致；+12px 是左右内边距与边框。
const positionInputWidth = computed(() => {
  const digits = Math.max(
    2,
    String(positionTotal.value).length,
    String(positionInput.value ?? '').length
  )
  return `calc(${digits}ch + 12px)`
})

// 上下箭头：以当前输入为基准走一格，越界夹回 [1, total]，并标记为用户改过
const stepPosition = (delta) => {
  if (positionDisabled.value) return
  const current = Number(positionInput.value)
  const base = Number.isFinite(current) && current > 0 ? Math.trunc(current) : defaultPosition.value
  const next = Math.min(Math.max(base + delta, 1), positionTotal.value)
  if (next === positionInput.value) return
  positionInput.value = next
  positionDirty.value = true
}

const normalizePosition = () => {
  if (!positionVisible.value || positionInput.value === null || positionInput.value === '') return
  const total = positionTotal.value
  const numeric = Math.trunc(Number(positionInput.value))
  const clamped = Number.isNaN(numeric) ? 1 : Math.min(Math.max(numeric, 1), total)
  if (clamped !== positionInput.value) positionInput.value = clamped
}

const onPositionInput = () => {
  positionDirty.value = true
}

const selectedCategoryName = computed(() => {
  if (!form.category_id) return ''
  const cat = props.categoryOptions.find(c => c.id === form.category_id)
  return cat?.displayName || ''
})

const filteredCategoryOptions = computed(() => {
  if (!selectSearch.value) return props.categoryOptions
  const query = selectSearch.value.toLowerCase()
  return props.categoryOptions.filter(cat =>
    cat.displayName.toLowerCase().includes(query)
  )
})

const filteredTagSuggestions = computed(() => {
  if (!newTagInput.value) return []
  const query = newTagInput.value.toLowerCase()
  return props.allTags.filter(tag =>
    !tagItems.value.includes(tag) &&
    tag.toLowerCase().includes(query)
  )
})

const allTagSuggestions = computed(() => {
  return props.allTags.filter(tag => !tagItems.value.includes(tag))
})

const displayedTagSuggestions = computed(() => {
  if (newTagInput.value) {
    const query = newTagInput.value.toLowerCase()
    return props.allTags.filter(tag =>
      !tagItems.value.includes(tag) &&
      tag.toLowerCase().includes(query)
    )
  }
  return allTagSuggestions.value
})

const showAllTagSuggestions = () => {
  tagSuggestionsOpen.value = true
  nextTick(() => tagInputRef.value?.focus())
}

const currentMetaTarget = (bookmark = internalBookmark.value) => ({
  bookmarkId: bookmark?.id ?? null,
  url: (form.url || '').trim()
})

const isSameMetaTarget = (a, b) => !!a && !!b && a.bookmarkId === b.bookmarkId && a.url === b.url

// 重开同一书签时补上关闭期间获取到的标题/描述
const applyPendingMeta = () => {
  const pending = pendingMeta.value
  if (!pending) return

  if (!isSameMetaTarget(pending, currentMetaTarget())) {
    // 同一书签但 URL 已变，旧结果作废；不同书签则保留，等它再次被打开
    if (pending.bookmarkId === (internalBookmark.value?.id ?? null)) pendingMeta.value = null
    return
  }

  const filled = []
  if (pending.title && !form.name.trim()) {
    form.name = pending.title
    filled.push('标题')
  }
  if (pending.description && !form.description.trim()) {
    form.description = pending.description
    filled.push('描述')
  }
  pendingMeta.value = null
  if (filled.length) toastSuccess(`已填入之前获取的${filled.join('和')}`)
}

const open = (bookmark, options = {}) => {
  internalBookmark.value = bookmark
  positionDirty.value = false
  if (bookmark) {
    form.name = bookmark.name || ''
    form.url = bookmark.url || ''
    form.category_id = bookmark.category_id || ''
    form.description = bookmark.description || ''
    form.tags = bookmark.tags || ''
    form.notes = bookmark.notes || ''
    form.is_private = !!bookmark.is_private
    form.icon = bookmark.icon || ''
    tagItems.value = bookmark.tags ? bookmark.tags.split(',').map(t => t.trim()).filter(Boolean) : []
  } else {
    form.name = ''
    form.url = ''
    form.category_id = options.categoryId ?? ''
    form.is_private = !!props.categoryOptions.find((cat) => cat.id === form.category_id)?.is_private
    form.description = ''
    form.tags = ''
    form.notes = ''
    form.icon = ''
    tagItems.value = []
  }
  newTagInput.value = ''
  editingTagIndex.value = null
  selectOpen.value = false
  selectSearch.value = ''
  headerIconError.value = false
  aiSuggestion.value = ''
  generatingDesc.value = false
  suggestingCategory.value = false
  // 请求还在飞且指向当前书签时，恢复「获取中」状态
  fetchingMetadata.value = isSameMetaTarget(inflightMeta.value, currentMetaTarget(bookmark))
  tagSuggestionsOpen.value = false
  applyPendingMeta()
  void checkAIAvailability().catch(() => {})
  // 上面两个 watch 只在「位次基线变化」时写回输入值，重开同一书签时
  // total / defaultPosition / visible 都没变，watch 不触发，输入框会停在 null（显示空白）。
  // 表单字段已全部赋值，这里直接算一次兜底。
  positionInput.value = positionVisible.value ? defaultPosition.value : null
}

const handleClose = () => {
  emit('close')
}

const openUrl = (url) => {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

// C6：抓取网页标题/描述，只填入当前为空的字段；结果按发起时的书签归属
const fetchMetadata = async () => {
  const targetUrl = form.url.trim()
  if (!targetUrl) {
    toastError('请先输入 URL')
    return
  }
  try {
    new URL(targetUrl)
  } catch {
    toastError('URL 格式不正确')
    return
  }

  // 名称和描述都已有内容时，抓取也填不进去，直接提示不发请求
  if (form.name.trim() && form.description.trim()) {
    toastInfo('名称和描述都已有内容，无需获取')
    return
  }

  const job = {
    bookmarkId: internalBookmark.value?.id ?? null,
    url: targetUrl,
    name: (internalBookmark.value?.name || form.name || '').trim()
  }
  const seq = ++metaRequestSeq.value
  inflightMeta.value = { seq, ...job }
  fetchingMetadata.value = true

  try {
    const result = await fetchPageMetadata(targetUrl)
    if (!result.success) {
      toastError(result.error)
      return
    }
    if (!result.title && !result.description) {
      toastError('未找到标题或描述（页面可能由 JS 渲染）')
      return
    }

    if (props.show && isSameMetaTarget(job, currentMetaTarget())) {
      const filled = []
      if (result.title && !form.name.trim()) {
        form.name = result.title
        filled.push('标题')
      }
      if (result.description && !form.description.trim()) {
        form.description = result.description
        filled.push('描述')
      }
      toastSuccess(filled.length ? `已自动填入${filled.join('和')}` : '没有可自动填入的空字段')
      return
    }

    // 弹窗已关闭或已切到别的书签：暂存，重开该书签时填入
    if (job.bookmarkId == null) {
      toastInfo('已获取标题与描述 · 新增弹窗未保存，已丢弃')
      return
    }
    pendingMeta.value = { ...job, title: result.title, description: result.description }
    const label = job.name ? (job.name.length > 12 ? `${job.name.slice(0, 12)}…` : job.name) : '该书签'
    toastSuccess(`已获取「${label}」的标题与描述 · 重新打开该书签时自动填入`)
  } finally {
    if (metaRequestSeq.value === seq) {
      fetchingMetadata.value = false
      inflightMeta.value = null
    }
  }
}

const handleSave = () => {
  if (!form.name.trim() || !form.url.trim()) return
  const tagsStr = tagItems.value.join(',')
  const formData = {
    name: form.name.trim(),
    url: form.url.trim(),
    category_id: form.category_id,
    description: form.description.trim(),
    tags: tagsStr,
    notes: form.notes.trim(),
    is_private: form.is_private,
    icon: form.icon.trim()
  }

  // 只在用户真改过位置时才带 position（1-based 输入 → 0-based 下标）。
  // 换分类时即使没改数字也带上：前端已按新分类算好默认落点（末尾），
  // 显式传下去会与后端「未传 + 分类变了 → 追加末尾」得到同一结果，但语义更明确。
  if (positionVisible.value && (positionDirty.value || isCategoryChanged.value)) {
    const total = positionTotal.value
    const numeric = Math.trunc(Number(positionInput.value))
    const clamped = Number.isNaN(numeric) ? total : Math.min(Math.max(numeric, 1), total)
    formData.position = clamped - 1
  }

  emit('save', internalBookmark.value, formData)
}

const handleDelete = () => {
  emit('delete', internalBookmark.value)
}

const selectCategory = (cat) => {
  form.category_id = cat.id
  selectOpen.value = false
  selectSearch.value = ''
}

const addTag = (tag) => {
  const tagToAdd = tag !== undefined ? tag : newTagInput.value.trim()
  if (tagToAdd && !tagItems.value.includes(tagToAdd)) {
    tagItems.value.push(tagToAdd)
  }
  newTagInput.value = ''
  tagSuggestionsOpen.value = false
}

const selectTag = (tag) => {
  addTag(tag)
}

const removeTag = (index) => {
  tagItems.value.splice(index, 1)
}

const startEditTag = (index) => {
  editingTagIndex.value = index
  nextTick(() => {
    if (tagEditInput.value) {
      const input = Array.isArray(tagEditInput.value) ? tagEditInput.value[0] : tagEditInput.value
      input?.focus()
      input?.select()
    }
  })
}

const finishEditTag = () => {
  const trimmed = tagItems.value[editingTagIndex.value]?.trim()
  if (!trimmed) {
    tagItems.value.splice(editingTagIndex.value, 1)
  } else {
    tagItems.value[editingTagIndex.value] = trimmed
  }
  editingTagIndex.value = null
}

const handleTagBackspace = (index) => {
  if (editingTagIndex.value === index && tagItems.value[index].length === 0) {
    removeTag(index)
    editingTagIndex.value = null
  }
}

const handleInputBackspace = () => {
  if (newTagInput.value === '' && tagItems.value.length > 0 && editingTagIndex.value === null) {
    removeTag(tagItems.value.length - 1)
  }
}

const handleTagInputBlur = () => {
  setTimeout(() => {
    tagSuggestionsOpen.value = false
  }, 200)
}

const handleGenerateDescription = async () => {
  if (!form.name || !form.url) {
    toastError('请先输入名称和 URL')
    return
  }

  if (!aiEnabled.value) {
    toastError('AI 功能未启用，请先在设置中配置 API Key')
    return
  }

  generatingDesc.value = true

  try {
    const result = await generateDescription(form.name, form.url)

    if (result.success && result.description) {
      form.description = result.description
      toastSuccess('AI 生成描述成功')
    } else {
      toastError(result.error || 'AI 生成描述失败')
    }
  } catch (err) {
    toastError(err.message || 'AI 生成描述失败')
  } finally {
    generatingDesc.value = false
  }
}

const handleSuggestCategory = async () => {
  if (!form.name || !form.url) {
    toastError('请先输入名称和 URL')
    return
  }

  if (!aiEnabled.value) {
    toastError('AI 功能未启用，请先在设置中配置 API Key')
    return
  }

  if (!props.categoryOptions || props.categoryOptions.length === 0) {
    toastError('没有可用的分类')
    return
  }

  suggestingCategory.value = true
  aiSuggestion.value = ''

  try {
    const categoriesForAI = props.categoryOptions.map(cat => ({
      id: cat.id,
      name: cat.displayName,
      path: cat.displayName
    }))

    const result = await suggestCategory(
      form.name,
      form.url,
      form.description || '',
      categoriesForAI,
      form.tags || '',
      form.notes || ''
    )

    if (result.success && result.categoryId) {
      const recommendedId = Number.parseInt(result.categoryId, 10)
      if (Number.isInteger(recommendedId)) {
        form.category_id = recommendedId
        const matchedCategory = props.categoryOptions.find(cat => cat.id === recommendedId)
        const reasonText = result.reason ? `（${result.reason}）` : ''
        aiSuggestion.value = matchedCategory
          ? `💡 AI 推荐分类：${matchedCategory.displayName}${reasonText}`
          : `💡 AI 推荐分类 ID：${recommendedId}${reasonText}`
        toastSuccess('AI 推荐分类成功')
      } else {
        toastError('AI 返回的分类无效')
      }
    } else {
      toastError(result.error || 'AI 推荐分类失败')
    }
  } catch (err) {
    toastError(err.message || 'AI 推荐分类失败')
  } finally {
    suggestingCategory.value = false
  }
}

const effectiveIconUrl = computed(() => {
  if (form.icon && form.icon.trim()) return form.icon.trim()
  if (!internalBookmark.value) return ''
  return getIconUrl({ ...internalBookmark.value, icon: '' })
})

const handleClearIcon = () => {
  if (form.icon && form.icon.trim()) {
    form.icon = ''
    toastSuccess('已清除自定义图标，保存后自动获取')
    return
  }
  if (internalBookmark.value?.id) {
    refreshBookmarkIcon(internalBookmark.value.id)
    toastSuccess('已清除图标缓存，已重新请求')
  }
}

const handleHeaderIconError = () => {
  if (!internalBookmark.value) return
  if (form.icon && form.icon.trim()) {
    headerIconError.value = true
    return
  }
  handleIconError({ ...internalBookmark.value, icon: '' })
}

const getDisplayUrl = (url) => {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    return parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '')
  } catch {
    return url
  }
}

watch(selectOpen, (val) => {
  if (!val) return
  updateSelectDropdownPosition()
  nextTick(() => {
    if (selectSearchInput.value) {
      selectSearchInput.value.focus()
    }
    scrollSelectedOptionIntoView()
  })
})

// 弹窗打开期间锁住页面滚动，避免滚到底部后把背景页一起滚走
watch(() => props.show, (visible) => {
  document.body.style.overflow = visible ? 'hidden' : ''
}, { immediate: true })

onMounted(() => {
  void checkAIAvailability().catch(() => {})
  window.addEventListener('scroll', handleViewportChange, true)
  window.addEventListener('resize', handleViewportChange)
  document.addEventListener('mousedown', handleDocumentMouseDown)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleViewportChange, true)
  window.removeEventListener('resize', handleViewportChange)
  document.removeEventListener('mousedown', handleDocumentMouseDown)
  document.body.style.overflow = ''
})

defineExpose({ open })
</script>

<style scoped>
.detail-modal-overlay {
  position: fixed;
  inset: 0;
  background: var(--nav-glass, rgba(0,0,0,0.3));
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 10vh 20vw;
}

.detail-modal {
  background: var(--nav-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 20px;
  width: 100%;
  max-width: 800px;
  max-height: 80vh;
  border: 1px solid var(--nav-border);
  box-shadow:
    0 0 0 1px var(--nav-border),
    0 40px 120px -20px var(--shadow-xl, rgba(0,0,0,0.3));
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
}

.detail-modal::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(57, 157, 255, 0.03) 0%, rgba(99, 102, 241, 0.02) 30%, transparent 60%);
  pointer-events: none;
  z-index: 0;
}

.detail-modal > * {
  position: relative;
  z-index: 1;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 24px;
  border-bottom: 1px solid var(--nav-border);
}

.dialog-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.header-icon {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
  overflow: hidden;
}

.header-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.letter-icon-sm {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  font-weight: 700;
  font-size: 0.75rem;
}

.dialog-header h3 {
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--nav-text);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dialog-header-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.dialog-usage {
  font-size: 0.7rem;
  color: var(--nav-text-secondary);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.dialog-close-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  color: var(--nav-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.dialog-close-btn:hover {
  background: color-mix(in srgb, var(--error, #ef4444) 20%, transparent);
  border-color: color-mix(in srgb, var(--error, #ef4444) 40%, transparent);
  color: var(--error, #ef4444);
  transform: rotate(90deg);
}

.dialog-close-btn svg {
  width: 16px;
  height: 16px;
}

.detail-body {
  padding: 16px 24px;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  overscroll-behavior: contain;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-grid .full-width {
  grid-column: 1 / -1;
}

.detail-section {
  margin-bottom: 0;
}

/* URL 与位置共处一行：URL 拿剩余宽度，位置按内容自适应（不留死白） */
.detail-section-row {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content;
  gap: 12px;
  align-items: start;
}

.position-field {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  height: 38px;
  padding: 0 10px;
  background: color-mix(in srgb, var(--nav-primary) 6%, var(--nav-card-bg));
  border: 1px solid color-mix(in srgb, var(--nav-primary) 22%, var(--nav-border));
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--nav-text-secondary);
  white-space: nowrap;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.position-field:focus-within {
  border-color: color-mix(in srgb, var(--nav-primary) 55%, transparent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nav-primary) 14%, transparent);
}

.position-field.is-disabled {
  opacity: 0.62;
}

.position-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  color: var(--nav-primary);
  opacity: 0.85;
}

.position-arrows {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-left: -2px;
}

.position-arrow {
  width: 16px;
  height: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 3px;
  color: var(--nav-text-secondary);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.position-arrow:hover:not(:disabled) {
  background: color-mix(in srgb, var(--nav-primary) 20%, transparent);
  color: var(--nav-primary);
}

.position-arrow:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.position-arrow svg {
  width: 10px;
  height: 10px;
}

/* 数字与总数之间的细分隔，替代原来「框套框」的边界 */
.position-divider {
  width: 1px;
  height: 14px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--nav-primary) 22%, transparent);
}

.position-suffix {
  flex-shrink: 0;
  font-size: 0.7rem;
  letter-spacing: -0.01em;
  color: var(--nav-text-secondary);
}

.position-input {
  /* 宽度由 :style 按位数动态给出（positionInputWidth），这里只兜底 */
  min-width: 30px;
  height: 24px;
  padding: 0 2px;
  text-align: center;
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--nav-primary) 28%, transparent);
  border-radius: 6px;
  color: var(--nav-primary);
  font-family: inherit;
  font-size: 0.8125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  transition: background 0.15s, border-color 0.15s;
}

.position-input:focus {
  outline: none;
  background: color-mix(in srgb, var(--nav-primary) 18%, transparent);
  border-color: var(--nav-primary);
}

.position-input:disabled {
  cursor: not-allowed;
}

/* 去掉数字框在 Chromium 下的上下箭头，窄列里它们会挤掉数字 */
.position-input::-webkit-outer-spin-button,
.position-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.position-input {
  appearance: textfield;
  -moz-appearance: textfield;
}

.detail-section-title {
  display: flex;
  align-items: center;
  min-height: 25px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--nav-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 6px;
}

.detail-input {
  width: 100%;
  height: 38px;
  padding: 0 12px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 8px;
  color: var(--nav-text);
  font-size: 0.875rem;
  transition: all 0.2s;
  outline: none;
  box-sizing: border-box;
}

.detail-input:focus {
  border-color: color-mix(in srgb, var(--nav-primary) 50%, transparent);
  background: var(--nav-card-hover);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nav-primary) 15%, transparent);
}

.detail-input::placeholder {
  color: var(--nav-text-secondary);
}

.detail-textarea {
  width: 100%;
  padding: 9px 12px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 8px;
  color: var(--nav-text);
  font-size: 0.875rem;
  transition: all 0.2s;
  outline: none;
  resize: vertical;
  min-height: 56px;
  font-family: inherit;
  line-height: 1.5;
  box-sizing: border-box;
}

.detail-textarea:focus {
  border-color: color-mix(in srgb, var(--nav-primary) 50%, transparent);
  background: var(--nav-card-hover);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nav-primary) 15%, transparent);
}

.detail-textarea::placeholder {
  color: var(--nav-text-secondary);
}

.detail-checkbox {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.detail-checkbox input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin-right: 10px;
  accent-color: #399dff;
  cursor: pointer;
}

.detail-checkbox .checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  color: var(--nav-text-secondary);
}

.detail-checkbox .checkbox-label svg {
  width: 16px;
  height: 16px;
}

.detail-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-top: 1px solid var(--nav-border);
}

.footer-left, .footer-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.detail-btn + .footer-checkbox {
  margin-left: 8px;
}

.detail-btn {
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: inherit;
}

.detail-btn.primary {
  background: linear-gradient(135deg, var(--nav-primary), var(--primary-dark, #2563eb));
  color: white;
  box-shadow: 0 4px 16px color-mix(in srgb, var(--nav-primary) 35%, transparent);
}

.detail-btn.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--nav-primary) 45%, transparent);
}

.detail-btn.secondary {
  background: var(--nav-card-bg);
  color: var(--nav-text);
  border: 1px solid var(--nav-border);
}

.detail-btn.secondary:hover {
  background: var(--nav-card-hover);
  border-color: var(--nav-text-secondary);
}

.detail-btn.danger {
  flex: initial;
  background: transparent;
  color: var(--danger, #ef4444);
  border: 1px solid var(--danger, #ef4444);
  min-width: auto;
  padding: 10px 14px;
}

.detail-btn.danger:hover {
  background: color-mix(in srgb, var(--danger, #ef4444) 10%, transparent);
}

.detail-btn svg {
  width: 18px;
  height: 18px;
}

.custom-select {
  position: relative;
}

.select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 38px;
  padding: 0 12px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.select-trigger:hover {
  border-color: var(--nav-text-secondary);
}

.custom-select.open .select-trigger {
  border-color: color-mix(in srgb, var(--nav-primary) 50%, transparent);
  background: var(--nav-card-hover);
}

.select-value {
  color: var(--nav-text);
  font-size: 0.875rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.select-value.placeholder {
  color: var(--nav-text-secondary);
}

.select-arrow {
  width: 14px;
  height: 14px;
  color: var(--nav-text-secondary);
  transition: transform 0.2s;
  flex-shrink: 0;
}

.custom-select.open .select-arrow {
  transform: rotate(180deg);
}

.select-dropdown {
  display: flex;
  flex-direction: column;
  background: var(--nav-bg);
  border: 1px solid var(--nav-border);
  border-radius: 10px;
  box-shadow: 0 10px 40px var(--shadow-lg, rgba(0,0,0,0.15));
  overflow: hidden;
}

.select-search {
  width: 100%;
  flex-shrink: 0;
  padding: 10px 12px;
  background: var(--nav-card-bg);
  border: none;
  border-bottom: 1px solid var(--nav-border);
  color: var(--nav-text);
  font-size: 0.875rem;
  outline: none;
  box-sizing: border-box;
}

.select-search::placeholder {
  color: var(--nav-text-secondary);
}

.select-options {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.select-option {
  padding: 9px 12px;
  color: var(--nav-text);
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.15s;
}

.select-option:hover {
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  color: var(--nav-text);
}

.select-option.selected {
  background: color-mix(in srgb, var(--nav-primary) 22%, transparent);
  color: var(--nav-primary);
}

.select-no-results {
  padding: 16px;
  text-align: center;
  color: var(--nav-text-secondary);
  font-size: 0.875rem;
}

.select-options::-webkit-scrollbar {
  width: 6px;
}

.select-options::-webkit-scrollbar-track {
  background: transparent;
}

.select-options::-webkit-scrollbar-thumb {
  background: var(--nav-border);
  border-radius: 3px;
}

.tags-input-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 10px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 8px;
  min-height: 38px;
  align-items: center;
  transition: all 0.2s;
  position: relative;
}

.tags-input-container:focus-within {
  border-color: color-mix(in srgb, var(--nav-primary) 50%, transparent);
  background: var(--nav-card-hover);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nav-primary) 15%, transparent);
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  background: color-mix(in srgb, var(--nav-primary) 18%, transparent);
  color: var(--nav-primary);
  border: 1px solid color-mix(in srgb, var(--nav-primary) 35%, transparent);
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: all 0.2s;
}

.tag-item:hover {
  background: color-mix(in srgb, var(--nav-primary) 28%, transparent);
  border-color: color-mix(in srgb, var(--nav-primary) 55%, transparent);
}

.tag-item.editing {
  background: color-mix(in srgb, var(--nav-primary) 35%, transparent);
  border-color: var(--nav-primary);
}

.tag-edit-input {
  background: transparent;
  border: none;
  color: var(--nav-text);
  font-size: 0.8125rem;
  outline: none;
  width: 60px;
  padding: 0;
}

.tag-remove {
  background: none;
  border: none;
  color: color-mix(in srgb, var(--nav-primary) 65%, transparent);
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  padding: 0 2px;
  transition: color 0.2s;
}

.tag-remove:hover {
  color: var(--error, #ef4444);
}

.tag-input {
  flex: 1;
  min-width: 80px;
  background: transparent;
  border: none;
  color: var(--nav-text);
  font-size: 0.8125rem;
  outline: none;
  padding: 3px 0;
}

.tag-input::placeholder {
  color: var(--nav-text-secondary);
}

.tag-suggestions {
  background: var(--nav-bg);
  border: 1px solid var(--nav-border);
  border-radius: 8px;
  box-shadow: 0 10px 40px var(--shadow-lg, rgba(0,0,0,0.15));
  max-height: 200px;
  overflow-y: auto;
}

.tag-suggestion-item {
  padding: 8px 12px;
  color: var(--nav-text);
  font-size: 0.8125rem;
  cursor: pointer;
  transition: all 0.15s;
}

.tag-suggestion-item:hover {
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  color: var(--nav-primary);
}

.tag-suggestion-item:first-child {
  border-radius: 8px 8px 0 0;
}

.tag-suggestion-item:last-child {
  border-radius: 0 0 8px 8px;
}

.tag-suggestions::-webkit-scrollbar {
  width: 6px;
}

.tag-suggestions::-webkit-scrollbar-track {
  background: transparent;
}

.tag-suggestions::-webkit-scrollbar-thumb {
  background: var(--nav-border);
  border-radius: 3px;
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .detail-modal,
.modal-leave-to .detail-modal {
  transform: scale(0.95) translateY(20px);
}

.input-with-btn {
  display: flex;
  gap: 8px;
  align-items: stretch;
}

/* 描述标签行：右侧放紧凑动作按钮 */
.title-with-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ai-btn.ai-btn-sm {
  padding: 4px 10px;
  border-radius: 8px;
  gap: 4px;
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  text-transform: none;
}

.ai-btn.ai-btn-sm svg {
  width: 14px;
  height: 14px;
}

.input-with-btn > .detail-input,
.input-with-btn > .custom-select {
  flex: 1;
  min-width: 0;
}

.ai-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 14px;
  background: linear-gradient(135deg, var(--nav-primary), color-mix(in srgb, var(--nav-primary) 70%, #000));
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  font-family: inherit;
  flex-shrink: 0;
}

.ai-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px color-mix(in srgb, var(--nav-primary) 40%, transparent);
}

.ai-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-btn svg {
  width: 16px;
  height: 16px;
  stroke-width: 2;
}

.fetch-meta-btn {
  height: 38px;
  min-width: 76px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 10px;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 10px;
  color: var(--nav-text-secondary);
  font-family: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.fetch-meta-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  border-color: var(--nav-primary);
  color: var(--nav-primary);
  transform: translateY(-1px);
}

.fetch-meta-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 获取中：白色 spinner 在白底按钮上看不见，改用主题色，且不被 disabled 变淡 */
.fetch-meta-btn.is-fetching {
  opacity: 1;
  color: var(--nav-primary);
  border-color: color-mix(in srgb, var(--nav-primary) 45%, transparent);
  background: color-mix(in srgb, var(--nav-primary) 10%, transparent);
  cursor: default;
}

.fetch-meta-btn.is-fetching .mini-spinner {
  width: 12px;
  height: 12px;
  border-color: color-mix(in srgb, var(--nav-primary) 25%, transparent);
  border-top-color: var(--nav-primary);
}

.fetch-meta-label {
  font-size: 12px;
  white-space: nowrap;
}

.fetch-meta-btn svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.url-open-btn {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 10px;
  color: var(--nav-primary);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}
.url-open-btn:hover {
  background: color-mix(in srgb, var(--nav-primary) 12%, transparent);
  border-color: var(--nav-primary);
  transform: translateY(-1px);
}
.url-open-btn svg {
  width: 16px;
  height: 16px;
}

.icon-field-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.icon-field-row > .detail-input {
  flex: 1;
  min-width: 0;
}

.icon-clear-btn {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--nav-card-bg);
  border: 1px solid var(--nav-border);
  border-radius: 10px;
  color: var(--nav-text-secondary);
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.icon-clear-btn:hover {
  color: var(--nav-danger, #f87171);
  border-color: #f87171;
}

.icon-clear-btn svg {
  width: 16px;
  height: 16px;
}

.ai-suggestion {
  grid-column: 1 / -1;
  margin: 4px 0 0;
  padding: 8px 12px;
  background: color-mix(in srgb, var(--nav-primary) 10%, transparent);
  border-left: 3px solid var(--nav-primary);
  border-radius: 8px;
  font-size: 0.8125rem;
  color: var(--nav-text-secondary);
  line-height: 1.4;
}

.mini-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 900px) {
  .detail-modal-overlay {
    padding: 24px;
  }

  .detail-modal {
    max-height: 90vh;
  }
}

@media (max-width: 640px) {
  .detail-modal-overlay {
    padding: 12px;
  }

  .detail-modal {
    max-height: 92vh;
    border-radius: 16px;
  }

  .detail-body {
    padding: 14px 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  /* 单列时位置块落到 URL 下方，避免把 URL 输入框挤没 */
  .detail-section-row {
    grid-template-columns: 1fr;
  }

  .detail-footer {
    flex-wrap: wrap;
    row-gap: 10px;
  }

  .footer-right {
    margin-left: auto;
  }
}
</style>
