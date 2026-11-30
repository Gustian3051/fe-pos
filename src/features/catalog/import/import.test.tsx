import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { api } from '@/lib/api/client'
import { renderWithSession } from '@/test/render'
import { ImportProducts } from './ImportProducts'

const clean = {
  products: 2, units: 4, new_units: [{ name: 'karung', dimension: 'MASS' }], new_categories: ['Minuman'], new_brands: [],
  stock_rows: 3, stock_value_rp: '780000', error_count: 0, errors: [], warnings: [{ row: 3, column: 'barcode', message: 'tersimpan sebagai angka' }],
}
const broken = { ...clean, error_count: 1, errors: [{ row: 7, column: 'harga jual', message: 'harus rupiah bulat' }], warnings: [] }
const file = new File(['PK'], 'barang.xlsx')

// Berkas dikirim sebagai FormData, jadi tiruan fetch tidak mengurai body.
function server(reply: (url: string) => { status?: number; data?: unknown; error?: unknown }) {
  const calls: { url: string; init: RequestInit }[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init })
    const { status = 200, ...payload } = reply(url)
    return new Response(JSON.stringify(payload), { status })
  }))
  return calls
}

const open = () => renderWithSession(<ImportProducts />, ['catalog.write', 'pricing.write'])
const pick = async (name = file) => userEvent.upload(screen.getByLabelText('Berkas Excel (.xlsx)'), name)
const importButton = () => screen.getByRole('button', { name: 'Impor' })

it('FormData dikirim tanpa Content-Type JSON', async () => {
  const calls = server(() => ({ data: {} }))
  const body = new FormData()
  body.append('file', file)
  await api('POST', '/products/import/check', { body })
  expect(calls[0].init.body).toBe(body)
  expect(new Headers(calls[0].init.headers).has('Content-Type')).toBe(false)
})

it('Impor baru aktif setelah diperiksa tanpa kesalahan', async () => {
  const calls = server((url) => ({ data: clean, ...(url.endsWith('/import') && { status: 201 }) }))
  open()
  expect(screen.getByRole('link', { name: 'Unduh template' })).toHaveAttribute('href', '/api/v1/products/import/template')
  expect(importButton()).toBeDisabled()
  await pick()
  expect(importButton()).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Periksa' }))
  expect(await screen.findByText(/2 barang, 4 satuan/)).toBeVisible()
  expect(screen.getByText(/karung \(berat\)/)).toBeVisible()
  expect(screen.getByText(/Minuman/)).toBeVisible()
  expect(screen.getByText(/Baris 3, barcode/)).toBeVisible()
  expect(screen.getByText(/Rp780\.000/)).toBeVisible()
  await userEvent.click(importButton())
  expect(await screen.findByRole('status')).toHaveTextContent('2 barang berhasil diimpor')
  expect(calls.map((c) => c.url)).toEqual(['/api/v1/products/import/check', '/api/v1/products/import'])
  expect(importButton()).toBeDisabled()
})

it('kesalahan tampil dengan nomor baris dan Impor tetap nonaktif', async () => {
  server(() => ({ data: broken }))
  open()
  await pick()
  await userEvent.click(screen.getByRole('button', { name: 'Periksa' }))
  expect(await screen.findByText(/Baris 7, harga jual: harus rupiah bulat/)).toBeVisible()
  expect(importButton()).toBeDisabled()
})

it('mengganti berkas membuang pratinjau lama', async () => {
  server(() => ({ data: clean }))
  open()
  await pick()
  await userEvent.click(screen.getByRole('button', { name: 'Periksa' }))
  await waitFor(() => expect(importButton()).toBeEnabled())
  await pick(new File(['PK2'], 'lain.xlsx'))
  expect(screen.queryByText(/2 barang, 4 satuan/)).toBeNull()
  expect(importButton()).toBeDisabled()
})

it('jawaban hilang: diminta memeriksa daftar produk', async () => {
  server((url) => (url.endsWith('/check') ? { data: clean } : { status: 500 }))
  open()
  await pick()
  await userEvent.click(screen.getByRole('button', { name: 'Periksa' }))
  await waitFor(() => expect(importButton()).toBeEnabled())
  await userEvent.click(importButton())
  expect(await screen.findByRole('alert')).toHaveTextContent('Periksa daftar produk')
  expect(importButton()).toBeDisabled()
})
