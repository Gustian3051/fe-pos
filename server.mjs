import http from 'node:http'
import next from 'next'
import { createProxy } from './server/proxy.mjs'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 3000)
// Bawaan hanya localhost; container mengisi HOST=0.0.0.0.
const host = process.env.HOST || '127.0.0.1'
const apiUrl = process.env.API_URL || 'http://127.0.0.1:8090'

const app = next({ dev, hostname: 'localhost', port })
await app.prepare()
const handle = app.getRequestHandler()
const proxy = createProxy(apiUrl, { trusted: process.env.TRUSTED_PROXIES })
const upgrade = app.getUpgradeHandler()

const server = http.createServer((req, res) => {
  if (!proxy(req, res)) handle(req, res)
})
server.on('upgrade', (req, socket, head) => upgrade(req, socket, head))
server.listen(port, host, () => console.log(`web di http://localhost:${port} -> API ${apiUrl}`))
