import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { nextBookmarkPosition } from '../functions/api/bookmarks/_shared.js'
import { onRequestGet, onRequestPost } from '../functions/api/bookmarks/index.js'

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
  return { prepare }
}

function createDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(schema)
  return db
}

test('nextBookmarkPosition：MAX(position)=0 时返回 1，而不是继续写 0', () => {
  assert.equal(nextBookmarkPosition(0), 1)
  assert.equal(nextBookmarkPosition(-1), 0)
  assert.equal(nextBookmarkPosition(null), 0)
  assert.equal(nextBookmarkPosition(undefined), 0)
  assert.equal(nextBookmarkPosition(5), 6)
})

test('POST /api/bookmarks：分类内已有 position=0 时新书签追加到 1', async () => {
  const db = createDb()
  db.exec("INSERT INTO categories (id, name, position) VALUES (1, '分类', 0)")
  db.exec("INSERT INTO bookmarks (name, url, category_id, position) VALUES ('旧', 'https://old.test', 1, 0)")
  const env = { DB: createD1(db) }

  const response = await onRequestPost({
    request: new Request('https://example.test/api/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ name: '新', url: 'https://new.test', category_id: 1 })
    }),
    env
  })

  assert.equal(response.status, 201)
  const row = db.prepare("SELECT position FROM bookmarks WHERE url = 'https://new.test'").get()
  assert.equal(row.position, 1)
})

test('GET /api/bookmarks：同 position 时按 id 升序，顺序确定', async () => {
  const db = createDb()
  db.exec("INSERT INTO categories (id, name, position) VALUES (1, '分类', 0)")
  db.exec("INSERT INTO settings (key, value) VALUES ('publicMode', 'true')")
  const insert = db.prepare('INSERT INTO bookmarks (id, name, url, category_id, position) VALUES (?, ?, ?, 1, ?)')
  insert.run(1, '后', 'https://p2.test', 2)
  insert.run(2, '并列甲', 'https://p0a.test', 0)
  insert.run(3, '并列乙', 'https://p0b.test', 0)
  const env = { DB: createD1(db) }

  const response = await onRequestGet({
    request: new Request('https://example.test/api/bookmarks'),
    env,
    data: { auth: { verified: true } }
  })

  assert.equal(response.status, 200)
  const body = await response.json()
  assert.deepEqual(body.data.map(b => b.id), [2, 3, 1])
})
