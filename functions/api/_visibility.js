// 分类可见性：私密分类及其全部后代对匿名不可见
export function buildHiddenCategoryIds(categories) {
  const childrenByParent = new Map()
  const hidden = new Set()

  for (const category of categories) {
    if (Number(category.is_private) === 1) hidden.add(category.id)
    const parentKey = category.parent_id ?? null
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, [])
    childrenByParent.get(parentKey).push(category)
  }

  const queue = [...hidden]
  while (queue.length > 0) {
    const parentId = queue.shift()
    for (const child of childrenByParent.get(parentId) || []) {
      if (!hidden.has(child.id)) {
        hidden.add(child.id)
        queue.push(child.id)
      }
    }
  }

  return hidden
}

export async function loadHiddenCategoryIds(db) {
  const { results } = await db
    .prepare('SELECT id, parent_id, is_private FROM categories')
    .all()
  return buildHiddenCategoryIds(results || [])
}

export function filterVisibleRows(rows, hiddenIds, idKey = 'category_id') {
  if (!hiddenIds) return rows
  return rows.filter((row) => !hiddenIds.has(row[idKey]))
}
