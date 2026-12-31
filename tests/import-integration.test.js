import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { onRequestPost } from '../functions/api/import.js'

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
  db.exec(`
    CREATE TABLE categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
      depth INTEGER NOT NULL DEFAULT 0,
      is_private INTEGER DEFAULT 0,
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, parent_id)
    );
    CREATE TABLE bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      category_id INTEGER NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      is_private INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      tags TEXT DEFAULT '',
      notes TEXT DEFAULT ''
    );
  `)
  return db
}

async function runImport(env, payload) {
  const response = await onRequestPost({
    request: new Request('https://example.test/api/import', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
    env
  })
  return { status: response.status, body: await response.json() }
}

const silent = { log: console.log, error: console.error }
test.before(() => { console.log = () => {}; console.error = () => {} })
test.after(() => { console.log = silent.log; console.error = silent.error })

test('导入保留分类与书签的全部字段', async () => {
  const db = createDb()
  const env = { DB: createD1(db) }

  const result = await runImport(env, {
    categories: [
      {
        id: 10, name: '私密分类', position: 2, parent_id: null, depth: 0,
        is_private: 1, description: '分类描述', created_at: '2026-01-10 14:56:50'
      }
    ],
    bookmarks: [
      {
        name: 'GitHub', url: 'https://github.com', description: '代码托管',
        icon: 'https://github.com/favicon.ico', category_id: 10, tags: '源码,工具',
        notes: '常用', is_private: 1,
        created_at: '2026-01-10 14:57:37', updated_at: '2026-02-01 08:00:00'
      },
      {
        name: '无时间戳', url: 'https://no-time.test', category_id: 10
      }
    ]
  })

  assert.equal(result.status, 200)
  assert.deepEqual(result.body.imported, { categories: 1, bookmarks: 2 })

  const category = db.prepare('SELECT * FROM categories').get()
  assert.equal(category.is_private, 1)
  assert.equal(category.description, '分类描述')
  assert.equal(category.created_at, '2026-01-10 14:56:50')
  assert.equal(category.depth, 0)

  const bookmarks = db.prepare('SELECT * FROM bookmarks ORDER BY id').all()
  assert.equal(bookmarks.length, 2)

  const [github, noTime] = bookmarks
  assert.equal(github.tags, '源码,工具')
  assert.equal(github.notes, '常用')
  assert.equal(github.is_private, 1)
  assert.equal(github.created_at, '2026-01-10 14:57:37')
  assert.equal(github.updated_at, '2026-02-01 08:00:00')

  assert.equal(noTime.tags, '')
  assert.equal(noTime.notes, '')
  assert.equal(noTime.is_private, 0)
  assert.match(noTime.created_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  assert.equal(noTime.created_at, noTime.updated_at)
})

test('子分类继承父分类映射并保留描述', async () => {
  const db = createDb()
  const env = { DB: createD1(db) }

  const result = await runImport(env, {
    categories: [
      { id: 1, name: '父', position: 0, parent_id: null, depth: 0 },
      { id: 2, name: '子', position: 0, parent_id: 1, depth: 1, description: '子描述' }
    ],
    bookmarks: [{ name: 'A', url: 'https://a.test', category_id: 2, tags: 'x' }]
  })

  assert.equal(result.status, 200)
  const child = db.prepare("SELECT * FROM categories WHERE name = '子'").get()
  assert.equal(child.description, '子描述')
  assert.equal(child.depth, 1)
  assert.equal(child.parent_id, db.prepare("SELECT id FROM categories WHERE name = '父'").get().id)

  const bookmark = db.prepare('SELECT * FROM bookmarks').get()
  assert.equal(bookmark.category_id, child.id)
  assert.equal(bookmark.tags, 'x')
})

test('分类内已有 position=0 的书签时，导入的书签继续递增而不是写 0', async () => {
  const db = createDb()
  const env = { DB: createD1(db) }
  db.exec("INSERT INTO categories (id, name, position) VALUES (1, '既有分类', 0)")
  db.exec("INSERT INTO bookmarks (name, url, category_id, position) VALUES ('旧', 'https://old.test', 1, 0)")

  const result = await runImport(env, {
    categories: [{ id: 10, name: '既有分类', position: 0, parent_id: null, depth: 0 }],
    bookmarks: [{ name: '新', url: 'https://new.test', category_id: 10 }]
  })

  assert.equal(result.status, 200)
  assert.equal(result.body.imported.bookmarks, 1)
  const row = db.prepare("SELECT position FROM bookmarks WHERE url = 'https://new.test'").get()
  assert.equal(row.position, 1)
})
