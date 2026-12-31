import { getUrlComparisonVariants } from './_shared.js';
import { nextPositionAfter } from '../_positions.js';
import { loadHiddenCategoryIds, filterVisibleRows } from '../_visibility.js';

// GET all bookmarks
export async function onRequestGet(context) {
  const { env, request } = context;
  
  try {
    // 中间件已验签，只读取可信结果
    const isAuthenticated = context.data?.auth?.verified === true;

    const hiddenCategoryIds = isAuthenticated ? null : await loadHiddenCategoryIds(env.DB);

    // 获取 publicMode 设置（缺省私有）
    const publicModeSetting = await env.DB.prepare(
      'SELECT value FROM settings WHERE key = ?'
    ).bind('publicMode').first();

    const publicMode = publicModeSetting?.value === 'true';

    // URL 查重（与 POST 创建时的判定条件一致：忽略 http/https、www.、任意路径尾部斜杠）
    const exactUrl = new URL(request.url).searchParams.get('url');
    if (exactUrl !== null) {
      // 私密模式下匿名不能通过查重探测书签是否存在
      if (!publicMode && !isAuthenticated) {
        return new Response(JSON.stringify({ data: [], exactUrl: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const variants = getUrlComparisonVariants(exactUrl);
      let existing = null;

      if (variants.length > 0) {
        let duplicateQuery = `
          SELECT b.id, b.name, b.url, b.category_id, c.name as category_name
          FROM bookmarks b
          LEFT JOIN categories c ON b.category_id = c.id
          WHERE b.url IN (${variants.map(() => '?').join(', ')})
        `;
        if (!isAuthenticated) {
          duplicateQuery += ` AND b.is_private = 0`;
        }
        duplicateQuery += ` LIMIT 1`;

        existing = await env.DB.prepare(duplicateQuery).bind(...variants).first();
      }

      if (existing && hiddenCategoryIds?.has(existing.category_id)) {
        existing = null;
      }

      return new Response(JSON.stringify({
        data: existing ? [existing] : [],
        exactUrl: true
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // 如果是非公开模式且未登录，返回空数组
    if (!publicMode && !isAuthenticated) {
      return new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    let query = `
      SELECT b.*, c.name as category_name
      FROM bookmarks b
      LEFT JOIN categories c ON b.category_id = c.id
    `;
    
    // 未登录只能看到公开书签
    if (!isAuthenticated) {
      query += ` WHERE b.is_private = 0`;
    }
    
    // position 相同时用 id 兜底：历史数据大量 position=0，没有兜底时同组顺序由查询计划决定
    query += ` ORDER BY b.category_id, b.position, b.id`;
    
    const { results } = await env.DB.prepare(query).all();

    const visibleBookmarks = filterVisibleRows(results || [], hiddenCategoryIds);
    
    return new Response(JSON.stringify({ data: visibleBookmarks }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch bookmarks' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// POST create bookmark
export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const { name, url, description, icon, category_id, is_private, tags, notes } = await request.json();
    
    // 验证 URL 格式和协议
    if (!url || typeof url !== 'string') {
      return new Response(JSON.stringify({ error: 'URL 不能为空' }), {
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
    
    // 检查 URL 是否已存在（忽略 http/https、www.、任意路径尾部斜杠）
    const urlVariants = getUrlComparisonVariants(trimmedUrl);
    const existingBookmark = await env.DB.prepare(
      `SELECT b.id, b.name, b.url, b.category_id, c.name as category_name 
       FROM bookmarks b 
       LEFT JOIN categories c ON b.category_id = c.id 
       WHERE b.url IN (${urlVariants.map(() => '?').join(', ')})
       LIMIT 1`
    ).bind(...urlVariants).first();
    
    if (existingBookmark) {
      return new Response(JSON.stringify({
        success: false,
        duplicate: true,
        error: '该 URL 已存在',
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
    
    // 获取该分类下的最大position
    const { position: maxPosition } = await env.DB.prepare(
      'SELECT COALESCE(MAX(position), -1) as position FROM bookmarks WHERE category_id = ?'
    ).bind(category_id).first();
    
    const newPosition = nextPositionAfter(maxPosition);
    const isPrivate = is_private ? 1 : 0;
    
    const result = await env.DB.prepare(
      'INSERT INTO bookmarks (name, url, description, icon, category_id, position, is_private, tags, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(name, url, description || null, icon || null, category_id, newPosition, isPrivate, tags || '', notes || '').run();
    
    return new Response(JSON.stringify({
      success: true,
      id: result.meta.last_row_id
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create bookmark' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
