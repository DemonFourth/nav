import test from 'node:test'
import assert from 'node:assert/strict'
import { buildStatusPayload } from '../functions/api/ai/status.js'

const status = {
  enabled: true,
  source: 'env',
  baseUrl: 'https://cli-proxy.example.com/v1',
  model: 'openrouter/free'
}

test('匿名只暴露 enabled', () => {
  assert.deepEqual(buildStatusPayload(status, false), { success: true, enabled: true })
})

test('登录返回完整字段', () => {
  assert.deepEqual(buildStatusPayload(status, true), {
    success: true,
    enabled: true,
    source: 'env',
    baseUrl: 'https://cli-proxy.example.com/v1',
    model: 'openrouter/free'
  })
})
