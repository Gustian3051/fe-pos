// Menjalankan Playwright terhadap backend asli dengan database sekali pakai.
// Hanya database bernama pos_e2e yang dibuang dan dibuat ulang.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const DB = 'pos_e2e'
const API_PORT = 8092
const WEB_PORT = 3010
const backend = resolve(process.env.BACKEND_DIR ?? '../be-pos')
const out = resolve('.e2e')
const web = `http://localhost:${WEB_PORT}`
const api = `http://127.0.0.1:${API_PORT}`
const password = 'sandi-e2e-12345'
const dbUrl = (user, pass) => `postgres://${user}:${pass}@127.0.0.1:5434/${DB}?sslmode=disable`
const windows = process.platform === 'win32'
const bin = (name) => resolve(out, windows ? `${name}.exe` : name)
const children = []

const run = (command, args, options = {}) => execFileSync(command, args, { stdio: 'inherit', ...options })
const psql = (sql) => run('docker', ['exec', 'pos-postgres-1', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qc', sql])

function start(command, args, env) {
  const child = spawn(command, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'inherit'] })
  children.push(child)
  return child
}

async function waitFor(url) {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      /* belum siap */
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`tidak siap: ${url}`)
}

// Mendaftarkan usaha lewat perintah operator dan mengembalikan kode tokonya.
function createBusiness(name, email, ownerUrl) {
  const result = spawnSync(bin('business'), ['create', '-name', name, '-email', email, '-username', 'pemilik', '-display-name', 'Pemilik'], {
    env: { ...process.env, DATABASE_URL: ownerUrl, NEW_PASSWORD: password },
    encoding: 'utf8',
  })
  const code = /Kode toko: ([A-Z0-9]{6})/.exec(result.stderr ?? '')?.[1]
  if (!code) throw new Error(`gagal membuat usaha: ${result.stderr ?? result.error}`)
  return code
}

async function seedUsers(code) {
  const call = async (path, body, session) => {
    const response = await fetch(`${api}/api/v1${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(session && { Cookie: session.cookie, 'X-CSRF-Token': session.csrf }) },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`)
    return response
  }
  const login = await call('/auth/login', { code, username: 'pemilik', password })
  const session = { cookie: login.headers.getSetCookie()[0].split(';')[0], csrf: (await login.json()).data.csrf_token }
  const roles = (await (await call('/roles', undefined, session)).json()).data
  for (const [username, code, name] of [['admin', 'ADMIN', 'Admin Toko'], ['kasir', 'CASHIER', 'Kasir Satu']]) {
    await call('/users', { username, display_name: name, password, role_ids: [roles.find((r) => r.code === code).id] }, session)
  }
  // Terminal dibuat lewat API; layar pengaturannya diuji tersendiri.
  await call('/registers', { code: 'K1', name: 'Kasir Depan' }, session)
}

async function main() {
  mkdirSync(out, { recursive: true })
  psql(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`)
  psql(`CREATE DATABASE ${DB} OWNER pos_owner`)
  for (const name of ['api', 'migrate', 'business']) run('go', ['build', '-o', bin(name), `./cmd/${name}`], { cwd: backend })
  const ownerUrl = dbUrl('pos_owner', process.env.POS_OWNER_PASSWORD ?? 'pos_owner')
  run(bin('migrate'), [], { env: { ...process.env, DATABASE_URL: ownerUrl } })
  const appUrl = dbUrl('pos_app', process.env.POS_APP_PASSWORD ?? 'pos_app')
  const code = createBusiness('Toko Uji', 'pemilik@toko-uji.test', ownerUrl)
  const codeB = createBusiness('Toko Sebelah', 'pemilik@toko-sebelah.test', ownerUrl)
  start(bin('api'), [], {
    DATABASE_URL: appUrl, HTTP_ADDR: `127.0.0.1:${API_PORT}`, APP_ENV: 'development', APP_ORIGIN: web,
    TRUSTED_PROXIES: '127.0.0.1', LOGIN_RATE_LIMIT: '1000',
  })
  await waitFor(`${api}/health/ready`)
  await seedUsers(code)

  run(process.execPath, ['node_modules/next/dist/bin/next', 'build'])
  start(process.execPath, ['server.mjs'], { NODE_ENV: 'production', PORT: String(WEB_PORT), API_URL: api })
  await waitFor(`${web}/health/ready`)

  run(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
    env: { ...process.env, E2E_WEB_URL: web, E2E_PASSWORD: password, E2E_CODE: code, E2E_CODE_B: codeB },
  })
}

try {
  await main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  for (const child of children) child.kill()
}
