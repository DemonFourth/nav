const D1_TIMESTAMP = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/

export function normalizeTimestamp(value) {
  if (typeof value !== 'string') return null
  const match = D1_TIMESTAMP.exec(value.trim())
  if (!match) return null
  const [, date, time, , zone] = match
  if (!zone) return `${date} ${time}`
  const parsed = new Date(`${date}T${time}${zone}`)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString().slice(0, 19).replace('T', ' ')
}

function toFlag(value) {
  return value === true || value === 1 || value === '1' ? 1 : 0
}

export function buildCategoryInsertValues(category, { newParentId, calculatedDepth }) {
  return {
    name: category.name,
    position: typeof category.position === 'number' ? category.position : 0,
    parent_id: newParentId ?? null,
    depth: calculatedDepth,
    is_private: toFlag(category.is_private),
    description: category.description || '',
    created_at: normalizeTimestamp(category.created_at)
  }
}

export function buildBookmarkInsertValues(bookmark, { newCategoryId, position }) {
  const createdAt = normalizeTimestamp(bookmark.created_at)
  return {
    name: bookmark.name,
    url: bookmark.url,
    description: bookmark.description || null,
    icon: bookmark.icon || null,
    category_id: newCategoryId,
    position,
    is_private: toFlag(bookmark.is_private),
    tags: bookmark.tags || '',
    notes: bookmark.notes || '',
    created_at: createdAt,
    updated_at: normalizeTimestamp(bookmark.updated_at) || createdAt
  }
}
