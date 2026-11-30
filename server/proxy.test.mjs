import http from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createProxy } from './proxy.mjs'

const servers = []
const listen = (handler) =>
  new Promise((resolve) => {
    const server = http.createServer(handler)
    server.listen(0, '127.0.0.1', () => {
      servers.push(server)
      resolve(`http://127.0.0.1:${server.address().port}`)
    })
  })
afterEach(() => servers.splice(0).forEach((s) => s.close()))

async function front(apiUrl) {
  const proxy = createProxy(apiUrl)
  return listen((req, res) => {
    if (!proxy(req, res)) res.end('halaman next')
  })
}

describe('createProxy', () => {
  it('meneruskan /api dan menimpa X-Forwarded-For dengan alamat soket', async () => {
    let seen
    const api = await listen((req, res) => {
      seen = { headers: req.headers, url: req.url, method: req.method }
      res.setHeader('Set-Cookie', 'pos_session=abc; HttpOnly; Path=/')
      res.statusCode = 201
      res.end('{"data":1}')
    })
    const base = await front(api)
    const res = await fetch(`${base}/api/v1/x?q=1`, {
      method: 'POST',
      headers: { 'X-Forwarded-For': '1.2.3.4', 'X-Real-IP': '1.2.3.4', Cookie: 'a=b', Origin: 'http://localhost:3000' },
      body: '{}',
    })
    expect(res.status).toBe(201)
    expect(res.headers.get('set-cookie')).toContain('pos_session=abc')
    expect(await res.text()).toBe('{"data":1}')
    expect(seen.url).toBe('/api/v1/x?q=1')
    expect(seen.headers['x-forwarded-for']).toBe('127.0.0.1')
    expect(seen.headers['x-real-ip']).toBeUndefined()
    expect(seen.headers.cookie).toBe('a=b')
    expect(seen.headers.origin).toBe('http://localhost:3000')
  })

  it('tidak menyentuh halaman lain', async () => {
    const base = await front('http://127.0.0.1:1')
    expect(await (await fetch(`${base}/kasir`)).text()).toBe('halaman next')
  })

  it('menjawab 502 bila backend mati', async () => {
    const base = await front('http://127.0.0.1:1')
    const res = await fetch(`${base}/health/ready`)
    expect(res.status).toBe(502)
    expect((await res.json()).error.code).toBe('API_UNREACHABLE')
  })
})
