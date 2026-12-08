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

test('白名单恰好 11 个键', () => {
  assert.deepEqual([...PUBLIC_SETTINGS_KEYS].sort(), [
    'avatarUrl',
    'customTitle',
    'enabledSearchEngines',
    'enabledSearchEnginesPanel',
    'footerContent',
    'hideEmptyCategories',
    'publicMode',
    'randomWallpaper',
    'showSearch',
    'themeMode',
    'wallpaperApi'
  ])
})

test('secret_ 前缀大小写不敏感', () => {
  const out = filterSettingsForViewer([
    { key: 'SECRET_OPENAI_API_KEY', value: 'sk-test' },
    { key: 'Secret_foo', value: 'x' },
    { key: 'themeMode', value: 'dark' }
  ], true)
  assert.deepEqual(out, { themeMode: 'dark' })
})
