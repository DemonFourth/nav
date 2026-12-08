# 公开 API 暴露面收敛 实施计划（2026-12-08）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把匿名 API 的能力收敛到「公开书签 / 分类浏览」，移除 AI 配置、元数据抓取、开放图标代理，并让分类隐私真正按树生效、publicMode 缺省安全。

**Architecture:** 所有可见性判定复用中间件验签后的 `context.data.auth.verified`；新增一个分类可见性 helper 供 bookmarks / categories / bootstrap 共用；settings 与 ai-status 改为按登录态返回不同字段集；icon-proxy 增加域名白名单与私网拦截。每项独立 commit，可单独 revert。

**Tech Stack:** Cloudflare Pages Functions、D1、Vue 3（`<script setup>`）、Node 内置 `node --test`。

**Spec:** `docs/superpowers/specs/2026-12-08-api-exposure-hardening-design.md`

## Global Constraints

- 不改认证机制：token 仍是 `时间戳.类型.hash`，`long` 30 天 / `short` 30 分钟；服务端只信 `context.data.auth.verified`。
- 书签/分类公开本身、CORS `*` 保持不动。
- `notes` 保持公开；token 吊销、代码层限流不在本轮。
- 所有 commit 使用 `hardening:` 前缀，一个任务一个 commit，不 push。
- 不批量修改存量数据；`publicMode` 上线前先写库（见 Task 7）。
- 组件交互没有自动化测试，前端改动靠浏览器手动验证。

## 文件结构

| 文件 | 操作 | 职责 |
|---|---|---|
| `functions/api/_visibility.js` | 新增 | 私密分类子树计算、可见行过滤 |
| `functions/api/bookmarks/index.js` | 修改 | 未登录过滤不可见书签（含 `?url=` 查重） |
| `functions/api/categories/index.js` | 修改 | 未登录过滤不可见分类 |
| `functions/api/bootstrap.js` | 修改 | 分类过滤 + 标签只从可见书签聚合 |
| `functions/api/settings/index.js` | 修改 | 公开键白名单 |
| `functions/api/ai/status.js` | 修改 | 未登录精简响应 |
| `functions/_middleware.js` | 修改 | `/api/fetch-metadata` 移出公开名单 |
| `src/utils/pageMetadata.js` | 修改 | 401 提示 |
| `functions/api/icon-proxy.js` | 修改 | 域名白名单、私网拦截、大小上限 |
| `src/composables/useSettings.js` | 修改 | `publicMode` 本地缺省私有 |
| `src/components/BookmarkDialog.vue` | 修改 | 新建默认继承分类私密 |
| `src/components/NavBookmarkEditModal.vue` | 修改 | 新建默认继承分类私密 |
| `src/components/CategoryCreateDialog.vue` | 修改 | 新建子分类继承父级私密 |
| `src/views/NavItemView.vue` | 修改 | 透传 `isPrivate` |
| `src/components/settings/MenuSettings.vue` | 修改 | 透传 `isPrivate` |
| `tests/visibility.test.js` | 新增 | 可见性 helper 单测 |
| `tests/settings-public.test.js` | 新增 | 设置白名单单测 |
| `tests/ai-status.test.js` | 新增 | AI 状态字段单测 |
| `tests/icon-proxy-guard.test.js` | 新增 | 私网/端口守卫单测 |
| `AGENTS.md` | 修改 | 记录公开面约定 |

---

### Task 1: 分类可见性 helper

**Files:**
- Create: `functions/api/_visibility.js`
- Test: `tests/visibility.test.js`

**Interfaces:**
- Produces:
  - `buildHiddenCategoryIds(categories: Array<{id, parent_id, is_private}>): Set<number>` — 私密分类自身与全部后代
  - `loadHiddenCategoryIds(db): Promise<Set<number>>`
  - `filterVisibleRows(rows, hiddenIds: Set|null, idKey = 'category_id'): Array` — `hiddenIds` 为 `null` 时原样返回

- [ ] **Step 1: 写失败测试**

创建 `tests/visibility.test.js`：

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHiddenCategoryIds, filterVisibleRows } from '../functions/api/_visibility.js'

const cat = (id, parent_id, is_private = 0) => ({ id, parent_id, is_private })

test('私密分类自身不可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 1)])
  assert.equal(hidden.has(1), true)
})

test('私密分类的整棵子树不可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 1), cat(2, 1), cat(3, 2), cat(4, null)])
  assert.deepEqual([...hidden].sort((a, b) => a - b), [1, 2, 3])
  assert.equal(hidden.has(4), false)
})

test('公开分类的子分类保持可见', () => {
  const hidden = buildHiddenCategoryIds([cat(1, null, 0), cat(2, 1)])
  assert.equal(hidden.size, 0)
})

test('五层深度全部被标记且不重复', () => {
  const rows = [cat(1, null, 1), cat(2, 1), cat(3, 2), cat(4, 3), cat(5, 4), cat(6, null, 0)]
  const hidden = buildHiddenCategoryIds(rows)
  assert.deepEqual([...hidden].sort((a, b) => a - b), [1, 2, 3, 4, 5])
  assert.equal(hidden.has(6), false)
})

test('filterVisibleRows 按 category_id 过滤；null 时原样返回', () => {
  const rows = [{ category_id: 1 }, { category_id: 2 }]
  assert.deepEqual(filterVisibleRows(rows, new Set([1])), [{ category_id: 2 }])
  assert.equal(filterVisibleRows(rows, null).length, 2)
})

test('filterVisibleRows 支持自定义 idKey', () => {
  const rows = [{ id: 1 }, { id: 2 }]
  assert.deepEqual(filterVisibleRows(rows, new Set([2]), 'id'), [{ id: 1 }])
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/visibility.test.js`
Expected: FAIL，`Cannot find module '../functions/api/_visibility.js'`

- [ ] **Step 3: 实现 helper**

创建 `functions/api/_visibility.js`：

```js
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/visibility.test.js`
Expected: PASS，全部 6 个用例

- [ ] **Step 5: 提交**

```bash
git add functions/api/_visibility.js tests/visibility.test.js
git commit -m "hardening(1/9): 分类可见性 helper（私密子树）"
```

---

### Task 2: 公开读接口应用可见性

**Files:**
- Modify: `functions/api/bookmarks/index.js`
- Modify: `functions/api/categories/index.js`
- Modify: `functions/api/bootstrap.js`

**Interfaces:**
- Consumes: Task 1 的 `loadHiddenCategoryIds(db)`、`buildHiddenCategoryIds(categories)`、`filterVisibleRows(rows, hiddenIds, idKey)`

- [ ] **Step 1: 修改书签列表与查重**

在 `functions/api/bookmarks/index.js` 顶部增加：

```js
import { loadHiddenCategoryIds, filterVisibleRows } from '../_visibility.js';
```

在 `const isAuthenticated = ...` 之后增加：

```js
    const hiddenCategoryIds = isAuthenticated ? null : await loadHiddenCategoryIds(env.DB);
```

在 `?url=` 分支的 `existing` 查询之后增加：

```js
      if (existing && hiddenCategoryIds?.has(existing.category_id)) {
        existing = null;
      }
```

主查询 `const { results } = ...` 之后、返回之前，改为：

```js
    const visibleBookmarks = filterVisibleRows(results || [], hiddenCategoryIds);

    return new Response(JSON.stringify({ data: visibleBookmarks }), {
```

（原返回体里的 `data: results` 删除，其余不变。）

- [ ] **Step 2: 修改分类列表**

在 `functions/api/categories/index.js` 顶部增加：

```js
import { buildHiddenCategoryIds, filterVisibleRows } from '../_visibility.js';
```

将未登录查询分支替换为：

```js
    const { results } = await env.DB.prepare(
      'SELECT * FROM categories ORDER BY depth, position'
    ).all();

    const hiddenIds = isAuthenticated ? null : buildHiddenCategoryIds(results || []);
    const data = filterVisibleRows(results || [], hiddenIds, 'id');

    return new Response(JSON.stringify({ data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
```

删除原来的 `let query = ... WHERE is_private = 0 ...` 整段。

- [ ] **Step 3: 修改 bootstrap**

在 `functions/api/bootstrap.js` 顶部增加：

```js
import { buildHiddenCategoryIds } from './_visibility.js';
```

将两个 SQL 改为：

```js
    const categorySql = 'SELECT * FROM categories ORDER BY depth, position';

    const tagSql =
      "SELECT tags, category_id FROM bookmarks WHERE tags IS NOT NULL AND tags != ''" +
      (isAuthenticated ? '' : ' AND is_private = 0');
```

在 `const rawCategories = categoryRows.results || [];` 处改为：

```js
    const allCategories = categoryRows.results || [];
    const hiddenIds = isAuthenticated ? new Set() : buildHiddenCategoryIds(allCategories);
    const rawCategories = allCategories.filter((cat) => !hiddenIds.has(cat.id));
```

标签聚合循环内增加跳过：

```js
    for (const row of tagRows.results || []) {
      if (hiddenIds.has(row.category_id)) continue;
      String(row.tags || '')
```

- [ ] **Step 4: 构建与既有测试**

Run: `npm run build`
Expected: 构建成功，无语法错误

Run: `node --test tests/visibility.test.js`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add functions/api/bookmarks/index.js functions/api/categories/index.js functions/api/bootstrap.js
git commit -m "hardening(2/9): 公开读接口按分类树过滤私密子树"
```

---

### Task 3: 设置接口白名单

**Files:**
- Modify: `functions/api/settings/index.js`
- Test: `tests/settings-public.test.js`

**Interfaces:**
- Produces: `filterSettingsForViewer(rows, isAuthenticated): Record<string,string>`
- `PUBLIC_SETTINGS_KEYS` 固定为：`customTitle, footerContent, avatarUrl, themeMode, randomWallpaper, wallpaperApi, showSearch, hideEmptyCategories, publicMode, enabledSearchEngines, enabledSearchEnginesPanel`

- [ ] **Step 1: 写失败测试**

创建 `tests/settings-public.test.js`：

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { filterSettingsForViewer, PUBLIC_SETTINGS_KEYS } from '../functions/api/settings/index.js'

const rows = [
  { key: 'themeMode', value: 'dark' },
  { key: 'wallpaperApi', value: 'https://api.example.com/wallpaper' },
  { key: 'ai_custom_prompt_description', value: '内部提示词' },
  { key: 'activeSettingsTab', value: 'ai' },
  { key: 'displayMode', value: 'nav-item' },
  { key: 'secret_openai_api_key', value: 'sk-test' }
]

test('匿名只返回白名单', () => {
  const out = filterSettingsForViewer(rows, false)
  assert.deepEqual(out, {
    themeMode: 'dark',
    wallpaperApi: 'https://api.example.com/wallpaper'
  })
})

test('匿名不返回任何 ai_ 键', () => {
  const out = filterSettingsForViewer(rows, false)
  assert.equal(Object.keys(out).some((key) => key.startsWith('ai_')), false)
})

test('登录返回除 secret_ 外的全部键', () => {
  const out = filterSettingsForViewer(rows, true)
  assert.deepEqual(Object.keys(out).sort(), [
    'activeSettingsTab',
    'ai_custom_prompt_description',
    'displayMode',
    'themeMode',
    'wallpaperApi'
  ])
})

test('白名单包含访客外观键', () => {
  for (const key of ['themeMode', 'publicMode', 'enabledSearchEngines']) {
    assert.equal(PUBLIC_SETTINGS_KEYS.has(key), true)
  }
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/settings-public.test.js`
Expected: FAIL，`PUBLIC_SETTINGS_KEYS` 未导出

- [ ] **Step 3: 实现白名单**

在 `functions/api/settings/index.js` 顶部、`onRequestGet` 之前增加：

```js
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

export function filterSettingsForViewer(rows, isAuthenticated) {
  const settings = {};
  for (const row of rows) {
    if (row.key?.startsWith('secret_')) continue;
    if (!isAuthenticated && !PUBLIC_SETTINGS_KEYS.has(row.key)) continue;
    settings[row.key] = row.value;
  }
  return settings;
}
```

将 handler 里的转换逻辑替换为：

```js
    const isAuthenticated = context.data?.auth?.verified === true;
    const { results } = await env.DB.prepare(
      'SELECT key, value FROM settings ORDER BY key'
    ).all();

    const settings = filterSettingsForViewer(results || [], isAuthenticated);

    return new Response(JSON.stringify({
      success: true,
      data: settings
    }), {
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/settings-public.test.js`
Expected: PASS，4 个用例

- [ ] **Step 5: 提交**

```bash
git add functions/api/settings/index.js tests/settings-public.test.js
git commit -m "hardening(3/9): 设置接口未登录仅返回外观白名单"
```

---

### Task 4: AI 状态精简

**Files:**
- Modify: `functions/api/ai/status.js`
- Test: `tests/ai-status.test.js`

**Interfaces:**
- Produces: `buildStatusPayload(status, isAuthenticated): object`
  - `status = { enabled, source, baseUrl, model }`
  - 匿名返回 `{ success: true, enabled }`；登录返回全部字段

- [ ] **Step 1: 写失败测试**

创建 `tests/ai-status.test.js`：

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildStatusPayload } from '../functions/api/ai/status.js'

const status = {
  enabled: true,
  source: 'env',
  baseUrl: 'https://cli-proxy.example.com/v1',
  model: 'openrouter/free'
}

test('匿名只暴露 enabled', () => {
  assert.deepEqual(buildStatusPayload(status, false), { success: true, enabled: true })
})

test('登录返回完整字段', () => {
  assert.deepEqual(buildStatusPayload(status, true), {
    success: true,
    enabled: true,
    source: 'env',
    baseUrl: 'https://cli-proxy.example.com/v1',
    model: 'openrouter/free'
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/ai-status.test.js`
Expected: FAIL，`buildStatusPayload` 未导出

- [ ] **Step 3: 实现**

在 `functions/api/ai/status.js` 的 `onRequestGet` 之前增加：

```js
export function buildStatusPayload(status, isAuthenticated) {
  const payload = { success: true, enabled: status.enabled };
  if (isAuthenticated) {
    payload.source = status.source;
    payload.baseUrl = status.baseUrl;
    payload.model = status.model;
  }
  return payload;
}
```

将 handler 的返回体替换为：

```js
    const isAuthenticated = context.data?.auth?.verified === true;

    return new Response(JSON.stringify(buildStatusPayload({
      enabled,
      source: hasEnvKey ? 'env' : (hasDbKey ? 'db' : 'none'),
      baseUrl: config.baseUrl,
      model: config.model
    }, isAuthenticated)), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/ai-status.test.js`
Expected: PASS，2 个用例

- [ ] **Step 5: 提交**

```bash
git add functions/api/ai/status.js tests/ai-status.test.js
git commit -m "hardening(4/9): AI 状态未登录不再返回网关与模型"
```

---

### Task 5: 元数据抓取要求登录

**Files:**
- Modify: `functions/_middleware.js:50-59`
- Modify: `src/utils/pageMetadata.js`
- Test: `tests/page-metadata.test.js`

- [ ] **Step 1: 写失败测试**

在 `tests/page-metadata.test.js` 末尾追加：

```js
test('401 提示登录而不是网络错误', async () => {
  await withFetch(
    async () => new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    ),
    async () => {
      const result = await fetchPageMetadata('https://example.com')
      assert.deepEqual(result, { success: false, error: '登录已过期，请先登录' })
    }
  )
})
```

Run: `node --test tests/page-metadata.test.js`
Expected: FAIL，实际 error 为「获取失败，请手动输入」

- [ ] **Step 2: 移出公开名单**

在 `functions/_middleware.js` 的 `PUBLIC_READ_PATHS` 中删除：

```js
  '/api/fetch-metadata',
```

- [ ] **Step 3: 前端 401 分支与认证头**

该文件直连 `fetch`，不会自动带认证头；去掉公开名单后必须自行附加 token。在 `src/utils/pageMetadata.js` 增加：

```js
function getAuthHeaders() {
  try {
    if (typeof localStorage === 'undefined') return {}
    const token = localStorage.getItem('authToken')
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}
```

并把请求改为：

```js
    const response = await fetch(`/api/fetch-metadata?url=${encodeURIComponent(url)}`, {
      signal: controller.signal,
      headers: getAuthHeaders()
    })
```

在 fetch 之后增加 401 分支（只把会话类错误映射为登录提示，目标页登录墙的 401 透传后端文案）：

```js
    if (response.status === 401) {
      const data = await response.json().catch(() => null)
      const message = data?.error
      const sessionErrors = new Set(['Unauthorized', 'Token expired', 'Invalid token', 'Invalid token format'])
      if (!message || sessionErrors.has(message)) {
        return { success: false, error: '登录已过期，请先登录' }
      }
      return { success: false, error: message }
    }
```

配套测试（追加到 `tests/page-metadata.test.js`）：有 token 时断言请求头为 `Bearer <token>`；无 token 时断言不携带 `Authorization` 且 401 返回登录提示。

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/page-metadata.test.js`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add functions/_middleware.js src/utils/pageMetadata.js tests/page-metadata.test.js
git commit -m "hardening(5/9): 网页元数据抓取要求登录"
```

---

### Task 6: 图标代理收口

**Files:**
- Modify: `functions/api/icon-proxy.js`
- Test: `tests/icon-proxy-guard.test.js`

**Interfaces:**
- Produces:
  - `isBlockedHostname(hostname: string): boolean`
  - `isAllowedPort(url: URL): boolean`
- 内部新增：`getAllowedHosts(env)`（Cache API 10 分钟）、`readCappedBody(response, maxBytes)`

- [ ] **Step 1: 写失败测试**

创建 `tests/icon-proxy-guard.test.js`：

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { isBlockedHostname, isAllowedPort } from '../functions/api/icon-proxy.js'

test('拦截 IPv4 私网与回环', () => {
  for (const host of ['10.0.0.1', '172.16.0.1', '172.31.255.255', '192.168.1.1', '127.0.0.1', '169.254.1.1', '0.0.0.0']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('拦截 localhost 与内网后缀', () => {
  for (const host of ['localhost', 'printer.local', 'db.internal']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('拦截 IPv6 回环与本地地址', () => {
  for (const host of ['[::1]', '::1', 'fe80::1', 'fd00::1', 'fc00::1']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('放行公网域名', () => {
  for (const host of ['example.com', 'www.baidu.com', '8.8.8.8']) {
    assert.equal(isBlockedHostname(host), false, host)
  }
})

test('只允许 80/443 端口', () => {
  assert.equal(isAllowedPort(new URL('https://example.com/')), true)
  assert.equal(isAllowedPort(new URL('http://example.com:80/')), true)
  assert.equal(isAllowedPort(new URL('https://example.com:8443/')), false)
  assert.equal(isAllowedPort(new URL('http://example.com:8080/')), false)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/icon-proxy-guard.test.js`
Expected: FAIL，导出不存在

- [ ] **Step 3: 实现守卫与白名单**

在 `functions/api/icon-proxy.js` 顶部增加：

```js
import { loadHiddenCategoryIds } from './_visibility.js'

const BLOCKED_SUFFIXES = ['.local', '.internal']
const HOSTS_CACHE_URL = 'https://nav.internal/icon-proxy-allowed-hosts'
const MAX_ICON_BYTES = 512 * 1024

function isBlockedIpv4(host) {
  const parts = host.split('.').map(Number)
  if (parts.some((n) => Number.isNaN(n) || n > 255)) return true
  const [a, b] = parts
  return a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
}

function isBlockedIpv6(host) {
  return host === '::' || host === '::1' ||
    host.startsWith('fc') || host.startsWith('fd') ||
    /^fe[89ab]/.test(host)
}

export function isBlockedHostname(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (host === 'localhost' || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true
  if (host.includes(':')) return isBlockedIpv6(host)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return isBlockedIpv4(host)
  return false
}

export function isAllowedPort(url) {
  if (!url.port) return true
  return url.port === '80' || url.port === '443'
}

async function getAllowedHosts(env) {
  const cache = typeof caches !== 'undefined' ? caches.default : null
  const cacheKey = new Request(HOSTS_CACHE_URL)
  if (cache) {
    const hit = await cache.match(cacheKey)
    if (hit) return new Set(await hit.json())
  }

  const { results } = await env.DB.prepare(
    'SELECT url, category_id FROM bookmarks WHERE is_private = 0'
  ).all()
  const hiddenIds = await loadHiddenCategoryIds(env.DB)
  const hosts = new Set()
  for (const row of results || []) {
    if (hiddenIds.has(row.category_id)) continue
    try {
      hosts.add(new URL(row.url).hostname.toLowerCase())
    } catch {
      // 无效 URL 跳过
    }
  }

  if (cache) {
    await cache.put(cacheKey, new Response(JSON.stringify([...hosts]), {
      headers: { 'Cache-Control': 'max-age=600' }
    }))
  }
  return hosts
}

async function readCappedBody(response, maxBytes) {
  const declared = Number(response.headers.get('content-length') || 0)
  if (declared > maxBytes) return null

  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      try { await reader.cancel() } catch {}
      return null
    }
    chunks.push(value)
  }
  return new Blob(chunks, { type: response.headers.get('content-type') || 'image/x-icon' })
}
```

在 `onRequestGet` 中，scheme 校验之后、缓存读取之前增加：

```js
  if (isBlockedHostname(parsed.hostname) || !isAllowedPort(parsed)) {
    return new Response('Not found', { status: 404 })
  }

  const allowedHosts = await getAllowedHosts(context.env)
  if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
    return new Response('Not found', { status: 404 })
  }
```

把 `const iconResponse = await fetchFavicon(targetUrl)` 之后替换为：

```js
  const iconResponse = await fetchFavicon(targetUrl)
  if (!iconResponse) {
    return new Response('Icon not found', { status: 404 })
  }

  const body = await readCappedBody(iconResponse, MAX_ICON_BYTES)
  if (!body) {
    return new Response('Icon not found', { status: 404 })
  }

  const response = new Response(body, {
    headers: {
      'Content-Type': body.type || 'image/x-icon',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/icon-proxy-guard.test.js`
Expected: PASS，5 个用例

- [ ] **Step 5: 提交**

```bash
git add functions/api/icon-proxy.js tests/icon-proxy-guard.test.js
git commit -m "hardening(6/9): 图标代理限制书签域名、私网地址与响应大小"
```

---

### Task 7: publicMode 缺省私有

**Files:**
- Modify: `functions/api/bookmarks/index.js:46`
- Modify: `functions/api/categories/index.js:14`
- Modify: `functions/api/bootstrap.js:23`
- Modify: `src/composables/useSettings.js:11`
- Modify: `docs/superpowers/specs/2026-12-08-api-exposure-hardening-design.md`（补充 search.js 按登录态过滤的说明）

**Interfaces:**
- 无新增接口；仅把缺省判定从 `!== 'false'` 改为 `=== 'true'`

- [ ] **Step 1: 后端三处判定**

三处均把：

```js
const publicMode = publicModeSetting?.value !== 'false';
```

改为：

```js
const publicMode = publicModeSetting?.value === 'true';
```

涉及：`functions/api/bookmarks/index.js`、`functions/api/categories/index.js`、`functions/api/bootstrap.js`。

`functions/api/bookmarks/search.js` **同步修改**：删除 `publicMode` 读取，改为只按 `!isAuthenticated` 过滤。该接口本身要求登录，若沿用缺省私有判定，会让登录用户在缺省配置下搜不到私密书签。

- [ ] **Step 2: 前端缺省**

`src/composables/useSettings.js` 第 11 行改为：

```js
const publicMode = ref(localStorage.getItem('publicMode') === 'true')
```

- [ ] **Step 3: 修正 spec**

在 spec 的 5.7 节「涉及」列表后补一行：

```md
注：`bookmarks/search.js` 只按登录态过滤（`!isAuthenticated`），不再读取 `publicMode`。该接口本身要求登录；若沿用缺省私有判定，会让登录用户在缺省配置下搜索不到自己的私密书签。
```

- [ ] **Step 4: 构建**

Run: `npm run build`
Expected: 成功

Run: `node --test tests/visibility.test.js tests/settings-public.test.js tests/ai-status.test.js tests/icon-proxy-guard.test.js tests/page-metadata.test.js`
Expected: 全部 PASS

- [ ] **Step 5: 提交**

```bash
git add functions/api/bookmarks/index.js functions/api/categories/index.js functions/api/bootstrap.js src/composables/useSettings.js docs/superpowers/specs/2026-12-08-api-exposure-hardening-design.md
git commit -m "hardening(7/9): publicMode 缺省改为私有（fail-closed）"
```

---

### Task 8: 新建默认继承私密

**Files:**
- Modify: `src/components/BookmarkDialog.vue:363-377`
- Modify: `src/components/NavBookmarkEditModal.vue:473-483`
- Modify: `src/components/CategoryCreateDialog.vue:73-83`
- Modify: `src/views/NavItemView.vue`（`handleConfirmCreateCategory`）
- Modify: `src/components/settings/MenuSettings.vue`（`handleConfirmCreate`）

- [ ] **Step 1: 默认模式书签弹窗**

`src/components/BookmarkDialog.vue` 的新建分支改为：

```js
    const presetCategoryId = options.categoryId ?? categories.value[0]?.id ?? ''
    const presetCategory = categories.value.find((cat) => cat.id === presetCategoryId)
    form.value = {
      name: '',
      url: '',
      description: '',
      icon: '',
      category_id: presetCategoryId,
      is_private: !!presetCategory?.is_private,
      tags: '',
      notes: ''
    }
```

- [ ] **Step 2: nav 书签弹窗**

`src/components/NavBookmarkEditModal.vue` 的新建分支改为：

```js
    form.category_id = options.categoryId ?? ''
    form.is_private = !!props.categoryOptions.find((cat) => cat.id === form.category_id)?.is_private
```

（放在 `form.category_id` 赋值之后，替换原来的 `form.is_private = false`。）

- [ ] **Step 3: 新建分类弹窗继承父级**

`src/components/CategoryCreateDialog.vue` 增加：

```js
const selectedParent = computed(() =>
  props.categories.find((cat) => cat.id === parentId.value) || null
)
```

`handleConfirm` 的 emit 改为：

```js
  emit('confirm', {
    name: trimmedName,
    parentId: parentId.value,
    isPrivate: !!selectedParent.value?.is_private
  })
```

- [ ] **Step 4: 两个调用方透传**

`src/views/NavItemView.vue` 的 `handleConfirmCreateCategory` 完整替换为：

```js
const handleConfirmCreateCategory = async ({ name, parentId, isPrivate }) => {
  categorySaving.value = true
  try {
    const result = await addCategory(name, parentId, isPrivate)
    if (result.success) {
      showCreateCategory.value = false
      toastSuccess('分类已创建')
    } else {
      errorToast(result.error || '创建失败')
    }
  } finally {
    categorySaving.value = false
  }
}
```

`src/components/settings/MenuSettings.vue` 的 `handleConfirmCreate` 完整替换为：

```js
const handleConfirmCreate = async ({ name, parentId, isPrivate }) => {
  if (createSaving.value) return
  if (!requireAuth()) return
  createSaving.value = true
  try {
    const result = await addCategory(name, parentId, isPrivate)
    if (result.success) {
      showCreateDialog.value = false
      toastSuccess('已创建分类')
    } else {
      toastError(result.error || '创建失败')
    }
  } finally {
    createSaving.value = false
  }
}
```

- [ ] **Step 5: 构建并手动验证**

Run: `npm run build`
Expected: 成功

Run: `npm run dev`，在浏览器验证：

1. 私密分类下新增书签 → 「私密」默认勾选；
2. 公开分类下新增书签 → 默认不勾；
3. 私密分类下新建子分类 → 数据库 `is_private = 1`；
4. 公开分类下新建子分类 → `is_private = 0`。

- [ ] **Step 6: 提交**

```bash
git add src/components/BookmarkDialog.vue src/components/NavBookmarkEditModal.vue src/components/CategoryCreateDialog.vue src/views/NavItemView.vue src/components/settings/MenuSettings.vue
git commit -m "hardening(8/9): 私密分类下新建书签/子分类默认私密"
```

---

### Task 9: 文档与测试脚本

**Files:**
- Modify: `package.json`
- Modify: `AGENTS.md`

- [ ] **Step 1: 汇总测试脚本**

`package.json` 的 `scripts` 增加：

```json
    "test:api": "node --test tests/visibility.test.js tests/settings-public.test.js tests/ai-status.test.js tests/icon-proxy-guard.test.js tests/page-metadata.test.js tests/fetch-metadata.test.js",
```

Run: `npm run test:api`
Expected: 全部 PASS

- [ ] **Step 2: 记录公开面约定**

在 `AGENTS.md` 的「API 模式」小节后追加：

```md
### 公开 API 暴露面约定（2026-12）

匿名可读（`functions/_middleware.js` 的 `PUBLIC_READ_PATHS`）：`/api/bookmarks`、`/api/categories`、`/api/bootstrap`、`/api/settings`、`/api/ai/status`、`/api/icon-proxy`、`/api/ping`。

- `/api/settings` 匿名只返回外观白名单（`PUBLIC_SETTINGS_KEYS`），AI 配置与偏好仅登录可见；
- `/api/ai/status` 匿名只返回 `{ success, enabled }`；
- `/api/fetch-metadata` 要求登录；
- `/api/icon-proxy` 只允许公开书签中出现过的域名，拒绝字面私网地址与非 80/443 端口，响应上限 512KB；
- 分类可见性：书签可见 = 自身非私密且所有祖先分类非私密（`functions/api/_visibility.js`）；
- `publicMode` 缺省为私有：数据库无该配置行时不公开。上线新环境前必须先写入 `publicMode='true'` 才允许公开浏览。
```

- [ ] **Step 3: 提交**

```bash
git add package.json AGENTS.md
git commit -m "hardening(9/9): 补充 API 公开面文档与 test:api 脚本"
```

---

## 部署前置检查（代码提交后、发布前）

- [ ] 1. 确认 KV：Cloudflare Dashboard → Pages 项目 → Settings → Bindings，确认 `RATE_LIMIT_STORAGE` 存在。
  - 已绑定：用错误密码连续登录 6 次，第 6 次应返回 429；
  - 未绑定：绑定 KV，或添加 Cloudflare 速率限制规则（`/api/login`，10 次/分/IP）。
- [ ] 2. 写入公开模式（在部署 Task 7 之前）：

新环境也可直接运行幂等 seed（不覆盖已有 `false`）：

```bash
npm run db:seed:public:remote
```

或在已登录页面调用一次 POST：

```bash
curl -s -X POST https://nav.bookmark.de5.net/api/settings \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"settings":{"publicMode":"true"}}'
```

- [ ] 3. 验证写入：

```bash
curl -s https://nav.bookmark.de5.net/api/settings | grep -o '"publicMode":"true"'
```

Expected: 输出 `"publicMode":"true"`

- [ ] 4. 可选打标签，便于回溯：

```bash
git tag -a api-hardening-2026-12-08 -m "API 暴露面收敛"
```

## 发布后验证矩阵

```bash
BASE=https://nav.bookmark.de5.net

# 1. 匿名 settings 不含 ai_
curl -s $BASE/api/settings | grep -c '"ai_'          # 期望 0

# 2. 匿名 ai/status 不含 baseUrl/model
curl -s $BASE/api/ai/status | grep -Ec 'baseUrl|model'  # 期望 0

# 3. 匿名 fetch-metadata 401
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/api/fetch-metadata?url=https://example.com"  # 期望 401

# 4. icon-proxy 白名单外域名 404
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/api/icon-proxy?url=https://example.org/"     # 期望 404

# 5. icon-proxy 私网地址 404
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/api/icon-proxy?url=http://127.0.0.1/"        # 期望 404

# 6. 匿名书签仍可读
curl -s $BASE/api/bookmarks | head -c 120
```

浏览器无痕窗口（匿名）：

- 主题、壁纸、标题、页脚、头像、搜索引擎列表与改动前一致；
- 卡片图标正常（自建代理源若启用，公开书签图标正常；私密书签回退其它源）；
- 点击标签、站内搜索正常。

登录后：

- 编辑书签 →「获取」标题/描述正常；
- 私密分类及书签可见；
- 私密分类下新建书签默认勾选「私密」。

## 回滚说明

- 任何一项出问题，`git revert <commit>` 对应任务即可；任务之间无数据迁移依赖。
- 唯一有顺序要求的是 Task 7（publicMode）：回滚后端判定前无需删配置行；若希望回到「缺省公开」，revert 该 commit 即可。
- 已写入的 `publicMode='true'` 配置行保留无害。

## Self-Review

- Spec 覆盖：5.1→Task 4；5.2→Task 3；5.3→Task 5；5.4→Task 6；5.5→Task 2；5.6→Task 8；5.7→Task 7；运维前置→部署检查；验收标准→发布后验证矩阵。
- 类型一致性：`buildHiddenCategoryIds` / `loadHiddenCategoryIds` / `filterVisibleRows` 在 Task 1 定义，Task 2 与 Task 6 按同名同参调用。
- 已知偏差：spec 5.7 原列出 `bookmarks/search.js` 需要改缺省；复核发现该接口必须登录，改缺省会让登录用户在缺省配置下搜不到私密书签，因此最终改为**删除 publicMode 读取、只按登录态过滤**（commit 39cc195），并在 spec 补注。
