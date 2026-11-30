// Meneruskan /api dan /health ke backend agar browser hanya mengenal satu
// origin (cookie sesi dan CSRF).
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'

const PROXIED = /^\/(api|health)\//
const HOP_BY_HOP = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-authorization', 'te']

const plain = (address) => (address ?? '').trim().replace(/^::ffff:/, '')
const family = (address) => (net.isIPv6(address) ? 'ipv6' : 'ipv4')

// Daftar IP/CIDR reverse proxy (terminator TLS) di depan server web ini.
function trustList(value) {
  const list = new net.BlockList()
  for (const entry of (value ?? '').split(',').map((v) => v.trim()).filter(Boolean)) {
    const [address, prefix] = entry.split('/')
    try {
      if (prefix === undefined) list.addAddress(address, family(address))
      else list.addSubnet(address, Number(prefix), family(address))
    } catch {
      throw new Error(`TRUSTED_PROXIES tidak valid: ${entry}`)
    }
  }
  return list
}

// Alamat klien: alamat soket, kecuali pengirimnya proxy tepercaya. Saat itu
// diambil alamat paling kanan di X-Forwarded-For yang bukan proxy, karena yang
// lebih kiri bisa dikarang klien.
function clientAddress(req, trusted) {
  const peer = plain(req.socket.remoteAddress)
  const trusts = (address) => net.isIP(address) !== 0 && trusted.check(address, family(address))
  let result = peer
  if (!trusts(peer)) return result
  for (const hop of String(req.headers['x-forwarded-for'] ?? '').split(',').map(plain).reverse()) {
    if (!net.isIP(hop)) break
    result = hop
    if (!trusts(hop)) break
  }
  return result
}

export function createProxy(apiUrl, { trusted: trustedProxies } = {}) {
  const trusted = trustList(trustedProxies)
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
    headers['x-forwarded-for'] = clientAddress(req, trusted)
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
