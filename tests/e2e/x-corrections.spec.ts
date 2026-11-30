// Berjalan setelah register.spec.ts: memakai penjualan dan shift kasir yang
// masih terbuka. Alur: kas keluar → retur → pembelian dikoreksi dan diretur →
// laporan → tutup shift cocok.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

test.describe.configure({ mode: 'serial' })

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

test('catat biaya dari laci', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/shift')
  const drawer = page.getByRole('region', { name: 'Kas laci' })
  await drawer.getByRole('button', { name: 'Catat kas' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Jumlah (Rp)').fill('5.000')
  await dialog.getByLabel('Keterangan').fill('galon e2e')
  await dialog.getByRole('button', { name: 'Simpan' }).click()
  await expect(drawer.getByText(/galon e2e/)).toBeVisible()
  await noSeriousViolations(page)
})

test('retur satu barang tunai lalu cetak buktinya', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/penjualan')
  await page.getByRole('link', { name: /^SL-/ }).first().click()
  await page.getByRole('button', { name: 'Retur', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/^Layak jual: /).first().fill('1')
  await expect(dialog.locator('strong')).toHaveText(/^Rp/)
  await dialog.getByLabel('Alasan retur').fill('pembeli batal')
  await noSeriousViolations(page)
  await dialog.getByRole('button', { name: 'Proses retur' }).click()
  await expect(page.getByText(/Bukti retur SR-/)).toBeVisible()
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printed = document.body.classList.contains('print-slip') ? 'bukti' : 'salah'
    }
  })
  await page.getByRole('button', { name: /^Cetak bukti SR-/ }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'bukti')

  await page.setViewportSize({ width: 390, height: 844 })
  await noSideScroll(page)
})

test('pembelian baru dikoreksi harganya lalu diretur ke supplier', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/pembelian')
  await page.getByRole('tab', { name: 'Pembelian baru' }).click()
  await page.getByRole('combobox', { name: 'Supplier', exact: true }).selectOption({ label: 'PT Sumber' })
  await page.getByLabel('Cari barang yang dibeli').fill('Mi Instan A')
  await page.getByRole('button', { name: 'Mi Instan A — Dus' }).click()
  await page.getByRole('group', { name: 'Barang 1' }).getByLabel('Total harga beli (Rp)').fill('10.000')
  const payment = page.getByRole('group', { name: 'Pembayaran 1' })
  await payment.getByLabel('Nominal (Rp)').fill('10.000')
  await payment.getByLabel('Nomor referensi').fill('TRF-X')
  await page.getByRole('button', { name: 'Posting pembelian' }).click()
  await expect(page.getByRole('heading', { name: /Pembelian PU-/ })).toBeVisible()

  await page.getByRole('button', { name: 'Koreksi harga' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/^Total harga yang benar: /).fill('100.000')
  await expect(dialog.getByText(/Selisih: harga naik Rp90\.000/)).toBeVisible()
  await dialog.getByLabel('Alasan koreksi').fill('salah ketik')
  await noSeriousViolations(page)
  await dialog.getByRole('button', { name: 'Simpan koreksi' }).click()
  await expect(page.getByText(/PC-\d+ · koreksi harga/)).toBeVisible()

  await page.getByRole('button', { name: 'Retur ke supplier' }).click()
  await dialog.getByLabel(/^Jumlah diretur: /).fill('1')
  await expect(dialog.locator('strong')).toHaveText('Rp100.000')
  await dialog.getByLabel('Alasan retur').fill('rusak')
  await dialog.getByRole('button', { name: 'Proses retur' }).click()
  await expect(page.getByText(/PR-\d+ · retur · uang kembali Rp100\.000/)).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await noSideScroll(page)
})

test('laporan memuat retur dan biaya, dan shift tertutup tanpa selisih', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/laporan')
  await expect(page.getByText('Retur', { exact: true }).first()).toBeVisible()
  await page.getByRole('tab', { name: 'Laba kotor' }).click()
  await expect(page.getByText('Laba setelah biaya', { exact: true })).toBeVisible()
  await expect(page.getByText('Biaya dari laci', { exact: true })).toBeVisible()
  await noSeriousViolations(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await noSideScroll(page)
  await page.setViewportSize({ width: 1366, height: 768 })

  const open = (await (await page.request.get('/api/v1/cashier/sessions/open')).json()).data as { id: string }[]
  const shift = (await (await page.request.get(`/api/v1/cashier/sessions/${open[0].id}`)).json()).data as { expected_cash_rp: string }
  await page.goto('/shift')
  await page.getByRole('button', { name: 'Tutup darurat' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Uang di laci hasil hitungan (Rp)').fill(shift.expected_cash_rp)
  await dialog.getByLabel('Alasan menutup shift orang lain').fill('selesai e2e')
  await dialog.getByRole('button', { name: 'Tutup sekarang' }).click()
  await expect(page.getByRole('region', { name: 'Hasil tutup shift' })).toContainText('Rp0')
})
