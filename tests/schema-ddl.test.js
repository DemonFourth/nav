import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

const sql = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')

const columns = (db, table) => db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name)
const indexes = (db) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all().map(r => r.name)

test('schema.sql 不含数据行', () => {
  assert.equal(/^\s*INSERT\s+INTO/im.test(sql), false)
  assert.equal(/^\s*DELETE\s+FROM/im.test(sql), false)
  assert.equal(/sqlite_sequence/i.test(sql), false)
})

test('schema.sql 不含疑似密钥', () => {
  assert.equal(/sk-[A-Za-z0-9_-]{20,}/.test(sql), false)
})

test('schema 可重复执行且结构完整', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(sql)
  db.exec(sql)

  assert.ok(columns(db, 'categories').includes('description'))
  assert.ok(columns(db, 'categories').includes('is_private'))
  assert.ok(columns(db, 'bookmarks').includes('tags'))
  assert.ok(columns(db, 'bookmarks').includes('notes'))
  assert.ok(columns(db, 'bookmarks').includes('updated_at'))
  assert.ok(indexes(db).includes('idx_bookmarks_tags'))
  assert.ok(indexes(db).includes('idx_bookmarks_url'))
  assert.ok(indexes(db).includes('idx_categories_private'))

  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bookmarks').get().n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM categories').get().n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM settings').get().n, 0)
})