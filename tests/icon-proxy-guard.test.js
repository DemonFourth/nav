import test from 'node:test'
import assert from 'node:assert/strict'
import { isBlockedHostname, isAllowedPort, isSafeTargetUrl, buildAllowedHosts, readCappedBody } from '../functions/api/icon-proxy.js'

test('拦截 IPv4 私网与回环', () => {
  for (const host of ['10.0.0.1', '172.16.0.1', '172.31.255.255', '192.168.1.1', '127.0.0.1', '169.254.1.1', '0.0.0.0']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('拦截 localhost 与内网后缀', () => {
  for (const host of ['localhost', 'printer.local', 'db.internal']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('拦截 IPv6 回环与本地地址', () => {
  for (const host of ['[::1]', '::1', 'fe80::1', 'fd00::1', 'fc00::1']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('放行公网域名', () => {
  for (const host of ['example.com', 'www.baidu.com', '8.8.8.8']) {
    assert.equal(isBlockedHostname(host), false, host)
  }
})

test('拦截 IPv4 映射 IPv6 地址', () => {
  for (const host of ['[::ffff:127.0.0.1]', '::ffff:10.0.0.5', '::ffff:192.168.1.1']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('拦截带尾点的 localhost 与内网后缀', () => {
  for (const host of ['localhost.', 'printer.local.', 'db.internal.']) {
    assert.equal(isBlockedHostname(host), true, host)
  }
})

test('只允许 80/443 端口', () => {
  assert.equal(isAllowedPort(new URL('https://example.com/')), true)
  assert.equal(isAllowedPort(new URL('http://example.com:80/')), true)
  assert.equal(isAllowedPort(new URL('https://example.com:8443/')), false)
  assert.equal(isAllowedPort(new URL('http://example.com:8080/')), false)
})

test('isSafeTargetUrl 拒绝内网、非 http(s) 与非标端口', () => {
  assert.equal(isSafeTargetUrl(new URL('https://example.com/x')), true)
  assert.equal(isSafeTargetUrl(new URL('http://127.0.0.1/')), false)
  assert.equal(isSafeTargetUrl(new URL('ftp://example.com/')), false)
  assert.equal(isSafeTargetUrl(new URL('https://example.com:8443/')), false)
})

test('buildAllowedHosts 过滤隐藏分类并归一化尾点', () => {
  const rows = [
    { url: 'https://Example.com./a', category_id: 1 },
    { url: 'https://hidden.com/', category_id: 2 },
    { url: 'not a url', category_id: 3 }
  ]
  const hosts = buildAllowedHosts(rows, new Set([2]))
  assert.deepEqual([...hosts], ['example.com'])
})

test('readCappedBody 超限返回 null，小图返回内容', async () => {
  const big = new Response('x'.repeat(200), { headers: { 'content-length': '9999' } })
  assert.equal(await readCappedBody(big, 100), null)

  const small = new Response('abcd')
  const blob = await readCappedBody(small, 100)
  assert.equal(blob.size, 4)
})
