import { getUrlComparisonVariants } from './_shared.js';
import { planReorder } from '../_positions.js';

// 分类 id 归一化：'' / null / undefined 统一成 null（未分类），其余转数字。
// 前端表单里 category_id 可能是空串（没动过下拉）或字符串，直接比较会误判成「换了分类」。
function normalizeCategoryId(value) {
  if (value === null || value === undefined || value === '') return null;
  const id = Number(value);
  return Number.isFinite(id) ? id : null;
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

// PUT update bookmark
export async function onRequestPut(context) {
  const { request, env, params } = context;
  const id = params.id;
  
  try {
    const body = await request.json();
    const { name, url, description, icon, category_id, is_private, tags, notes, position } = body;
    const isPrivate = is_private ? 1 : 0;

    // 先读自身：后面要拿它判断「分类有没有变」、以及自己在原分类里的位置。
    // 读必须早于任何写，否则书签不存在时会走到「更新 0 行也返回成功」。
    const existing = await env.DB.prepare(
      'SELECT id, category_id, position FROM bookmarks WHERE id = ?'
    ).bind(id).first();

    if (!existing) {
      return jsonResponse({ error: '书签不存在' }, 404);
    }

    // position 必须显式判空：0 是最常见的值，用真假值判断会把「移到第一位」当成没传。
    const positionProvided = position !== undefined && position !== null;
    if (positionProvided && !Number.isInteger(position)) {
      return jsonResponse({ error: 'position 必须是整数' }, 400);
    }
    
    // 验证 URL 格式和协议
    if (url !== undefined) {
      if (typeof url !== 'string' || !url.trim()) {
        return new Response(JSON.stringify({ error: 'URL 必须是非空字符串' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const trimmedUrl = url.trim();
      try {
        const parsedUrl = new URL(trimmedUrl);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
          return new Response(JSON.stringify({ error: '只支持 http 和 https 协议的链接' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      } catch (e) {
        return new Response(JSON.stringify({ error: 'URL 格式无效' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    
    // 仅在 URL 被修改时检查是否重复（根路径忽略尾斜杠差异）
    if (url !== undefined) {
      const urlVariants = getUrlComparisonVariants(url);
      const existingBookmark = await env.DB.prepare(
        `SELECT b.id, b.name, b.url, b.category_id, c.name as category_name 
         FROM bookmarks b 
         LEFT JOIN categories c ON b.category_id = c.id 
         WHERE b.url IN (${urlVariants.map(() => '?').join(', ')}) AND b.id != ?
         LIMIT 1`
      ).bind(...urlVariants, id).first();
      
      if (existingBookmark) {
        return new Response(JSON.stringify({
          success: false,
          duplicate: true,
          error: '该 URL 已被其他书签使用',
          existingBookmark: {
            id: existingBookmark.id,
            name: existingBookmark.name,
            url: existingBookmark.url,
            category_id: existingBookmark.category_id,
            category_name: existingBookmark.category_name
          }
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    
    // 目标分类与旧分类都归一化后再比，避免 '' / 字符串被当成换分类
    const existingCategoryId = normalizeCategoryId(existing.category_id);
    const targetCategoryId = category_id === undefined
      ? existingCategoryId
      : normalizeCategoryId(category_id);
    const categoryChanged = targetCategoryId !== existingCategoryId;

    // 目标分类的兄弟（排除自己），按展示顺序取。带上 position 用于「保持相对顺序」的计算。
    const siblings = (await env.DB.prepare(
      'SELECT id, position FROM bookmarks WHERE category_id IS ? AND id != ? ORDER BY position, id'
    ).bind(targetCategoryId, id).all()).results ?? [];

    let insertIndex;
    if (positionProvided) {
      // 越界夹到 [0, siblings.length] 由 planReorder 负责
      insertIndex = position;
    } else if (categoryChanged) {
      insertIndex = siblings.length; // 换分类又没指定位置 → 追加末尾（与批量移动一致）
    } else {
      // 分类没变也没指定位置：保持相对顺序。在「排除自己」的序列里，排在自己前面的条数
      // 就是自己的插入下标（后面那些本来就排在自己之后）。
      insertIndex = siblings.filter(row => row.position < existing.position).length;
    }

    const plan = planReorder(siblings, Number(id), insertIndex);

    // 字段 UPDATE + 目标分类整组重排 +（仅换分类时）旧分类重排，全部放进一次 batch：
    // 任一语句失败整体回滚，不会留下「字段改了顺序没改」的中间态。
    const statements = [
      env.DB.prepare(
        'UPDATE bookmarks SET name = ?, url = ?, description = ?, icon = ?, category_id = ?, is_private = ?, tags = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).bind(name, url, description || null, icon || null, targetCategoryId, isPrivate, tags || '', notes || '', id),
      ...plan.map(entry =>
        env.DB.prepare('UPDATE bookmarks SET position = ? WHERE id = ?').bind(entry.position, entry.id)
      )
    ];

    if (categoryChanged) {
      const remaining = (await env.DB.prepare(
        'SELECT id FROM bookmarks WHERE category_id IS ? AND id != ? ORDER BY position, id'
      ).bind(existingCategoryId, id).all()).results ?? [];

      remaining.forEach((row, index) => {
        statements.push(
          env.DB.prepare('UPDATE bookmarks SET position = ? WHERE id = ?').bind(index, row.id)
        );
      });
    }

    await env.DB.batch(statements);

    const finalPosition = plan.find(entry => entry.id === Number(id))?.position ?? 0;

    return jsonResponse({ success: true, category_id: targetCategoryId, position: finalPosition });
  } catch (error) {
    return jsonResponse({ error: 'Failed to update bookmark' }, 500);
  }
}

// DELETE bookmark
export async function onRequestDelete(context) {
  const { env, params } = context;
  const id = params.id;
  
  try {
    await env.DB.prepare('DELETE FROM bookmarks WHERE id = ?').bind(id).run();
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete bookmark' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

