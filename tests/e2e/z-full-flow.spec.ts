// T-226: owner setup → stok awal → pembelian → shift → scan dan multi-satuan →
// bayar → cetak → laporan → tutup, di ukuran HP dan laptop. Semua lewat layar.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login, password, code } from './helpers'

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `gulir samping di ${page.url()}`).toBe(true)

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

async function dialogSave(page: Page, button = 'Simpan') {
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: button }).click()
  await expect(dialog).toBeHidden()
}

for (const [label, viewport, suffix] of [
  ['laptop', { width: 1366, height: 768 }, 'L'],
  ['HP', { width: 390, height: 844 }, 'H'],
] as const) {
  test(`alur penuh di ${label}`, async ({ browser }) => {
    test.setTimeout(90_000)
    const product = `Teh Celup ${suffix}`
    const barcode = `899000${suffix === 'L' ? 1 : 2}`
    const username = `kasir.${suffix.toLowerCase()}`

    // ---- Owner menyiapkan toko
    const owner = await (await browser.newContext({ viewport })).newPage()
    await login(owner, 'pemilik').catch(async () => {
      // Di HP menu tersembunyi, jadi tunggu alamatnya saja.
      await expect(owner).toHaveURL(/\/dashboard$/)
    })
    await owner.goto('/pengaturan')
    await owner.getByRole('tab', { name: 'Terminal' }).click()
    await owner.getByRole('button', { name: 'Tambah terminal' }).click()
    await owner.getByRole('dialog').getByLabel('Kode').fill(`T-${suffix}`)
    await owner.getByRole('dialog').getByLabel('Nama terminal').fill(`Terminal ${suffix}`)
    await dialogSave(owner)
    await owner.getByRole('tab', { name: 'Pengguna' }).click()
    await owner.getByRole('button', { name: 'Tambah pengguna' }).click()
    const user = owner.getByRole('dialog')
    await user.getByLabel('Username').fill(username)
    await user.getByLabel('Password').fill(password)
    await user.getByLabel('Nama tampilan').fill(`Kasir ${suffix}`)
    await user.getByLabel('Kasir (CASHIER)').check()
    await dialogSave(owner)
    await noSideScroll(owner)

    await owner.goto('/produk/baru')
    await owner.getByLabel('SKU').fill(`TEH-${suffix}`)
    await owner.getByLabel('Nama produk').fill(product)
    await owner.getByLabel('Kategori').selectOption({ label: 'Sembako' })
    const row = (n: number) => owner.getByRole('group', { name: `Satuan ${n}`, exact: true })
    await row(1).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Pieces (pcs)' })
    await row(1).getByLabel('Harga jual').fill('1.000')
    await row(1).getByLabel('Barcode (satu per baris)').fill(barcode)
    await owner.getByRole('button', { name: 'Tambah satuan' }).click()
    await row(2).getByLabel('Satuan', { exact: true }).selectOption({ label: 'Dus (dus)' })
    await row(2).getByLabel('Berisi').fill('20')
    await row(2).getByLabel('Dari satuan').selectOption({ label: 'pcs' })
    await row(2).getByLabel('Harga jual').fill('18.000')
    await owner.getByRole('button', { name: 'Simpan produk' }).click()
    await expect(owner.getByRole('heading', { name: product })).toBeVisible()
    await noSideScroll(owner)

    await owner.getByRole('link', { name: 'Lihat stok' }).click()
    await owner.getByRole('button', { name: 'Stok awal' }).click()
    const opening = owner.getByRole('dialog')
    await opening.getByLabel('Satuan').selectOption({ label: 'Pieces' })
    await opening.getByLabel('Jumlah').fill('5')
    await opening.getByLabel('Total harga beli (Rp)').fill('3500')
    await dialogSave(owner, 'Simpan stok awal')

    await owner.goto('/pembelian')
    await owner.getByRole('tab', { name: 'Pembelian baru' }).click()
    await owner.getByRole('combobox', { name: 'Supplier', exact: true }).selectOption({ label: 'PT Sumber' })
    await owner.getByLabel('Cari barang yang dibeli').fill(product)
    await owner.getByRole('button', { name: `${product} — Dus` }).click()
    await owner.getByRole('group', { name: 'Barang 1' }).getByLabel('Total harga beli (Rp)').fill('14.000')
    const payment = owner.getByRole('group', { name: 'Pembayaran 1' })
    await payment.getByLabel('Nominal (Rp)').fill('14.000')
    await payment.getByLabel('Nomor referensi').fill('TRF-T226')
    await owner.getByRole('button', { name: 'Posting pembelian' }).click()
    await expect(owner.getByRole('heading', { name: /Pembelian PU-/ })).toBeVisible()

    // ---- Kasir berjualan
    const cashier = await (await browser.newContext({ viewport })).newPage()
    await cashier.goto('/login')
    await noSeriousViolations(cashier)
    await cashier.getByLabel('Kode toko').fill(code)
    await cashier.getByLabel('Username').fill(username)
    await cashier.getByLabel('Password').fill(password)
    await cashier.getByRole('button', { name: 'Masuk' }).click()
    await cashier.getByLabel('Terminal').selectOption({ label: `T-${suffix} — Terminal ${suffix}` })
    await cashier.getByLabel('Modal awal tunai (Rp)').fill('100.000')
    await cashier.getByRole('button', { name: 'Buka shift' }).click()

    const search = cashier.getByLabel('Cari atau scan')
    await search.fill(barcode)
    await search.press('Enter')
    await expect(cashier.getByText(`${product} (Pieces) masuk keranjang.`)).toBeVisible()
    await search.fill(product)
    await cashier.getByRole('list', { name: 'Daftar produk' }).getByRole('button', { name: new RegExp(product) }).click()
    await cashier.getByRole('dialog').getByRole('button', { name: /^Dus/ }).click()
    await noSideScroll(cashier)
    await noSeriousViolations(cashier)

    if (label === 'HP') await cashier.getByRole('button', { name: /^Keranjang 2/ }).click()
    await cashier.getByRole('button', { name: 'BAYAR' }).click()
    const pay = cashier.getByRole('dialog', { name: 'Pembayaran' })
    await expect(pay).toContainText('Rp19.000')
    await noSeriousViolations(cashier)
    await pay.getByLabel('Uang diterima (Rp)').fill('20.000')
    await pay.getByRole('button', { name: 'Selesaikan' }).click()
    await expect(cashier.getByRole('dialog')).toContainText('Rp1.000')
    await cashier.getByRole('link', { name: 'Lihat dan cetak struk' }).click()
    await expect(cashier.getByRole('article')).toContainText(product)
    await cashier.evaluate(() => {
      window.print = () => {
        document.body.dataset.printed = 'ya'
      }
    })
    await cashier.getByRole('button', { name: 'Cetak struk' }).click()
    await expect(cashier.locator('body')).toHaveAttribute('data-printed', 'ya')
    await noSideScroll(cashier)

    await cashier.goto('/shift')
    await cashier.getByRole('button', { name: 'Tutup shift' }).click()
    const close = cashier.getByRole('dialog')
    await close.getByLabel('Uang di laci hasil hitungan (Rp)').fill('119.000')
    await close.getByRole('button', { name: 'Tutup sekarang' }).click()
    await expect(cashier.getByRole('region', { name: 'Hasil tutup shift' })).toContainText('Rp0')
    await noSideScroll(cashier)

    // ---- Owner melihat hasilnya
    for (const path of ['/dashboard', '/laporan', '/shift', '/penjualan', '/persediaan', '/produk']) {
      await owner.goto(path)
      await expect(owner.getByRole('status', { name: /Memuat/ })).toHaveCount(0)
      await owner.waitForLoadState('networkidle')
      await noSideScroll(owner)
    }
    await owner.goto('/dashboard')
    await expect(owner.getByText('Laba kotor')).toBeVisible()
    await owner.goto('/laporan')
    const download = owner.waitForEvent('download')
    await owner.getByRole('link', { name: 'Unduh CSV' }).click()
    expect((await download).suggestedFilename()).toMatch(/\.csv$/)
  })
}
