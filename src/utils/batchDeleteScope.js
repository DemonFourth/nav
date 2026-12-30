// 批量操作的作用范围：选中集合与当前可见集合的交集、分类树展开与书签统计。
// 纯函数，供 App.vue 与 NavSettingsModal.vue 共用，可直接单测。

function toPositiveInt(raw) {
  const id = typeof raw === 'number' ? raw : Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * 只保留「当前可见且已选中」的书签 id（保持选中顺序、去重、过滤非法值）。
 * 筛选/搜索把书签隐藏后，这些 id 不应再进入批量删除或移动的请求。
 */
export function pickVisibleSelectedIds(selectedIds, visibleIds) {
  const visible = new Set()
  for (const raw of visibleIds || []) {
    const id = toPositiveInt(raw)
    if (id !== null) visible.add(id)
  }
  const seen = new Set()
  const result = []
  for (const raw of selectedIds || []) {
    const id = toPositiveInt(raw)
    if (id === null || seen.has(id) || !visible.has(id)) continue
    seen.add(id)
    result.push(id)
  }
  return result
}

/**
 * 展开批量删除分类的影响范围：选中分类 + 全部后代分类（Number 集合）。
 * 与后端 batch-operations delete-categories 的展开口径一致，用于确认框提示影响范围。
 */
export function collectCategoryScope(categoryIds, categories) {
  const children = new Map()
  for (const cat of categories || []) {
    const id = toPositiveInt(cat?.id)
    const parent = cat?.parent_id == null ? null : toPositiveInt(cat.parent_id)
    if (id === null || parent === null) continue
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent).push(id)
  }
  const scope = new Set()
  const queue = []
  for (const raw of categoryIds || []) {
    const id = toPositiveInt(raw)
    if (id === null || scope.has(id)) continue
    scope.add(id)
    queue.push(id)
  }
  while (queue.length > 0) {
    const current = queue.shift()
    for (const childId of children.get(current) || []) {
      if (scope.has(childId)) continue
      scope.add(childId)
      queue.push(childId)
    }
  }
  return scope
}

/** 统计落在给定分类 id 集合内的书签数（私密书签同样计入）。 */
export function countBookmarksInScope(bookmarks, scope) {
  const ids = scope instanceof Set ? scope : new Set(scope || [])
  let count = 0
  for (const bookmark of bookmarks || []) {
    const id = toPositiveInt(bookmark?.category_id)
    if (id !== null && ids.has(id)) count++
  }
  return count
}
