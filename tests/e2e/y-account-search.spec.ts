// Berjalan setelah register.spec.ts (urutan nama berkas): memakai penjualannya.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login, password, code } from './helpers'

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test('mencari penjualan menurut nomor dan tanggal', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/penjualan')
  const numbers = page.getByRole('link', { name: /^SL-/ })
  await expect(numbers.nth(1)).toBeVisible()
  const oldest = (await numbers.last().textContent())!
  await page.getByLabel('Nomor struk').fill(oldest.slice(-3))
  await expect(numbers).toHaveCount(1)
  await expect(numbers).toHaveText(oldest)
  await page.getByLabel('Dari tanggal').fill('2030-01-01')
  await expect(page.getByText('Tidak ada penjualan yang cocok.')).toBeVisible()
  await noSeriousViolations(page)
})

async function changePassword(page: Page, current: string, next: string) {
  await page.getByRole('button', { name: 'Ganti password' }).click()
  const dialog = page.getByRole('dialog', { name: 'Ganti password' })
  await dialog.getByLabel('Password lama').fill(current)
  await dialog.getByLabel('Password baru', { exact: true }).fill(next)
  await dialog.getByLabel('Ulangi password baru').fill(next)
  await dialog.getByRole('button', { name: 'Simpan password' }).click()
}

test('ganti password mengeluarkan perangkat lain, bukan yang ini', async ({ page, browser, baseURL }) => {
  const next = 'sandi-ganti-98765'
  await login(page, 'admin')
  const elsewhere = await browser.newContext({ baseURL })
  const other = await elsewhere.newPage()
  await login(other, 'admin')

  await changePassword(page, 'salah-sekali-123', next)
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Password lama salah')
  await noSeriousViolations(page)
  await page.getByRole('dialog').getByRole('button', { name: 'Batal' }).click()

  await changePassword(page, password, next)
  await expect(page.getByText('Password diganti.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Menu utama' })).toBeVisible()
  await other.reload()
  await expect(other).toHaveURL(/\/login$/)
  await elsewhere.close()

  // Kembalikan agar tes lain tetap bisa masuk.
  await changePassword(page, next, password)
  await expect(page.getByText('Password diganti.')).toBeVisible()
})

test('di lebar HP dialog ganti password terbuka dari menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Kode toko').fill(code)
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.getByRole('button', { name: 'Buka menu' }).click()
  await changePassword(page, 'salah-sekali-123', 'sandi-ganti-98765')
  const dialog = page.getByRole('dialog', { name: 'Ganti password' })
  await expect(dialog.getByRole('alert')).toContainText('Password lama salah')
  await dialog.getByRole('button', { name: 'Batal' }).click()
  // Menu di bawahnya tetap terbuka dan bisa dipakai.
  await expect(page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Keluar' })).toBeVisible()
})
