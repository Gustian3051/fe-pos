import { expect, test } from '@playwright/test'
import { login, code } from './helpers'

for (const [user, home, hidden] of [
  ['pemilik', '/dashboard', null],
  ['admin', '/produk', 'Kasir'],
  ['kasir', '/kasir', 'Pengaturan'],
] as const) {
  test(`${user} masuk ke ${home}`, async ({ page }) => {
    await login(page, user)
    await expect(page).toHaveURL(new RegExp(`${home}$`))
    if (hidden) await expect(page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name: hidden })).toHaveCount(0)
  })
}

test('password salah menampilkan pesan server', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Kode toko').fill(code)
  await page.getByLabel('Username').fill('kasir')
  await page.getByLabel('Password').fill('salah-sekali-123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  // Next juga memasang role=alert untuk pengumuman rute.
  await expect(page.getByRole('alert').filter({ hasText: 'Kode toko, username atau password salah.' })).toBeVisible()
})

test('halaman tanpa izin ditolak dan keluar mengakhiri sesi', async ({ page }) => {
  await login(page, 'kasir')
  await page.goto('/pengaturan')
  await expect(page.getByText('Anda tidak punya izin')).toBeVisible()
  await page.getByRole('button', { name: 'Keluar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Ya, keluar' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/kasir')
  await expect(page).toHaveURL(/\/login$/)
})

test('sesi yang hilang mengembalikan ke login', async ({ page, context }) => {
  await login(page, 'kasir')
  // Halaman harus selesai memuat; jika tidak, jawaban 401 mengalihkan sebelum klik.
  await page.waitForLoadState('networkidle')
  await context.clearCookies()
  await page.getByRole('link', { name: 'Persediaan' }).click()
  await page.reload()
  await expect(page).toHaveURL(/\/login$/)
})

test('muat ulang tetap masuk dan menu HP bisa dibuka', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Kode toko').fill(code)
  await page.getByLabel('Username').fill('kasir')
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD ?? 'sandi-e2e-12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page).toHaveURL(/\/kasir$/)
  await page.reload()
  await page.getByRole('button', { name: 'Buka menu' }).click()
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Persediaan' })).toBeVisible()
})
