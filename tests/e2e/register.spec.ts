import { expect, test, type Page } from '@playwright/test'
import { login, code } from './helpers'

// Berjalan terakhir (urutan nama berkas): memakai produk dan stok dari tes lain.
test.describe.configure({ mode: 'serial' })

async function openRegister(page: Page) {
  await login(page, 'kasir')
  await page.goto('/kasir')
  const search = page.getByLabel('Cari atau scan')
  const opening = page.getByLabel('Modal awal tunai (Rp)')
  await expect(search.or(opening)).toBeVisible()
  if (await opening.isVisible()) {
    await opening.fill('200000')
    await page.getByRole('button', { name: 'Buka shift' }).click()
  }
  await expect(search).toBeVisible()
}

const cart = (page: Page) => page.getByRole('region', { name: 'Keranjang' })

async function addUnit(page: Page, unit: string, times: number) {
  for (let i = 0; i < times; i++) {
    await page.getByRole('list', { name: 'Daftar produk' }).getByRole('button', { name: /Kopi Sachet A/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${unit}`) }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  }
}

// AT-05 dari layar: 1 dus, 2 renceng, 3 sachet dengan pembukaan kemasan.
test('jual banyak satuan dan hitung kembalian', async ({ page }) => {
  await openRegister(page)
  // Shift sisa tes sebelumnya sudah menutup dirinya; stok kopi 4 dus, 10 renceng.
  await addUnit(page, 'Dus', 1)
  await addUnit(page, 'Renceng', 2)
  await addUnit(page, 'Sachet', 3)
  await expect(cart(page)).toContainText('Rp207.000')
  await cart(page).getByRole('button', { name: 'BAYAR' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Buka 1 Renceng menjadi Sachet')
  await dialog.getByLabel('Uang diterima (Rp)').fill('210.000')
  await dialog.getByRole('button', { name: 'Selesaikan' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Konfirmasi pembukaan kemasan')
  await dialog.getByLabel('Kemasan dibuka sesuai rencana').check()
  await dialog.getByRole('button', { name: 'Selesaikan' }).click()
  await expect(page.getByRole('dialog')).toContainText('Kembalian')
  await expect(page.getByRole('dialog')).toContainText('Rp3.000')
  await page.getByRole('link', { name: 'Lihat dan cetak struk' }).click()
  const receipt = page.getByRole('article')
  await expect(receipt).toContainText('Rp207.000')
  await expect(receipt).toContainText('Kasir Satu')
  await page.evaluate(() => {
    ;(window as unknown as { printed: number }).printed = 0
    window.print = () => {
      ;(window as unknown as { printed: number }).printed++
    }
  })
  await page.getByRole('button', { name: 'Cetak struk' }).click()
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1)
})

test('scan barcode lalu keranjang bertahan setelah dimuat ulang', async ({ page }) => {
  await openRegister(page)
  const search = page.getByLabel('Cari atau scan')
  await search.fill('0012345678901')
  await search.press('Enter')
  await search.fill('0012345678901')
  await search.press('Enter')
  await expect(cart(page).getByLabel('Jumlah Kopi Sachet A Sachet')).toHaveValue('2')
  await page.reload()
  await expect(cart(page).getByLabel('Jumlah Kopi Sachet A Sachet')).toHaveValue('2')
  await cart(page).getByRole('button', { name: 'Kosongkan keranjang' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Ya, kosongkan' }).click()
  await expect(cart(page)).toContainText('Keranjang kosong')
})

test('respons hilang: periksa lagi tidak membuat penjualan kedua', async ({ page }) => {
  await openRegister(page)
  const sales = async () => (await (await page.request.get('/api/v1/sales?limit=100')).json()).data.length as number
  const before = await sales()
  await page.getByRole('list', { name: 'Daftar produk' }).getByRole('button', { name: /Mi Instan A/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Dus/ }).click()
  await cart(page).getByRole('button', { name: 'BAYAR' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Uang pas' }).click()

  // Server memproses, tetapi jawabannya tidak pernah sampai.
  await page.route('**/api/v1/sales', async (route) => {
    await route.fetch()
    await route.abort()
  })
  await dialog.getByRole('button', { name: 'Selesaikan' }).click()
  const pending = page.getByRole('region', { name: 'Transaksi belum pasti' })
  await expect(pending).toBeVisible()
  await expect(cart(page).getByRole('button', { name: 'BAYAR' })).toBeDisabled()
  await page.unroute('**/api/v1/sales')

  await page.reload()
  await expect(pending).toBeVisible()
  await pending.getByRole('button', { name: 'Periksa lagi' }).click()
  await expect(page.getByText(/tercatat sebagai SL-/)).toBeVisible()
  await expect(cart(page)).toContainText('Keranjang kosong')
  expect(await sales()).toBe(before + 1)
})

// Sesi habis saat memeriksa: catatannya tidak boleh hilang, dan setelah masuk
// lagi tetap hanya satu penjualan.
test('periksa lagi saat sesi habis tetap menyimpan catatan', async ({ page }) => {
  await openRegister(page)
  const sales = async () => (await (await page.request.get('/api/v1/sales?limit=100')).json()).data.length as number
  const before = await sales()
  await page.getByRole('list', { name: 'Daftar produk' }).getByRole('button', { name: /Mi Instan A/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Dus/ }).click()
  await cart(page).getByRole('button', { name: 'BAYAR' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Uang pas' }).click()
  await page.route('**/api/v1/sales', async (route) => {
    await route.fetch()
    await route.abort()
  })
  await page.getByRole('dialog').getByRole('button', { name: 'Selesaikan' }).click()
  const pending = page.getByRole('region', { name: 'Transaksi belum pasti' })
  await expect(pending).toBeVisible()
  await page.unroute('**/api/v1/sales')

  await page.context().clearCookies()
  await pending.getByRole('button', { name: 'Periksa lagi' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await openRegister(page)
  await expect(cart(page).getByRole('button', { name: 'BAYAR' })).toBeDisabled()
  await pending.getByRole('button', { name: 'Periksa lagi' }).click()
  await expect(page.getByText(/tercatat sebagai SL-/)).toBeVisible()
  expect(await sales()).toBe(before + 1)
})

test('di lebar HP keranjang menjadi tombol bawah tanpa gulir samping', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Kode toko').fill(code)
  await page.getByLabel('Username').fill('kasir')
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD ?? 'sandi-e2e-12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByLabel('Cari atau scan')).toBeVisible()
  await page.getByRole('button', { name: /^Keranjang 0/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Keranjang kosong')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
