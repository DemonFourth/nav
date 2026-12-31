// 书签排序的前端纯函数：与后端 planReorder 保持同一套规则，便于 Node 单测。
// 只重写 position，其余字段原样保留；返回新数组，Vue 里做不可变替换。

function normalizeCategoryId(value) {
  if (value === null || value === undefined || value === '') return null
  const id = Number(value)
  return Number.isFinite(id) ? id : null
}

function byPositionThenId(a, b) {
  return (a.position ?? 0) - (b.position ?? 0) || a.id - b.id
}

// 把 list 里 movingId 移到 targetCategoryId 的第 targetIndex 位（0-based，越界夹取）。
// 目标分类与（跨分类时的）旧分类的 position 都会重写成连续的 0..n-1。
export function applyMove(list, movingId, targetCategoryId, targetIndex) {
  const moving = list.find(b => b.id === movingId)
  if (!moving) return list.slice()

  const targetId = normalizeCategoryId(targetCategoryId)
  const fromId = normalizeCategoryId(moving.category_id)

  const siblings = list
    .filter(b => b.id !== movingId && normalizeCategoryId(b.category_id) === targetId)
    .sort(byPositionThenId)

  const index = clampIndex(targetIndex, siblings.length)

  const positionById = new Map()
  insertMoving(siblings, movingId, index).forEach((id, position) => positionById.set(id, position))

  // 旧分类只剩其余项：整组重写，避免留下空洞
  if (fromId !== targetId) {
    list
      .filter(b => b.id !== movingId && normalizeCategoryId(b.category_id) === fromId)
      .sort(byPositionThenId)
      .forEach((b, position) => positionById.set(b.id, position))
  }

  return list.map(b => {
    if (!positionById.has(b.id)) return b
    const patch = { position: positionById.get(b.id) }
    if (b.id === movingId) patch.category_id = targetId
    return { ...b, ...patch }
  })
}

function insertMoving(siblings, movingId, index) {
  const ids = siblings.map(s => s.id)
  ids.splice(index, 0, movingId)
  return ids
}

function clampIndex(value, length) {
  const n = Math.trunc(Number(value))
  if (Number.isNaN(n)) return length
  return Math.max(0, Math.min(n, length))
}
