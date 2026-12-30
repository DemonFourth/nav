// GET: 获取所有空分类列表
// POST: 删除所有空分类

// Map 的键比较是严格相等：数字 1 与字符串 "1" 会被当成两个不同的键。
// 分类树与书签计数的键统一归一化成正整数，避免子分类挂不到父分类、
// 父分类被误判为空后被级联删除（连同子树里的书签）。
function normalizeId(value) {
  if (value === null || value === undefined || value === '') return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// 递归获取分类的所有后代ID
function getDescendantIds(categoryId, categoriesMap) {
  const descendants = [];
  const category = categoriesMap.get(categoryId);

  if (!category || !category.children) {
    return descendants;
  }

  category.children.forEach(childId => {
    descendants.push(childId);
    descendants.push(...getDescendantIds(childId, categoriesMap));
  });

  return descendants;
}

// 检查分类及其所有子分类是否都没有书签
function isCategoryTreeEmpty(categoryId, categoriesMap, bookmarksByCategoryId) {
  const id = normalizeId(categoryId);
  // 非法 id 无法判断归属，按「非空」处理：宁可漏删，也不误删
  if (id === null) return false;

  // 检查当前分类是否有书签
  if (bookmarksByCategoryId.has(id) && bookmarksByCategoryId.get(id) > 0) {
    return false;
  }

  // 检查所有子分类
  const descendantIds = getDescendantIds(id, categoriesMap);
  for (const descId of descendantIds) {
    if (bookmarksByCategoryId.has(descId) && bookmarksByCategoryId.get(descId) > 0) {
      return false;
    }
  }

  return true;
}

// 由原始查询结果构建分类映射（键统一为数字 id），并挂好父子关系
function buildCategoriesMap(allCategories) {
  const categoriesMap = new Map();
  allCategories.forEach(cat => {
    const id = normalizeId(cat.id);
    if (id === null) return;
    categoriesMap.set(id, { ...cat, id, children: [] });
  });

  allCategories.forEach(cat => {
    const id = normalizeId(cat.id);
    const parentId = normalizeId(cat.parent_id);
    if (id === null || parentId === null) return;
    const parent = categoriesMap.get(parentId);
    if (parent) parent.children.push(id);
  });

  return categoriesMap;
}

// 由 GROUP BY 结果构建「分类 id -> 书签数」映射（键统一为数字 id）
function buildBookmarksByCategoryId(bookmarkCounts) {
  const bookmarksByCategoryId = new Map();
  bookmarkCounts.forEach(bc => {
    const id = normalizeId(bc.category_id);
    const count = Number(bc.count);
    if (id === null || !Number.isFinite(count)) return;
    bookmarksByCategoryId.set(id, count);
  });
  return bookmarksByCategoryId;
}

// 找出真正的空分类（本身和所有子分类都没有书签）
function findEmptyCategories(allCategories, bookmarkCounts) {
  const categoriesMap = buildCategoriesMap(allCategories);
  const bookmarksByCategoryId = buildBookmarksByCategoryId(bookmarkCounts);

  return allCategories.filter(cat => {
    const id = normalizeId(cat.id);
    if (id === null) return false;
    return isCategoryTreeEmpty(id, categoriesMap, bookmarksByCategoryId);
  });
}

export async function onRequestGet(context) {
  const { env } = context;

  try {
    // 中间件已验签，只读取可信结果
    if (context.data?.auth?.verified !== true) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 获取所有分类
    const { results: allCategories } = await env.DB.prepare(`
      SELECT id, name, parent_id
      FROM categories
      ORDER BY name
    `).all();

    // 获取每个分类的书签数量（私密书签同样计入，不按 is_private 过滤）
    const { results: bookmarkCounts } = await env.DB.prepare(`
      SELECT category_id, COUNT(*) as count
      FROM bookmarks
      GROUP BY category_id
    `).all();

    const emptyCategories = findEmptyCategories(allCategories || [], bookmarkCounts || []);

    return new Response(JSON.stringify({
      success: true,
      emptyCategories: emptyCategories.map(cat => ({ id: normalizeId(cat.id), name: cat.name })),
      count: emptyCategories.length
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Get empty categories error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch empty categories' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPost(context) {
  const { env } = context;

  try {
    // 中间件已验签，只读取可信结果
    if (context.data?.auth?.verified !== true) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 获取所有分类
    const { results: allCategories } = await env.DB.prepare(`
      SELECT id, name, parent_id
      FROM categories
    `).all();

    // 获取每个分类的书签数量（私密书签同样计入，不按 is_private 过滤）
    const { results: bookmarkCounts } = await env.DB.prepare(`
      SELECT category_id, COUNT(*) as count
      FROM bookmarks
      GROUP BY category_id
    `).all();

    const emptyCategories = findEmptyCategories(allCategories || [], bookmarkCounts || []);

    if (emptyCategories.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        deletedCount: 0,
        message: '没有空分类需要清理'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 提取分类 ID
    const categoryIds = emptyCategories.map(cat => normalizeId(cat.id));

    // 批量删除空分类（级联删除由数据库外键处理）
    const placeholders = categoryIds.map(() => '?').join(',');
    await env.DB.prepare(
      `DELETE FROM categories WHERE id IN (${placeholders})`
    ).bind(...categoryIds).run();

    return new Response(JSON.stringify({
      success: true,
      deletedCount: categoryIds.length,
      deletedCategories: emptyCategories.map(cat => ({ id: normalizeId(cat.id), name: cat.name }))
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Cleanup empty categories error:', error);
    return new Response(JSON.stringify({ error: 'Failed to cleanup empty categories' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
