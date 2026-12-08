import { ref, computed } from 'vue'
import { useAuth } from './useAuth'
import { useToast } from './useToast'
import {
  CACHE_KEY_PREFIX,
  LEGACY_CACHE_KEYS,
  isCacheExpired,
  isCacheFresh,
  parseCacheEntry,
  resolveCacheKey,
  shouldApplyExternalCache
} from '@/utils/cacheMeta'

const RETRY_ATTEMPTS = 3
const RETRY_DELAY_MS = 500

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

async function fetchWithRetry(url, options) {
  let lastError = null
  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, options)
      if (response.status >= 500) {
        lastError = new Error(`Server error ${response.status}`)
        if (attempt < RETRY_ATTEMPTS - 1) {
          const delay = RETRY_DELAY_MS * (attempt + 1)
          await sleep(delay)
          continue
        }
        break
      }
      return response
    } catch (error) {
      lastError = error
      if (attempt < RETRY_ATTEMPTS - 1) {
        const delay = RETRY_DELAY_MS * (attempt + 1)
        await sleep(delay)
        continue
      }
    }
  }
  throw lastError
}

const categories = ref([])
const bookmarks = ref([])
const searchQuery = ref('')
const searchCategoryId = ref(null)
const searchTags = ref([])

// 数据来源与刷新状态：empty | cache | network；idle | refreshing | failed
const dataSource = ref('empty')
const cacheUpdatedAt = ref(0)
const refreshState = ref('idle')
const cacheWriteFailed = ref(false)

// 当前内存数据属于哪个缓存作用域；登录/登出后必须切换，避免残留上一个账号的数据
let loadedScopeKey = null

// 本地写版本号：写成功后递增，用来丢弃「写之前发出、写之后返回」的旧响应
let dataVersion = 0
// 每轮网络刷新递增，只有最新一轮允许落地
let refreshSeq = 0
// 同一账号桶的在途刷新，避免打开设置 + 切回页签时重复请求
let inflightRefresh = null

// 本地数据被写入后，之前发出的刷新已经过期：递增版本并让后续刷新重新发起
function bumpDataVersion() {
  dataVersion++
  inflightRefresh = null
}

// 旧版 5 分钟缓存留着只会占空间，模块加载时清掉
try {
  LEGACY_CACHE_KEYS.forEach(key => localStorage.removeItem(key))
} catch {
  // localStorage 不可用时忽略
}

function loadFromCache(cacheKey) {
  try {
    const entry = parseCacheEntry(localStorage.getItem(cacheKey))
    if (!entry) {
      localStorage.removeItem(cacheKey)
      return null
    }
    if (isCacheExpired(entry.age)) {
      localStorage.removeItem(cacheKey)
      return null
    }
    return entry
  } catch {
    return null
  }
}

function saveToCache(cacheKey, data) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify({
      data,
      timestamp: Date.now()
    }))
    cacheWriteFailed.value = false
    return true
  } catch (e) {
    cacheWriteFailed.value = true
    console.warn('Failed to save cache:', e)
    return false
  }
}

function clearCache() {
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(CACHE_KEY_PREFIX) || LEGACY_CACHE_KEYS.includes(key))
      .forEach(key => localStorage.removeItem(key))
  } catch {
    // localStorage 不可用时忽略
  }
}

// 另一个标签页写入了缓存：时间戳比当前新、且本页没有在途刷新时才采用。
// 采用后递增 dataVersion，让本页在途的旧刷新即使后到也会被丢弃。
function applyExternalCache(raw) {
  const entry = parseCacheEntry(raw)
  const accepted = shouldApplyExternalCache(entry, {
    updatedAt: cacheUpdatedAt.value,
    refreshing: refreshState.value === 'refreshing'
  })
  if (!accepted) return false

  categories.value = entry.data.categories || []
  bookmarks.value = entry.data.bookmarks || []
  dataSource.value = 'cache'
  cacheUpdatedAt.value = entry.savedAt
  bumpDataVersion()
  return true
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (!event.key || !event.key.startsWith(`${CACHE_KEY_PREFIX}_`)) return
    // 只处理当前作用域（当前账号桶），别的账号桶不碰
    if (!loadedScopeKey || event.key !== loadedScopeKey) return
    applyExternalCache(event.newValue)
  })
}

export function useBookmarks() {
  const { getAuthHeaders, logout, apiRequest, isAuthenticated, username } = useAuth()
  const { error: toastError } = useToast()

  const currentCacheKey = () => resolveCacheKey({
    isAuth: isAuthenticated.value,
    username: username.value
  })

  // 写成功后先把内存结果落到缓存，避免随后 GET 失败导致下次打开看到旧数据
  const persistCache = () => {
    const saved = saveToCache(currentCacheKey(), {
      categories: categories.value,
      bookmarks: bookmarks.value
    })
    // 本地数据已和服务端一致：让「写之前发出」的在途刷新作废
    bumpDataVersion()
    if (saved) {
      cacheUpdatedAt.value = Date.now()
    }
    return saved
  }


  const filteredBookmarks = computed(() => {
    let result = bookmarks.value

    if (searchCategoryId.value) {
      // 收集选中分类及其所有后代分类的 ID
      const ids = new Set()
      const visit = (id) => {
        if (ids.has(id)) return
        ids.add(id)
        categories.value
          .filter(c => c.parent_id === id)
          .forEach(child => visit(child.id))
      }
      visit(Number(searchCategoryId.value))
      result = result.filter(bookmark => ids.has(Number(bookmark.category_id)))
    }

    if (searchTags.value && searchTags.value.length > 0) {
      result = result.filter(bookmark => {
        if (!bookmark.tags) return false
        const bookmarkTags = bookmark.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
        return searchTags.value.some(searchTag =>
          bookmarkTags.includes(searchTag.toLowerCase())
        )
      })
    }

    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      result = result.filter(bookmark =>
        bookmark.name.toLowerCase().includes(query) ||
        bookmark.url.toLowerCase().includes(query) ||
        (bookmark.description && bookmark.description.toLowerCase().includes(query)) ||
        (bookmark.tags && bookmark.tags.toLowerCase().includes(query)) ||
        (bookmark.notes && bookmark.notes.toLowerCase().includes(query))
      )
    }

    return result
  })

  const bookmarksByCategory = computed(() => {
    const result = {}
    categories.value.forEach(category => {
      result[category.id] = filteredBookmarks.value
        .filter(b => b.category_id === category.id)
        .sort((a, b) => a.position - b.position)
    })
    return result
  })

  const allTags = computed(() => {
    const tagsSet = new Set()
    bookmarks.value.forEach(bookmark => {
      if (bookmark.tags) {
        const tags = bookmark.tags.split(',').map(t => t.trim()).filter(Boolean)
        tags.forEach(tag => tagsSet.add(tag))
      }
    })
    return Array.from(tagsSet).sort()
  })

  // 网络刷新：同一账号桶的在途刷新复用同一个 promise，避免并发重复请求
  const refreshFromNetwork = (cacheKey, { silent = false } = {}) => {
    if (inflightRefresh && inflightRefresh.key === cacheKey) {
      return inflightRefresh.promise
    }

    const clearInflight = (promise) => {
      if (inflightRefresh && inflightRefresh.promise === promise) {
        inflightRefresh = null
      }
    }

    const promise = (async () => {
      // 本轮刷新唯一标识 + 开始时看到的本地写版本
      const seq = ++refreshSeq
      const version = dataVersion
      refreshState.value = 'refreshing'

      try {
        const authHeaders = getAuthHeaders()

        const categoriesRes = await fetchWithRetry('/api/categories', {
          headers: authHeaders
        })

        if (categoriesRes.status === 401) {
          if (seq === refreshSeq) {
            if (authHeaders.Authorization) {
              logout()
            }
            categories.value = []
            bookmarks.value = []
            dataSource.value = 'empty'
            cacheUpdatedAt.value = 0
            refreshState.value = 'idle'
          }
          return false
        }

        const categoriesData = await categoriesRes.json()

        const bookmarksRes = await fetchWithRetry('/api/bookmarks', {
          headers: authHeaders
        })

        if (bookmarksRes.status === 401) {
          if (seq === refreshSeq) {
            if (authHeaders.Authorization) {
              logout()
            }
            categories.value = []
            bookmarks.value = []
            dataSource.value = 'empty'
            cacheUpdatedAt.value = 0
            refreshState.value = 'idle'
          }
          return false
        }

        const bookmarksData = await bookmarksRes.json()

        // 请求期间登录状态变了：丢弃这批数据，避免把上一个账号的数据写进当前缓存
        if (currentCacheKey() !== cacheKey) {
          return false
        }

        // 已有更新的一轮刷新：交给它落地，本轮不碰状态
        if (seq !== refreshSeq) {
          return false
        }

        // 请求期间发生过本地写：这份快照比本地数据旧，丢弃
        if (version !== dataVersion) {
          refreshState.value = 'idle'
          return false
        }

        categories.value = categoriesData.data || []
        bookmarks.value = bookmarksData.data || []
        dataSource.value = 'network'
        cacheUpdatedAt.value = Date.now()
        loadedScopeKey = cacheKey
        refreshState.value = 'idle'
        saveToCache(cacheKey, {
          categories: categories.value,
          bookmarks: bookmarks.value
        })
        return true
      } catch (error) {
        if (seq === refreshSeq) {
          console.error('Failed to fetch data (after retries):', error)
          refreshState.value = 'failed'
          // 有缓存/已有数据时不再弹 toast，由连接面板体现；完全没数据才提示
          if (!silent && dataSource.value === 'empty') {
            toastError('数据加载失败，请刷新页面重试')
          }
        }
        return false
      }
    })()

    inflightRefresh = { key: cacheKey, promise }
    promise.then(() => clearInflight(promise), () => clearInflight(promise))
    return promise
  }

  const fetchData = async (options = {}) => {
    const { forceRefresh = false, silent = false, background = false } = options
    const cacheKey = currentCacheKey()
    const scopeChanged = loadedScopeKey !== null && loadedScopeKey !== cacheKey

    // 作用域变化（登录/登出）时必须先换到新作用域的缓存，即使调用方要求强制刷新
    if (!forceRefresh || scopeChanged) {
      const cached = loadFromCache(cacheKey)
      if (cached) {
        categories.value = cached.data.categories || []
        bookmarks.value = cached.data.bookmarks || []
        dataSource.value = 'cache'
        cacheUpdatedAt.value = cached.savedAt
        loadedScopeKey = cacheKey
        // 新鲜窗口内直接沿用缓存，不发请求；超过窗口才后台拉新
        if (!forceRefresh && isCacheFresh(cached.age)) {
          refreshState.value = 'idle'
          return true
        }
      } else if (scopeChanged) {
        // 新作用域没有缓存：立刻清掉旧账号数据，宁可空态也不串号
        categories.value = []
        bookmarks.value = []
        dataSource.value = 'empty'
        cacheUpdatedAt.value = 0
        loadedScopeKey = cacheKey
      }
    }

    const refresh = refreshFromNetwork(cacheKey, { silent })
    if (background) {
      // 后台刷新：不阻塞调用方；错误已在 refreshFromNetwork 内部处理
      refresh.then(() => {}, () => {})
      return true
    }
    return refresh
  }

  const addBookmark = async (data, options = {}) => {
    const { onPhase } = options
    onPhase?.('saving')
    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(data)
      })

      if (response.status === 401) {
        logout()
        return { success: false, error: '未授权' }
      }

      const result = await response.json()

      if (response.status === 409 && result.duplicate) {
        return {
          success: false,
          duplicate: true,
          error: `该 URL 已存在于"${result.existingBookmark.category_name}"分类中`,
          existingBookmark: result.existingBookmark
        }
      }

      if (result.success) {
        const categoryId = data.category_id == null ? null : Number(data.category_id)
        const nextPosition = bookmarks.value
          .filter(b => (b.category_id ?? null) === categoryId)
          .reduce((max, b) => Math.max(max, Number(b.position) || 0), -1) + 1
        bookmarks.value = [
          ...bookmarks.value,
          {
            ...data,
            id: result.id,
            category_id: categoryId,
            position: nextPosition,
            category_name: categories.value.find(c => c.id === categoryId)?.name || ''
          }
        ]
        persistCache()

        onPhase?.('syncing')
        const synced = await fetchData({ forceRefresh: true, silent: !!onPhase })
        onPhase?.(synced ? 'done' : 'sync-failed')
        return { success: true, syncFailed: !synced }
      }
      return { success: false, error: result.error || '添加失败' }
    } catch (error) {
      return { success: false, error: '网络错误' }
    }
  }

  const updateBookmark = async (id, data, options = {}) => {
    const { onPhase } = options
    onPhase?.('saving')
    try {
      const response = await apiRequest(`/api/bookmarks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (response.status === 409 && result.duplicate) {
        return {
          success: false,
          duplicate: true,
          error: `该 URL 已被其他书签使用（位于"${result.existingBookmark.category_name}"分类）`,
          existingBookmark: result.existingBookmark
        }
      }

      if (result.success) {
        bookmarks.value = bookmarks.value.map(b =>
          b.id === id ? { ...b, ...data } : b
        )
        persistCache()

        onPhase?.('syncing')
        fetchData({ forceRefresh: true, silent: !!onPhase }).then(synced => {
          onPhase?.(synced ? 'done' : 'sync-failed')
        })
        return { success: true }
      }
      return { success: false, error: result.error || '更新失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const deleteBookmark = async (id, options = {}) => {
    const { onPhase } = options
    onPhase?.('saving')
    try {
      const response = await apiRequest(`/api/bookmarks/${id}`, {
        method: 'DELETE'
      })

      const result = await response.json()
      if (result.success) {
        bookmarks.value = bookmarks.value.filter(b => b.id !== id)
        persistCache()

        onPhase?.('syncing')
        const synced = await fetchData({ forceRefresh: true, silent: !!onPhase })
        onPhase?.(synced ? 'done' : 'sync-failed')
        return { success: true, id: result.id, syncFailed: !synced }
      }
      return { success: false, error: '删除失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const addCategory = async (name, parentId = null, isPrivate = false, description = '') => {
    try {
      const body = { name, is_private: isPrivate, description }
      if (parentId !== null) {
        body.parent_id = parentId
      }

      const response = await apiRequest('/api/categories', {
        method: 'POST',
        body: JSON.stringify(body)
      })

      const result = await response.json()
      if (result.success) {
        // 服务端已变更：作废写之前发出的在途刷新
        bumpDataVersion()
        await fetchData({ forceRefresh: true })
        return { success: true }
      }
      return { success: false, error: result.error || '添加失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const updateCategory = async (id, name, parentId = undefined, isPrivate = undefined, description = undefined) => {
    try {
      const body = { name }
      if (parentId !== undefined) {
        body.parent_id = parentId
      }
      if (isPrivate !== undefined) {
        body.is_private = isPrivate
      }
      if (description !== undefined) {
        body.description = description
      }

      const response = await apiRequest(`/api/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body)
      })

      const result = await response.json()
      if (result.success) {
        // 服务端已变更：作废写之前发出的在途刷新
        bumpDataVersion()
        // 写成功后后台静默同步，不阻塞弹窗关闭 / toast
        fetchData({ forceRefresh: true, silent: true }).catch(() => {})
        return { success: true }
      }
      return { success: false, error: result.error || '更新失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: error.message || '网络错误' }
    }
  }

  const deleteCategory = async (id, options = {}) => {
    try {
      const { cascade = 'ask' } = options
      const query = cascade === 'true' || cascade === 'false'
        ? `?cascade=${cascade}`
        : ''
      const response = await apiRequest(`/api/categories/${id}${query}`, {
        method: 'DELETE'
      })

      const result = await response.json()
      if (result.success) {
        bumpDataVersion()
        await fetchData({ forceRefresh: true })
        return { success: true, deletedBookmarks: result.deletedBookmarks }
      }
      if (result.needsDecision) {
        return {
          success: false,
          needsDecision: true,
          hasBookmarks: true,
          bookmarkCount: result.bookmarkCount
        }
      }
      return { success: false, error: '删除失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const reorderItems = async (type, items, { refresh = true } = {}) => {
    try {
      const response = await apiRequest('/api/reorder', {
        method: 'POST',
        body: JSON.stringify({ type, items })
      })

      const result = await response.json()
      if (result.success) {
        persistCache()
        // nav 模式调用方已做本地乐观更新，传 refresh: false 跳过全量刷新；
        // 默认模式（App.vue）无乐观更新，仍靠这里的后台同步拿到新顺序
        if (refresh) fetchData({ forceRefresh: true, silent: true }).catch(() => {})
        return { success: true }
      }
      return { success: false, error: '排序失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const batchOperation = async (operation, bookmarkIds, data = {}, categoryIds = null) => {
    try {
      const body = { operation, data }
      if (bookmarkIds) {
        body.bookmarkIds = bookmarkIds
      }
      if (categoryIds) {
        body.categoryIds = categoryIds
      }

      const response = await apiRequest('/api/batch-operations', {
        method: 'POST',
        body: JSON.stringify(body)
      })

      const result = await response.json()
      if (result.success) {
        bumpDataVersion()
        await fetchData({ forceRefresh: true })
        return { success: true }
      }
      return { success: false, error: '批量操作失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const getEmptyCategories = async () => {
    try {
      const response = await apiRequest('/api/cleanup-empty-categories', {
        method: 'GET'
      })

      const result = await response.json()
      if (result.success) {
        return {
          success: true,
          emptyCategories: result.emptyCategories || [],
          count: result.count || 0
        }
      }
      return { success: false, error: result.error || '获取空分类失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  const cleanupEmptyCategories = async () => {
    try {
      const response = await apiRequest('/api/cleanup-empty-categories', {
        method: 'POST'
      })

      const result = await response.json()
      if (result.success) {
        bumpDataVersion()
        await fetchData({ forceRefresh: true })
        return {
          success: true,
          deletedCount: result.deletedCount || 0,
          deletedCategories: result.deletedCategories || []
        }
      }
      return { success: false, error: result.error || '清理空分类失败' }
    } catch (error) {
      if (error.message === 'Token expired') {
        return { success: false, error: '登录已过期，请重新登录' }
      }
      return { success: false, error: '网络错误' }
    }
  }

  return {
    categories,
    bookmarks,
    searchQuery,
    searchCategoryId,
    searchTags,
    dataSource,
    cacheUpdatedAt,
    refreshState,
    cacheWriteFailed,
    filteredBookmarks,
    bookmarksByCategory,
    allTags,
    fetchData,
    persistCache,
    addBookmark,
    updateBookmark,
    deleteBookmark,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderItems,
    batchOperation,
    getEmptyCategories,
    cleanupEmptyCategories,
    clearCache
  }
}
