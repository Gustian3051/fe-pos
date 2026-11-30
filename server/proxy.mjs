// Meneruskan /api dan /health ke backend agar browser hanya mengenal satu
// origin (cookie sesi dan CSRF).
import http from 'node:http'
import https from 'node:https'

const PROXIED = /^\/(api|health)\//
const HOP_BY_HOP = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-authorization', 'te']

export function createProxy(apiUrl) {
  const target = new URL(apiUrl)
  const client = target.protocol === 'https:' ? https : http

  return function proxy(req, res) {
    if (!PROXIED.test(req.url ?? '')) return false

    const headers = { ...req.headers }
    for (const name of HOP_BY_HOP) delete headers[name]
    // Klien tidak boleh menentukan alamatnya sendiri: batas percobaan login
    // backend bergantung pada header ini.
    delete headers['x-real-ip']
    delete headers.forwarded
    headers['x-forwarded-for'] = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '')
    headers.host = target.host

    const upstream = client.request(
      { protocol: target.protocol, hostname: target.hostname, port: target.port, method: req.method, path: req.url, headers, timeout: 60_000 },
      (response) => {
        res.writeHead(response.statusCode ?? 502, response.headers)
        response.pipe(res)
      },
    )
    upstream.on('timeout', () => upstream.destroy(new Error('timeout')))
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy()
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: { code: 'API_UNREACHABLE', message: 'Server tidak dapat dihubungi.' } }))
    })
    req.pipe(upstream)
    return true
  }
}
