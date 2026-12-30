import test from 'node:test'
import assert from 'node:assert/strict'
import { onRequestGet, onRequestPost } from '../functions/api/cleanup-empty-categories.js'

// 内存假库：只实现清理接口用到的 SQL，并按外键语义级联删除（categories.parent_id / bookmarks.category_id）。
// 查询结果保留传入的原始类型，用来模拟「id 与 parent_id 类型不一致」的脏数据。
function createFakeDB(categories, bookmarks) {
  const state = {
    categories: categories.map(c => ({ ...c })),
    bookmarks: bookmarks.map(b => ({ ...b }))
  }
  const normalize = (sql) => sql.replace(/\s+/g, ' ').trim()

  const prepare = (sql) => {
    const text = normalize(sql)
    const stmt = {
      params: [],
      bind(...params) { this.params = params; return this },
      async all() {
        if (/^SELECT c\.id, c\.name FROM categories c LEFT JOIN/.test(text)) {
          throw new Error('不应再使用旧版「无直属书签即判空」的 LEFT JOIN 查询')
        }
        if (/^SELECT id, name, parent_id FROM categories/.test(text)) {
          return { results: state.categories.map(c => ({ id: c.id, name: c.name, parent_id: c.parent_id })) }
        }
        if (/^SELECT category_id, COUNT\(\*\) as count FROM bookmarks GROUP BY category_id$/.test(text)) {
          const counts = new Map()
          for (const b of state.bookmarks) {
            const key = String(b.category_id)
            if (!counts.has(key)) counts.set(key, { category_id: b.category_id, count: 0 })
            counts.get(key).count++
          }
          return { results: [...counts.values()] }
        }
        throw new Error('unsupported query: ' + text)
      },
      async run() {
        if (/^DELETE FROM categories WHERE id IN \(/.test(text)) {
          const deleteIds = new Set(this.params.map(Number))
          let grew = true
          while (grew) {
            grew = false
            for (const c of state.categories) {
              const parentId = Number(c.parent_id)
              if (Number.isFinite(parentId) && deleteIds.has(parentId) && !deleteIds.has(Number(c.id))) {
                deleteIds.add(Number(c.id))
                grew = true
              }
            }
          }
          state.bookmarks = state.bookmarks.filter(b => !deleteIds.has(Number(b.category_id)))
          state.categories = state.categories.filter(c => !deleteIds.has(Number(c.id)))
          return { success: true }
        }
        throw new Error('unsupported run: ' + text)
      }
    }
    return stmt
  }

  return { prepare, state }
}

const callGet = async (db) => {
  const res = await onRequestGet({ env: { DB: db }, data: { auth: { verified: true } } })
  return { status: res.status, body: await res.json() }
}
const callPost = async (db) => {
  const res = await onRequestPost({ env: { DB: db }, data: { auth: { verified: true } } })
  return { status: res.status, body: await res.json() }
}

test('parent_id 为字符串时，父分类仍能挂到子分类，不会被误判为空', async () => {
  const db = createFakeDB(
    [
      { id: 1, name: '根A', parent_id: null },
      { id: 2, name: '子B', parent_id: '1' }
    ],
    [
      { id: 11, category_id: '2', is_private: 1 },
      { id: 12, category_id: 2, is_private: 1 }
    ]
  )
  const g = await callGet(db)
  assert.equal(g.status, 200)
  assert.equal(g.body.count, 0)

  const p = await callPost(db)
  assert.equal(p.status, 200)
  assert.equal(p.body.deletedCount, 0)
  assert.equal(db.state.categories.length, 2)
  assert.equal(db.state.bookmarks.length, 2)
})

test('父分类无直属书签、子分类有私密书签时，父分类不被判空', async () => {
  const db = createFakeDB(
    [
      { id: 1, name: '根A', parent_id: null },
      { id: 2, name: '子B', parent_id: 1 }
    ],
    [{ id: 11, category_id: 2, is_private: 1 }]
  )
  const p = await callPost(db)
  assert.equal(p.body.deletedCount, 0)
  assert.equal(db.state.bookmarks.length, 1)
})

test('私密分类里只有私密书签时不会被判空', async () => {
  const db = createFakeDB(
    [{ id: 3, name: 'P私密', parent_id: null, is_private: 1 }],
    [{ id: 21, category_id: 3, is_private: 1 }]
  )
  const p = await callPost(db)
  assert.equal(p.body.deletedCount, 0)
  assert.equal(db.state.bookmarks.length, 1)
})

test('真正空的分类（含后代空分类）会被清理，且不影响其它分类的书签', async () => {
  const db = createFakeDB(
    [
      { id: 1, name: 'X空', parent_id: null },
      { id: 2, name: 'Y空子', parent_id: 1 },
      { id: 3, name: 'Z有书签', parent_id: null }
    ],
    [{ id: 31, category_id: 3, is_private: 1 }]
  )
  const g = await callGet(db)
  assert.equal(g.body.count, 2)

  const p = await callPost(db)
  assert.equal(p.body.deletedCount, 2)
  assert.deepEqual(db.state.categories.map(c => c.id), [3])
  assert.equal(db.state.bookmarks.length, 1)
})

test('未登录调用返回 401', async () => {
  const db = createFakeDB([], [])
  const res = await onRequestGet({ env: { DB: db }, data: { auth: { verified: false } } })
  assert.equal(res.status, 401)
})
