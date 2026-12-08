const DEFAULT_TIMEOUT_MS = 15000

// 直接读 localStorage 取 token：不 import useAuth（其模块顶层访问 localStorage，会破坏 Node 单测）
function getAuthHeaders() {
  try {
    if (typeof localStorage === 'undefined') return {}
    const token = localStorage.getItem('authToken')
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

/**
 * 抓取网页标题/描述。超时、网络错误、后端失败都返回 { success: false, error }，不抛异常。
 */
export async function fetchPageMetadata(url, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`/api/fetch-metadata?url=${encodeURIComponent(url)}`, {
      signal: controller.signal,
      headers: getAuthHeaders()
    })
    if (response.status === 401) {
      const data = await response.json().catch(() => null)
      const message = data?.error
      const sessionErrors = new Set(['Unauthorized', 'Token expired', 'Invalid token', 'Invalid token format'])
      if (!message || sessionErrors.has(message)) {
        return { success: false, error: '登录已过期，请先登录' }
      }
      return { success: false, error: message }
    }
    const data = await response.json().catch(() => null)
    if (data?.success) {
      return { success: true, title: data.title || '', description: data.description || '' }
    }
    return { success: false, error: data?.error || '获取失败，请手动输入' }
  } catch (error) {
    if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
      return { success: false, error: `获取超时（${Math.ceil(timeoutMs / 1000)} 秒），请手动输入` }
    }
    return { success: false, error: '网络错误，请手动输入' }
  } finally {
    clearTimeout(timer)
  }
}
