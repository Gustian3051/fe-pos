// Temuan review independen; setiap tes menggambarkan kerugian yang dicegah.
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { AdjustmentDialog } from '@/features/inventory/commands'
import { formFromProduct, toConfigRequest } from '@/features/catalog/products/model'
import { cartFor, resetCartCache } from '@/features/pos/cart'
import { PaymentDialog } from '@/features/pos/PaymentDialog'
import { createScanQueue } from '@/features/pos/scan'
import type { Balance, Product, Quote } from '@/lib/api/types'
import { parseQtyInput } from '@/lib/money'
import { listPending, resend, submit } from '@/lib/pending'
import { PendingBanner } from '@/lib/pending/PendingBanner'
import { mockApi, renderWithSession } from './render'

afterEach(() => {
  vi.unstubAllGlobals()
  resetCartCache()
})

const line = { productId: 'p', productUnitId: 'dus', name: 'Kopi', unit: 'dus', qty: '1', step: '1', priceRp: '165000' }
const input = { userId: 'u1', kind: 'sale' as const, path: '/sales', body: { a: 1 }, label: 'Penjualan Rp165.000' }

async function leavePending() {
  mockApi(() => ({ status: 503, error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'x' } }))
  await submit(input).catch(() => {})
  return listPending('u1')[0]
}

const reply = (status: number, code: string, message = 'pesan server') => mockApi(() => ({ status, error: { code, message, request_id: 'r9' } }))

describe('1. kirim ulang tidak membuang catatan bila jawabannya bukan tentang transaksinya', () => {
  it.each([
    [401, 'UNAUTHENTICATED'],
    [403, 'CSRF_INVALID'],
    [403, 'FORBIDDEN'],
    [429, 'RATE_LIMITED'],
    [409, 'IDEMPOTENCY_CONFLICT'],
  ])('%i %s tetap disimpan', async (status, code) => {
    const op = await leavePending()
    reply(status, code)
    await resend(op).catch(() => {})
    expect(listPending('u1')).toHaveLength(1)
  })

  it('penolakan bisnis (409) berarti tidak tercatat dan boleh dibuang', async () => {
    const op = await leavePending()
    reply(409, 'INVENTORY_CHANGED')
    await resend(op).catch(() => {})
    expect(listPending('u1')).toHaveLength(0)
  })
})

describe('2, 5, 7. spanduk menyatakan hasilnya', () => {
  it('ditolak: dikatakan TIDAK tercatat beserta alasan, dan keranjang tetap ada', async () => {
    cartFor('u1').getState().add(line)
    await leavePending()
    reply(409, 'INVENTORY_CHANGED', 'Stok sudah berubah.')
    renderWithSession(<PendingBanner />, ['sales.post'])
    expect(await screen.findByText(/dicatat sekarang/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Periksa lagi' }))
    expect(await screen.findByText(/TIDAK tercatat/)).toHaveTextContent('Stok sudah berubah.')
    expect(cartFor('u1').getState().lines).toHaveLength(1)
  })

  it('pembelian yang tercatat juga diumumkan', async () => {
    mockApi(() => ({ status: 503, error: { code: 'X', message: 'x' } }))
    await submit({ ...input, kind: 'purchase', path: '/purchases', label: 'Pembelian Rp100' }).catch(() => {})
    mockApi(() => ({ status: 201, data: { id: 'p1', number: 'PU-000009' } }))
    renderWithSession(<PendingBanner />, ['purchasing.post'])
    await userEvent.click(await screen.findByRole('button', { name: 'Periksa lagi' }))
    expect(await screen.findByText(/Pembelian Rp100.*tercatat/)).toBeInTheDocument()
  })

  it.each([
    ['Sudah ada di riwayat: kosongkan keranjang', 0],
    ['Tidak ada di riwayat: simpan keranjang', 1],
  ])('membuang penjualan meminta pilihan: %s', async (choice, left) => {
    cartFor('u1').getState().add(line)
    await leavePending()
    renderWithSession(<PendingBanner />, ['sales.post'])
    expect(await screen.findByRole('button', { name: choice })).toBeDisabled()
    await userEvent.click(screen.getByLabelText('Saya sudah memeriksa riwayat'))
    await userEvent.click(screen.getByRole('button', { name: choice }))
    expect(listPending('u1')).toHaveLength(0)
    expect(cartFor('u1').getState().lines).toHaveLength(left)
  })
})

describe('3. angka dari server tidak berubah seribu kali saat disimpan', () => {
  it('"0.250" yang diketik adalah seperempat', () => {
    expect(parseQtyInput('0.250')).toBe('0.25')
    expect(parseQtyInput('0.001')).toBe('0.001')
    expect(parseQtyInput('1.000')).toBe('1000')
  })

  it('menyimpan ulang konfigurasi mempertahankan faktor, step dan minimum', () => {
    const unit = (id: string, factor: string, step: string) => ({
      id: `pu-${id}`, unit_id: id, factor, quantity_step: step, selling_price_rp: '10', is_sellable: true, is_purchasable: true,
      is_active: true, restricted_packaging_code: null, barcodes: [],
    })
    const product = {
      base_unit_id: 'kg', inventory_mode: 'POOL', units: [unit('kg', '1', '0.001'), unit('g', '0.001', '1.125')],
      packaging_edges: [], sku: 'B', name: 'Beras', category_id: 'c', brand_id: null, minimum_base_qty: '0.125', is_active: true,
    } as unknown as Product
    const form = formFromProduct(product)
    expect(parseQtyInput(form.minimum)).toBe('0.125')
    const body = toConfigRequest(form, { pricing: true, compliance: false, restricted: false }, product)
    expect(body.units.map((u) => [u.factor, u.quantity_step])).toEqual([['1', '0.001'], ['0.001', '1.125']])
  })
})

const quote = {
  items: [{ product_unit_id: 'dus', quantity: '1', factor: '100', base_qty: '100', unit_price_rp: '165000', price_version: '1', line_total_rp: '165000', inventory_version: '2' }],
  unpack_plan: [], total_rp: '165000', requires_eligibility_confirmation: false, policy_version: '1',
} as Quote

function payment(stillCurrent?: () => boolean) {
  const calls = mockApi((_m, url) => (url.endsWith('/sales/quote') ? { data: quote } : { status: 201, data: { id: 's', number: 'SL-1', total_rp: '165000', payments: [] } }))
  renderWithSession(<PaymentDialog sessionId="s1" lines={[line]} stillCurrent={stillCurrent} onClose={() => {}} onSold={() => {}} onDeferred={() => {}} />, ['sales.post'])
  const sales = () => calls.filter((c) => c.url === '/api/v1/sales').length
  return { sales }
}

describe('4 dan 6. tidak menjual tanpa disengaja', () => {
  it('keranjang yang sudah berubah di tab lain tidak dikirim', async () => {
    const { sales } = payment(() => false)
    await userEvent.type(await screen.findByLabelText('Uang diterima (Rp)'), '200000{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Keranjang berubah')
    expect(sales()).toBe(0)
  })

  it('transaksi belum pasti dari tab lain mencegah penjualan baru', async () => {
    const { sales } = payment()
    const field = await screen.findByLabelText('Uang diterima (Rp)')
    await leavePending()
    const again = payment
    void again
    await userEvent.type(field, '200000{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('belum pasti')
    expect(sales()).toBe(0)
  })

  it('barcode yang terscan ke kolom uang tidak menyelesaikan penjualan', async () => {
    const { sales } = payment()
    const field = await screen.findByLabelText('Uang diterima (Rp)')
    await userEvent.type(field, '8991234567890{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('tidak wajar')
    expect(sales()).toBe(0)
    await userEvent.click(screen.getByLabelText(/Uang diterima memang benar/))
    await userEvent.click(screen.getByRole('button', { name: 'Selesaikan' }))
    await waitFor(() => expect(sales()).toBe(1))
  })

  it('keranjang di tab ini mengikuti perubahan tab lain', () => {
    const cart = cartFor('u1')
    cart.getState().add(line)
    act(() => {
      localStorage.setItem('pos.cart.u1', '[]')
      window.dispatchEvent(new StorageEvent('storage', { key: 'pos.cart.u1' }))
    })
    expect(cart.getState().lines).toHaveLength(0)
  })
})

it('minor 1: antrean scan melaporkan masih bekerja', async () => {
  const states: number[] = []
  let release = () => {}
  const scan = createScanQueue(() => new Promise((resolve) => { release = () => resolve(line) }), () => {}, () => {}, (n) => states.push(n))
  scan('A')
  expect(states).toEqual([1])
  await Promise.resolve()
  release()
  await vi.waitFor(() => expect(states).toEqual([1, 0]))
})

it('minor 4: koreksi stok memakai satuan aktif yang tampil', async () => {
  const calls = mockApi(() => ({ status: 201, data: { id: 'x' } }))
  const product = {
    id: 'p1', name: 'Kopi', packaging_edges: [],
    units: [{ id: 'mati', unit_name: 'sct', is_active: false }, { id: 'hidup', unit_name: 'dus', is_active: true }],
  } as unknown as Product
  renderWithSession(<AdjustmentDialog product={product} balance={{ version: '2' } as Balance} onClose={() => {}} />, ['inventory.adjust'])
  await userEvent.type(screen.getByLabelText('Jumlah'), '1')
  await userEvent.type(screen.getByLabelText('Alasan'), 'rusak')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan koreksi' }))
  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0].body.items[0].product_unit_id).toBe('hidup')
})
