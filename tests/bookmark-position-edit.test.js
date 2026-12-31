import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { planReorder } from '../functions/api/_positions.js'
import { onRequestPut } from '../functions/api/bookmarks/[id].js'

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')

// 内存 SQLite 版 D1 替身。batch 是本次改动的核心，必须实现且带事务：
// 任一条语句失败就 ROLLBACK，与 Cloudflare D1 batch 的语义一致（§0.4）。
function createD1(db) {
  const makeStatement = (sql, args) => {
    const run = () => {
      const stmt = db.prepare(sql)
      if (/^\s*SELECT/i.test(sql)) return { results: stmt.all(...args) }
      const info = stmt.run(...args)
      return { meta: { last_row_id: Number(info.lastInsertRowid) } }
    }
    return {
      sql,
      run: async () => run(),
      all: async () => run(),
      first: async () => {
        const rows = run().results
        return rows && rows.length ? rows[0] : null
      }
    }
  }

  return {
    prepare: (sql) => {
      const base = makeStatement(sql, [])
      const self = {
        bind: (...args) => makeStatement(sql, args),
        run: base.run,
        all: base.all,
        first: base.first
      }
      return self
    },
    batch: async (statements) => {
      db.exec('BEGIN')
      try {
        const results = []
        for (const statement of statements) results.push(await statement.run())
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }
}

function createDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  return db
}

const makePut = (db, id, body) =>
  onRequestPut({
    request: new Request(`https://example.test/api/bookmarks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body)
    }),
    env: { DB: createD1(db) },
    params: { id: String(id) }
  })

const fullBody = (overrides = {}) => ({
  name: '书签',
  url: 'https://a.test',
  description: '',
  icon: '',
  category_id: 1,
  is_private: false,
  tags: '',
  notes: '',
  ...overrides
})

// 读取某分类的书签顺序（按展示顺序），返回 [id, ...]
const orderOf = (db, categoryId) =>
  db
    .prepare('SELECT id FROM bookmarks WHERE category_id = ? ORDER BY position, id')
    .all(categoryId)
    .map((row) => row.id)

const positionsOf = (db, categoryId) =>
  db
    .prepare('SELECT position FROM bookmarks WHERE category_id = ? ORDER BY position, id')
    .all(categoryId)
    .map((row) => row.position)

// 建一个分类 + n 个书签（id 从 1 起），调用前先 deprecate
function seedCategory(db, categoryId, count, { startId = null, names = null } = {}) {
  db.exec(`INSERT INTO categories (id, name, position) VALUES (${categoryId}, '分类${categoryId}', 0)`)
  const insert = db.prepare(
    'INSERT INTO bookmarks (id, name, url, category_id, position) VALUES (?, ?, ?, ?, ?)'
  )
  const base = startId ?? (categoryId - 1) * 100
  for (let i = 0; i < count; i++) {
    const id = base + i + 1
    insert.run(id, names?.[i] ?? `书签${id}`, `https://b${id}.test`, categoryId, i)
  }
  return base
}

// rows 是「目标分类里除自己以外的兄弟」，已按 (position, id) 排好；
// insertIndex 是自己要插入的位置（0-based）。返回含自己的完整整组，position 连续 0..n。

test('planReorder：插入到最前面', () => {
  const result = planReorder([{ id: 2 }, { id: 3 }], 1, 0)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：插入到中间', () => {
  const result = planReorder([{ id: 1 }, { id: 3 }], 2, 1)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：插入到最后面', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 3, 2)
  assert.deepEqual(result, [
    { id: 1, position: 0 },
    { id: 2, position: 1 },
    { id: 3, position: 2 }
  ])
})

test('planReorder：目标分类是空的，自己落 0', () => {
  assert.deepEqual(planReorder([], 7, 0), [{ id: 7, position: 0 }])
})

test('planReorder：insertIndex 越界时夹取（负数 → 最前）', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 9, -5)
  assert.deepEqual(result.map(r => r.id), [9, 1, 2])
  assert.deepEqual(result.map(r => r.position), [0, 1, 2])
})

test('planReorder：insertIndex 越界时夹取（过大 → 最后）', () => {
  const result = planReorder([{ id: 1 }, { id: 2 }], 9, 999)
  assert.deepEqual(result.map(r => r.id), [1, 2, 9])
  assert.deepEqual(result.map(r => r.position), [0, 1, 2])
})

test('planReorder：结果 position 始终是连续的 0..n，无并列无空洞', () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
  for (let idx = 0; idx <= rows.length; idx++) {
    const result = planReorder(rows, 99, idx)
    assert.equal(result.length, rows.length + 1)
    assert.deepEqual(
      result.map(r => r.position),
      Array.from({ length: result.length }, (_, i) => i)
    )
    // 自己是唯一被插入的那一个，且落在 idx
    assert.equal(result[idx].id, 99)
  }
})

// ---------- PUT /api/bookmarks/:id 的 position 语义（§5.1 / §5.2）----------

test('PUT position=0：移到最前，其余顺移，整组 0..n-1 无并列', async () => {
  const db = createDb()
  seedCategory(db, 1, 4) // id 1..4，position 0..3

  const response = await makePut(db, 3, fullBody({ position: 0 }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.deepEqual(body, { success: true, category_id: 1, position: 0 })

  assert.deepEqual(orderOf(db, 1), [3, 1, 2, 4])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2, 3])
})

test('PUT position=999：落到底部，返回实际位置', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  const response = await makePut(db, 1, fullBody({ position: 999 }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.position, 3)

  assert.deepEqual(orderOf(db, 1), [2, 3, 4, 1])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2, 3])
})

test('PUT 不传 position：顺序不变', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  const response = await makePut(db, 2, fullBody())
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.position, 1)

  assert.deepEqual(orderOf(db, 1), [1, 2, 3, 4])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2, 3])
})

test('PUT position=null：按未传处理，顺序不变', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  const response = await makePut(db, 2, fullBody({ position: null }))
  assert.equal(response.status, 200)
  assert.deepEqual(orderOf(db, 1), [1, 2, 3, 4])
})

test('PUT 改分类不带 position：追加到目标分类末尾，旧分类重排无空洞', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)        // id 1..4
  seedCategory(db, 2, 3)        // id 101..103

  const response = await makePut(db, 2, fullBody({ category_id: 2 }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.category_id, 2)
  assert.equal(body.position, 3) // 目标分类原有 3 条，追加在末尾

  assert.deepEqual(orderOf(db, 1), [1, 3, 4])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2])
  assert.deepEqual(orderOf(db, 2), [101, 102, 103, 2])
  assert.deepEqual(positionsOf(db, 2), [0, 1, 2, 3])
})

test('PUT 改分类带 position：落在新分类指定位置', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)
  seedCategory(db, 2, 3) // 101,102,103

  const response = await makePut(db, 2, fullBody({ category_id: 2, position: 1 }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.position, 1)

  assert.deepEqual(orderOf(db, 2), [101, 2, 102, 103])
  assert.deepEqual(positionsOf(db, 2), [0, 1, 2, 3])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2])
})

test('PUT position=1.5：400，且不写库', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  const response = await makePut(db, 2, fullBody({ position: 1.5 }))
  assert.equal(response.status, 400)
  const body = await response.json()
  assert.equal(body.error, 'position 必须是整数')

  assert.deepEqual(orderOf(db, 1), [1, 2, 3, 4])
})

test('PUT 其余字段正常写入，不受重排影响', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  await makePut(db, 2, fullBody({
    position: 0,
    name: '改名后',
    url: 'https://changed.test',
    tags: 'a,b',
    notes: '备注',
    is_private: true
  }))

  const row = db.prepare('SELECT * FROM bookmarks WHERE id = 2').get()
  assert.equal(row.name, '改名后')
  assert.equal(row.url, 'https://changed.test')
  assert.equal(row.tags, 'a,b')
  assert.equal(row.notes, '备注')
  assert.equal(row.is_private, 1)
  assert.equal(row.position, 0)
})

test('PUT 不存在的 id：404', async () => {
  const db = createDb()
  seedCategory(db, 1, 2)

  const response = await makePut(db, 9999, fullBody({ position: 0 }))
  assert.equal(response.status, 404)
})

test('PUT 未传 position 且 category_id 与自身相同：不误判为换分类', async () => {
  const db = createDb()
  seedCategory(db, 1, 4)

  // 字符串形式、以及 '' 形式都应视为「同一个分类」
  await makePut(db, 2, fullBody({ category_id: '1' }))
  assert.deepEqual(orderOf(db, 1), [1, 2, 3, 4])

  await makePut(db, 2, fullBody({ category_id: '' }))
  assert.deepEqual(orderOf(db, 1), [1, 2, 3, 4])
  assert.deepEqual(positionsOf(db, 1), [0, 1, 2, 3])
})
