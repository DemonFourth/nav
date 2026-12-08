// 未登录访客可见的外观类设置；其余键（ai_ / activeSettingsTab / displayMode 等）需要登录
export const PUBLIC_SETTINGS_KEYS = new Set([
  'customTitle',
  'footerContent',
  'avatarUrl',
  'themeMode',
  'randomWallpaper',
  'wallpaperApi',
  'showSearch',
  'hideEmptyCategories',
  'publicMode',
  'enabledSearchEngines',
  'enabledSearchEnginesPanel'
]);

// secret_ 键对所有人隐藏；未登录时只保留 PUBLIC_SETTINGS_KEYS
export function filterSettingsForViewer(rows, isAuthenticated) {
  const settings = {};
  for (const row of rows) {
    if (row.key?.toLowerCase().startsWith('secret_')) continue;
    if (!isAuthenticated && !PUBLIC_SETTINGS_KEYS.has(row.key)) continue;
    settings[row.key] = row.value;
  }
  return settings;
}

// GET all settings
export async function onRequestGet(context) {
  const { env } = context;

  try {
    const isAuthenticated = context.data?.auth?.verified === true;
    const { results } = await env.DB.prepare(
      'SELECT key, value FROM settings ORDER BY key'
    ).all();

    const settings = filterSettingsForViewer(results || [], isAuthenticated);

    return new Response(JSON.stringify({
      success: true,
      data: settings
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch settings' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// POST update settings
export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const { settings } = await request.json();
    
    if (!settings || typeof settings !== 'object') {
      return new Response(JSON.stringify({ error: 'Invalid settings data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // 批量更新设置
    const statements = Object.entries(settings).map(([key, value]) => 
      env.DB.prepare(
        'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)'
      ).bind(key, value)
    );
    
    await env.DB.batch(statements);
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Settings API Error:', error);
    return new Response(JSON.stringify({ 
      error: 'Failed to update settings',
      details: error.message 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
