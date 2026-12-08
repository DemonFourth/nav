// GET /api/icon-proxy?url=<目标网站完整URL>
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
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!host) return true
  if (host === 'localhost' || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true
  if (host.startsWith('::ffff:')) return true
  if (host.includes(':')) return isBlockedIpv6(host)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return isBlockedIpv4(host)
  return false
}

export function isAllowedPort(url) {
  if (!url.port) return true
  return url.port === '80' || url.port === '443'
}

// 出站目标统一校验：http/https + 非字面私网 + 仅 80/443
export function isSafeTargetUrl(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  if (isBlockedHostname(url.hostname)) return false
  if (!isAllowedPort(url)) return false
  return true
}

// 从书签行聚合允许的域名（去掉隐藏分类、归一化尾点、丢弃无效 URL）
export function buildAllowedHosts(rows, hiddenIds) {
  const hosts = new Set()
  for (const row of rows || []) {
    if (hiddenIds && hiddenIds.has(row.category_id)) continue
    try {
      hosts.add(new URL(row.url).hostname.toLowerCase().replace(/\.$/, ''))
    } catch {
      // 无效 URL 跳过
    }
  }
  return hosts
}

// 仅允许公开可见书签里出现过的域名（含私密分类后代过滤），结果缓存 10 分钟
async function getAllowedHosts(env) {
  // 私密模式下匿名不该拿到任何域名集合，否则白名单本身就是书签存在性的侧信道。
  // 放在缓存之前：缓存 10 分钟内切换模式也要立刻关闭。
  const modeSetting = await env.DB.prepare(
    'SELECT value FROM settings WHERE key = ?'
  ).bind('publicMode').first()
  if (modeSetting?.value !== 'true') return new Set()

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
  const hosts = buildAllowedHosts(results, hiddenIds)

  // 空集合不缓存：DB 一时为空/查询异常恢复后，不该让所有图标在 10 分钟内持续 404
  if (cache && hosts.size > 0) {
    await cache.put(cacheKey, new Response(JSON.stringify([...hosts]), {
      headers: { 'Cache-Control': 'max-age=600' }
    }))
  }
  return hosts
}

// 读取上限内的响应体；超限返回 null，由调用方按「取不到图标」处理
export async function readCappedBody(response, maxBytes) {
  const declared = Number(response.headers.get('content-length') || 0)
  if (declared > maxBytes) return null
  if (!response.body) return null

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

const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
}

// 手动跟随重定向：每一跳都要过 isSafeTargetUrl，避免被 302 带去内网
async function fetchFollowingSafeRedirects(inputUrl, headers, maxRedirects = 3, signal) {
  let current = inputUrl
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetch(current, { headers, redirect: 'manual', signal })
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('Location')
      if (!location) return null
      let next
      try {
        next = new URL(location, current)
      } catch {
        return null
      }
      if (!isSafeTargetUrl(next)) return null
      current = next.toString()
      continue
    }
    return response
  }
  return null
}

async function fetchFavicon(targetUrl) {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    let response
    try {
      response = await fetchFollowingSafeRedirects(targetUrl, REQUEST_HEADERS, 3, controller.signal)
    } finally {
      clearTimeout(timeoutId)
    }

    if (!response?.ok) throw new Error('Site unreachable')

    let iconUrl = null

    const rewriter = new HTMLRewriter()
      .on('link[rel="apple-touch-icon"]', {
        element(e) {
          if (!iconUrl) {
            const href = e.getAttribute('href')
            if (href) iconUrl = href
          }
        },
      })
      .on('link[rel~="icon"]', {
        element(e) {
          if (!iconUrl) {
            const href = e.getAttribute('href')
            if (href) iconUrl = href
          }
        },
      })

    const transformed = rewriter.transform(response)
    const reader = transformed.body.getReader()
    // 流式读取并提前终止：找到 icon 链接后不再下载剩余 HTML
    const MAX_HTML_BYTES = 64 * 1024
    let consumed = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) consumed += value.byteLength
        if (iconUrl || consumed >= MAX_HTML_BYTES) {
          await reader.cancel()
          break
        }
      }
    } catch (e) {
      // 提前取消读取可能抛错，忽略
    }

    let finalUrl
    if (iconUrl) {
      // 站点可以把 <link rel=icon href> 指向任意地址，必须再校验一次
      try {
        finalUrl = new URL(iconUrl, targetUrl).toString()
      } catch {
        return null
      }
    } else {
      finalUrl = new URL('/favicon.ico', targetUrl).toString()
    }

    let finalParsed
    try {
      finalParsed = new URL(finalUrl)
    } catch {
      return null
    }
    if (!isSafeTargetUrl(finalParsed)) return null

    const iconResponse = await fetchFollowingSafeRedirects(finalUrl, REQUEST_HEADERS)

    if (iconResponse?.ok && iconResponse.headers.get('content-type')?.includes('image')) {
      return iconResponse
    }
  } catch (e) {
    // 任何错误返回 null，前端会回退到其他图标源
  }
  return null
}

export async function onRequestGet(context) {
  const { request, waitUntil } = context
  const url = new URL(request.url)
  const targetUrl = url.searchParams.get('url')

  if (!targetUrl) {
    return new Response('Missing URL', { status: 400 })
  }

  // 仅允许 http/https，防止 SSRF
  let parsed
  try {
    parsed = new URL(targetUrl)
  } catch {
    return new Response('Invalid URL', { status: 400 })
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return new Response('Invalid scheme', { status: 400 })
  }

  if (isBlockedHostname(parsed.hostname) || !isAllowedPort(parsed)) {
    return new Response('Not found', { status: 404 })
  }

  // 白名单取不到（D1 异常 / 缺 env.DB）按「未命中」失败关闭，不冒泡成 500
  let allowedHosts
  try {
    allowedHosts = await getAllowedHosts(context.env)
  } catch {
    return new Response('Not found', { status: 404 })
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '')
  if (!allowedHosts.has(host)) {
    return new Response('Not found', { status: 404 })
  }

  // 尝试读缓存
  const cache = caches.default
  const cacheKey = new Request(url.toString(), request)
  const cached = await cache.match(cacheKey)
  if (cached) return cached

  const iconResponse = await fetchFavicon(targetUrl)
  if (!iconResponse) {
    return new Response('Icon not found', { status: 404 })
  }

  // 读取中途断流（reset）同样按「取不到图标」处理
  let body
  try {
    body = await readCappedBody(iconResponse, MAX_ICON_BYTES)
  } catch {
    body = null
  }
  if (!body) {
    return new Response('Icon not found', { status: 404 })
  }

  const response = new Response(body, {
    headers: {
      'Content-Type': body.type || 'image/x-icon',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })

  waitUntil(cache.put(cacheKey, response.clone()))
  return response
}
