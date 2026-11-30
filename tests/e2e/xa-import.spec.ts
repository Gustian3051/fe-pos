// Impor dari Excel: unduh template, periksa, impor, barang muncul di stok.
// Fixture dibuat dengan pustaka yang sama dengan backend (satu barang, dua satuan).
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test('impor barang dan stok awal dari Excel', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/produk')
  await page.getByRole('link', { name: 'Impor dari Excel' }).click()

  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Unduh template' }).click()
  expect((await download).suggestedFilename()).toBe('template-produk.xlsx')

  const file = page.getByLabel('Berkas Excel (.xlsx)')
  await file.setInputFiles('tests/e2e/fixtures/impor.xlsx')
  await page.getByRole('button', { name: 'Periksa' }).click()
  await expect(page.getByText(/1 barang, 2 satuan, 2 baris stok awal senilai Rp180\.000/)).toBeVisible()
  await noSeriousViolations(page)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.getByRole('button', { name: 'Impor', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('1 barang berhasil diimpor')
  await page.setViewportSize({ width: 1366, height: 768 })

  await page.goto('/persediaan')
  await page.getByLabel(/Cari/).fill('Sabun Impor')
  await expect(page.getByText('60 pcs')).toBeVisible()

  // Berkas yang sama sekali lagi: ditolak, bukan digandakan.
  await page.goto('/produk/impor')
  await page.getByLabel('Berkas Excel (.xlsx)').setInputFiles('tests/e2e/fixtures/impor.xlsx')
  await page.getByRole('button', { name: 'Periksa' }).click()
  await expect(page.getByText(/SKU "IMP-1" sudah ada di toko/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Impor', exact: true })).toBeDisabled()
})
