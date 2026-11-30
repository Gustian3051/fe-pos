import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

// Berjalan setelah catalog.spec.ts (urutan nama berkas) yang membuat produknya.
test.describe.configure({ mode: 'serial' })

async function openCoffee(page: Page) {
  await page.goto('/persediaan')
  await page.getByLabel('Cari stok').fill('Kopi Sachet A')
  await page.getByRole('link', { name: 'Kopi Sachet A' }).click()
  await expect(page.getByRole('heading', { name: 'Kopi Sachet A' })).toBeVisible()
}

const bucket = (page: Page, unit: string) => page.getByRole('table', { name: 'Kemasan fisik' }).getByRole('row').filter({ hasText: unit }).getByRole('cell').nth(1)

test('stok awal, buka kemasan, dan koreksi tanpa alasan ditolak', async ({ page }) => {
  await login(page, 'pemilik')
  await openCoffee(page)
  await page.getByRole('button', { name: 'Stok awal' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Satuan').selectOption({ label: 'Dus' })
  await dialog.getByLabel('Jumlah').fill('5')
  await dialog.getByLabel('Total harga beli (Rp)').fill('750.000')
  await dialog.getByRole('button', { name: 'Simpan stok awal' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('500 sct', { exact: true })).toBeVisible()
  await expect(bucket(page, 'Dus')).toHaveText('5')
  await expect(page.getByText('Rp750.000').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stok awal' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Buka kemasan' }).click()
  await dialog.getByLabel('Kemasan yang dibuka').selectOption({ label: 'Dus' })
  await dialog.getByLabel('Jumlah kemasan dibuka').fill('1')
  await dialog.getByLabel('Alasan').fill('display')
  await dialog.getByLabel('Kemasan benar-benar dibuka').check()
  await dialog.getByRole('button', { name: 'Simpan pembukaan' }).click()
  await expect(dialog).toBeHidden()
  await expect(bucket(page, 'Dus')).toHaveText('4')
  await expect(bucket(page, 'Renceng')).toHaveText('10')
  await expect(bucket(page, 'Sachet')).toHaveText('0')

  await page.getByRole('button', { name: 'Koreksi stok' }).click()
  await dialog.getByLabel('Jumlah').fill('1')
  await dialog.getByRole('button', { name: 'Simpan koreksi' }).click()
  await expect(dialog).toBeVisible() // alasan wajib diisi
  await dialog.getByRole('button', { name: 'Batal' }).click()
  await expect(bucket(page, 'Dus')).toHaveText('4')
})

test('kasir tidak melihat nilai modal', async ({ page }) => {
  await login(page, 'kasir')
  await openCoffee(page)
  await expect(page.getByText('500 sct', { exact: true })).toBeVisible()
  await expect(page.getByText(/Nilai persediaan|Rp750\.000/)).toHaveCount(0)
})
