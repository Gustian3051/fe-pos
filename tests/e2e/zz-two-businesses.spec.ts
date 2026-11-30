// Dua usaha pada server yang sama: pemilik B tidak boleh melihat apa pun milik A,
// juga bila ia tahu alamat rinciannya. Berjalan terakhir, memakai data usaha A.
import { expect, test } from '@playwright/test'
import { codeB, login } from './helpers'

test('usaha lain tidak melihat produk dan penjualan', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  await login(a, 'pemilik')
  const first = async (path: string) => (await (await a.request.get(`/api/v1${path}`)).json()).data[0]
  const product = await first('/products?limit=1')
  const sale = await first('/sales?limit=1')
  expect(product?.id, 'usaha A harus sudah punya produk').toBeTruthy()
  expect(sale?.id, 'usaha A harus sudah punya penjualan').toBeTruthy()
  // Kontrol positif: pemiliknya sendiri melihat rincian itu.
  await a.goto(`/penjualan/${sale.id}`)
  await expect(a.getByText(sale.number).first()).toBeVisible()

  const b = await (await browser.newContext()).newPage()
  await login(b, 'pemilik', codeB)
  await expect(b.getByText('Toko Sebelah').first()).toBeVisible()
  for (const path of ['/products?limit=100', '/sales?limit=100']) {
    expect((await (await b.request.get(`/api/v1${path}`)).json()).data).toEqual([])
  }
  await b.goto('/produk')
  await expect(b.getByRole('status', { name: /Memuat/ })).toHaveCount(0)
  await expect(b.getByText(product.name)).toHaveCount(0)

  await b.goto(`/penjualan/${sale.id}`)
  await expect(b.getByRole('alert').first()).toBeVisible()
  await expect(b.getByText(sale.number)).toHaveCount(0)
  await b.goto(`/produk/${product.id}`)
  await expect(b.getByRole('alert').first()).toBeVisible()
  await expect(b.getByText(product.name)).toHaveCount(0)
})
