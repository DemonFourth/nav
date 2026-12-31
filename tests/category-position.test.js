import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { onRequestGet, onRequestPost } from '../functions/api/categories/index.js'
import { onRequestPut } from '../functions/api/categories/[id].js'

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')

function createD1(db) {
  const prepare = (sql) => {
    const run = (args) => {
      const stmt = db.prepare(sql)
      if (/^\s*SELECT/i.test(sql)) return { results: stmt.all(...args) }
      const info = stmt.run(...args)
      return { meta: { last_row_id: Number(info.lastInsertRowid) } }
    }
    return {
      bind: (...args) => ({
        run: async () => run(args),
        all: async () => run(args),
        first: async () => {
          const rows = run(args).results
          return rows && rows.length ? rows[0] : null
        }
      }),
      run: async () => run([]),
      all: async () => run([]),
      first: async () => {
        const rows = run([]).results
        return rows && rows.length ? rows[0] : null
      }
    }
  }
  return { prepare, batch: async (statements) => Promise.all(statements.map(s => s.run())) }
}

function createDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  db.exec("INSERT INTO settings (key, value) VALUES ('publicMode', 'true')")
  return db
}

test('POST /api/categories：同父级已有 position=0 时新分类追加到 1', async () => {
  const db = createDb()
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (1, '父', 0, NULL, 0)")
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (2, '旧子', 0, 1, 1)")
  const env = { DB: createD1(db) }

  const response = await onRequestPost({
    request: new Request('https://example.test/api/categories', {
      method: 'POST',
      body: JSON.stringify({ name: '新子', parent_id: 1 })
    }),
    env
  })

  assert.equal(response.status, 201)
  const row = db.prepare("SELECT position FROM categories WHERE name = '新子'").get()
  assert.equal(row.position, 1)
})

test('PUT /api/categories/[id]：移动到新父级时按目标父级 MAX(position) 追加', async () => {
  const db = createDb()
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (1, '父A', 0, NULL, 0)")
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (2, '父B', 1, NULL, 0)")
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (3, '已在B', 0, 2, 1)")
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (4, '要移动', 1, 1, 1)")
  const env = { DB: createD1(db) }

  const response = await onRequestPut({
    request: new Request('https://example.test/api/categories/4', {
      method: 'PUT',
      body: JSON.stringify({ name: '要移动', parent_id: 2 })
    }),
    env,
    params: { id: '4' }
  })

  assert.equal(response.status, 200)
  const row = db.prepare('SELECT parent_id, position FROM categories WHERE id = 4').get()
  assert.equal(row.parent_id, 2)
  assert.equal(row.position, 1)
})

test('GET /api/categories：同父级同 position 时按 id 升序，顺序确定', async () => {
  const db = createDb()
  db.exec("INSERT INTO categories (id, name, position, parent_id, depth) VALUES (1, '父', 0, NULL, 0)")
  const insert = db.prepare('INSERT INTO categories (id, name, position, parent_id, depth) VALUES (?, ?, ?, 1, 1)')
  insert.run(5, '后', 2)
  insert.run(6, '并列甲', 0)
  insert.run(7, '并列乙', 0)
  const env = { DB: createD1(db) }

  const response = await onRequestGet({
    request: new Request('https://example.test/api/categories'),
    env,
    data: { auth: { verified: true } }
  })

  assert.equal(response.status, 200)
  const body = await response.json()
  const ids = body.data.filter(c => c.parent_id === 1).map(c => c.id)
  assert.deepEqual(ids, [6, 7, 5])
})
