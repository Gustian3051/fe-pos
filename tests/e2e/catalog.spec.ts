import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

test.describe.configure({ mode: 'serial' })

async function addMaster(page: Page, tab: string, noun: string, fields: Record<string, string>) {
  await page.getByRole('tab', { name: tab }).click()
  await page.getByRole('button', { name: `Tambah ${noun}` }).click()
  const dialog = page.getByRole('dialog')
  for (const [label, value] of Object.entries(fields)) {
    const input = dialog.getByLabel(label, { exact: true })
    if (label === 'Jenis') await input.selectOption({ label: value })
    else await input.fill(value)
  }
  await dialog.getByRole('button', { name: 'Simpan' }).click()
  await expect(dialog).toBeHidden()
}

const row = (page: Page, n: number) => page.getByRole('group', { name: `Satuan ${n}`, exact: true })

async function startProduct(page: Page, sku: string, name: string) {
  await page.goto('/produk/baru')
  await page.getByLabel('SKU').fill(sku)
  await page.getByLabel('Nama produk').fill(name)
  await page.getByLabel('Kategori').selectOption({ label: 'Sembako' })
}

async function saved(page: Page, name: string) {
  await page.getByRole('button', { name: 'Simpan produk' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

test('menyiapkan data induk', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/produk/master')
  await addMaster(page, 'Kategori', 'kategori', { Nama: 'Sembako' })
  for (const [name, symbol, dimension] of [
    ['Sachet', 'sct', 'Jumlah (buah)'], ['Renceng', 'rcg', 'Jumlah (buah)'], ['Dus', 'dus', 'Jumlah (buah)'],
    ['Pieces', 'pcs', 'Jumlah (buah)'], ['Gram', 'g', 'Berat'], ['Kilogram', 'kg', 'Berat'],
  ]) {
    await addMaster(page, 'Satuan', 'satuan', { Nama: name, Simbol: symbol, Jenis: dimension })
  }
})

// T-126: kopi, mi dan beras curah dibuat lewat layar.
test('membuat kopi bertingkat', async ({ page }) => {
  await login(page, 'pemilik')
  await startProduct(page, 'KOPI-A', 'Kopi Sachet A')
  await row(page, 1).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Sachet (sct)' })
  await row(page, 1).getByLabel('Harga jual').fill('2.000')
  await row(page, 1).getByLabel('Barcode (satu per baris)').fill('0012345678901')
  for (const [n, unit, count, of, price] of [[2, 'Renceng (rcg)', '10', 'sct', '18.000'], [3, 'Dus (dus)', '10', 'rcg', '165.000']] as const) {
    await page.getByRole('button', { name: 'Tambah satuan' }).click()
    await row(page, n).getByLabel('Satuan', { exact: true }).selectOption({ label: unit })
    await row(page, n).getByLabel('Berisi').fill(count)
    await row(page, n).getByLabel('Dari satuan').selectOption({ label: of })
    await row(page, n).getByLabel('Harga jual').fill(price)
  }
  await expect(page.getByText('1 dus = 10 rcg = 100 sct')).toBeVisible()
  await saved(page, 'Kopi Sachet A')
  await expect(page.getByText('Rp165.000')).toBeVisible()
})

test('membuat mi dan beras curah', async ({ page }) => {
  await login(page, 'pemilik')
  await startProduct(page, 'MI-A', 'Mi Instan A')
  await row(page, 1).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Pieces (pcs)' })
  await row(page, 1).getByLabel('Harga jual').fill('3.500')
  await page.getByRole('button', { name: 'Tambah satuan' }).click()
  await row(page, 2).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Dus (dus)' })
  await row(page, 2).getByLabel('Berisi').fill('40')
  await row(page, 2).getByLabel('Dari satuan').selectOption({ label: 'pcs' })
  await row(page, 2).getByLabel('Harga jual').fill('125.000')
  await saved(page, 'Mi Instan A')

  await startProduct(page, 'BERAS', 'Beras Curah')
  await page.getByLabel('Cara menyimpan stok').selectOption('POOL')
  await row(page, 1).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Gram (g)' })
  await row(page, 1).getByLabel('Harga jual').fill('15')
  await page.getByRole('button', { name: 'Tambah satuan' }).click()
  await row(page, 2).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Kilogram (kg)' })
  await row(page, 2).getByLabel('Faktor ke satuan dasar').fill('1.000')
  await row(page, 2).getByLabel('Kelipatan jual (step)').fill('0,25')
  await row(page, 2).getByLabel('Harga jual').fill('15.000')
  await saved(page, 'Beras Curah')
})

test('barcode ganda ditolak dengan pesan', async ({ page }) => {
  await login(page, 'pemilik')
  await page.goto('/produk')
  await page.getByLabel('Cari produk').fill('mi instan')
  await page.getByRole('link', { name: 'Mi Instan A' }).click()
  await page.getByLabel('Barcode baru Pieces').fill('0012345678901')
  await page.getByRole('region', { name: 'Satuan Pieces' }).getByRole('button', { name: 'Tambah' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Barcode sudah dipakai.' })).toBeVisible()
})
