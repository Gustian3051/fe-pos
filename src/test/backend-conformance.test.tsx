// Perilaku yang harus mengikuti backend (be-pos).
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { homePath } from '@/features/auth/access'
import { toConfigRequest, formFromProduct } from '@/features/catalog/products/model'
import { splitRefund } from '@/components/form/SplitRefund'
import { PaymentDialog } from '@/features/pos/PaymentDialog'
import { PurchaseDetail } from '@/features/purchasing/History'
import { toPurchaseRequest } from '@/features/purchasing/model'
import { api, ApiError, UnknownOutcomeError } from '@/lib/api/client'
import type { Product } from '@/lib/api/types'
import { mockApi, renderWithSession } from './render'

afterEach(() => vi.unstubAllGlobals())

const reply = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })))

describe('gangguan server', () => {
  const unavailable = { error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'Layanan sibuk.', request_id: 'r9' } }

  it.each([['GET', '/products'], ['POST', '/sales/quote'], ['POST', '/sales/s1/returns/preview']])(
    '%s %s tidak mengubah data, jadi pesan server yang ditampilkan',
    async (method, path) => {
      reply(503, unavailable)
      const error = await api(method, path, method === 'GET' ? {} : { body: {} }).catch((e) => e)
      expect(error).toBeInstanceOf(ApiError)
      expect(error).toMatchObject({ message: 'Layanan sibuk.', requestId: 'r9' })
    },
  )

  it('penulisan tetap dianggap belum pasti', async () => {
    reply(503, unavailable)
    await expect(api('POST', '/sales', { body: {}, idempotencyKey: 'k' })).rejects.toBeInstanceOf(UnknownOutcomeError)
  })
})

describe('halaman awal', () => {
  it('role retur atau kas diarahkan ke menu yang boleh dibuka', () => {
    expect(homePath(['sales.return', 'sales.read.all'])).toBe('/penjualan')
    expect(homePath(['cash.record'])).toBe('/shift')
  })
})

describe('konfigurasi satuan', () => {
  const product = {
    sku: 'R1', name: 'Rokok', category_id: 'c1', brand_id: null, inventory_mode: 'PACKAGED', base_unit_id: 'bungkus', minimum_base_qty: '0',
    is_active: true, packaging_edges: [],
    units: [{ id: 'pu1', unit_id: 'bungkus', factor: '1', quantity_step: '1', selling_price_rp: '1000', is_sellable: false, is_purchasable: true, is_active: true, restricted_packaging_code: 'PACK' }],
  } as unknown as Product
  const can = { pricing: true, compliance: true, restricted: true }

  it('kode kemasan yang dikosongkan dikirim sebagai string kosong', () => {
    const form = formFromProduct(product)
    form.rows[0].code = ''
    expect(toConfigRequest(form, can, product).units[0].restricted_packaging_code).toBe('')
  })
})

describe('pembelian', () => {
  it('baris pembayaran tanpa nominal tidak dikirim', () => {
    const body = toPurchaseRequest(
      {
        supplierId: 's1', invoice: '',
        lines: [{ productId: 'p1', productName: 'Mi', unitId: 'u1', unitName: 'dus', quantity: '1', cost: '1000' }],
        payments: [{ method: 'TRANSFER', amount: '1000', source: '', reference: 'x' }, { method: 'CASH', amount: '', source: 'EXTERNAL', reference: '' }],
      },
      { p1: '1' },
      null,
    )
    expect(body.payments).toHaveLength(1)
  })

  it('retur bisa dilanjutkan setelah perhitungan server berubah', async () => {
    let refund = '15000'
    const purchase = {
      id: 'p1', number: 'PU-000001', supplier_name: 'PT Sumber', supplier_invoice: null, total_rp: '75000', posted_at: '2026-11-29T03:00:00Z',
      items: [{ id: 'l1', product_name: 'Kopi', unit_name: 'Dus', quantity: '5', base_qty: '500', acquisition_cost_rp: '75000', returned_qty: '0', effective_cost_rp: '75000' }],
      payments: [], returns: [], corrections: [],
    }
    const calls = mockApi((method, url) => {
      if (url.endsWith('/returns/preview')) return { data: { refund_rp: refund } }
      if (method === 'POST') return { status: 201, data: {} }
      return { data: purchase }
    })
    renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read', 'purchasing.correct'])
    await userEvent.click(await screen.findByRole('button', { name: 'Retur ke supplier' }))
    await userEvent.type(screen.getByLabelText('Jumlah diretur: Kopi (Dus)'), '1')
    await screen.findByText('Rp15.000', { selector: 'strong' })
    await userEvent.type(screen.getByLabelText('Alasan retur'), 'rusak')
    refund = '14000'
    await userEvent.click(screen.getByRole('button', { name: 'Proses retur' }))
    expect(await screen.findByText('Rp14.000', { selector: 'strong' })).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Proses retur' }))
    await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/purchases/p1/returns')).toBe(true))
  })
})

describe('pengembalian dibagi', () => {
  const cash = { method: 'CASH', reference: '' }

  it('cara utama menerima sisanya', () => {
    expect(splitRefund('15000', cash, [{ method: 'QRIS', amount: '5.000', reference: 'q1' }])).toEqual([
      { method: 'CASH', reference: '', amount: '10000' },
      { method: 'QRIS', reference: 'q1', amount: '5000' },
    ])
    expect(splitRefund('0', cash, [])).toEqual([])
  })

  it('menolak kelebihan dan referensi kosong', () => {
    expect(() => splitRefund('1000', cash, [{ method: 'QRIS', amount: '2000', reference: 'q' }])).toThrow('melebihi')
    expect(() => splitRefund('1000', cash, [{ method: 'QRIS', amount: '500', reference: ' ' }])).toThrow('referensi')
  })
})

describe('pembayaran penjualan', () => {
  const lines = [{ productId: 'p1', productUnitId: 'sachet', name: 'Kopi', unit: 'Sachet', qty: '1', step: '1', priceRp: '2000' }]
  const quote = {
    items: [{ product_unit_id: 'sachet', quantity: '1', unit_price_rp: '2500', price_version: '2', inventory_version: '1' }],
    unpack_plan: [{ parent_product_unit_id: 'dus', parent_quantity: '1', child_product_unit_id: 'sachet' }],
    total_rp: '2500', requires_eligibility_confirmation: false, policy_version: '1',
  }

  it('menyebut nama kemasan yang dibuka dan memberi tahu harga yang sudah berubah', async () => {
    mockApi((_method, url) =>
      url.endsWith('/sales/quote') ? { data: quote } : { data: { id: 'p1', name: 'Kopi', units: [{ id: 'dus', unit_name: 'Dus' }, { id: 'sachet', unit_name: 'Sachet' }] } },
    )
    const prices = vi.fn()
    renderWithSession(<PaymentDialog sessionId="s1" lines={lines} onPrices={prices} onClose={() => {}} onSold={() => {}} onDeferred={() => {}} />, ['sales.post'])
    expect(await screen.findByText('Buka 1 Dus menjadi Sachet (Kopi)')).toBeVisible()
    expect(screen.getByText('Harga Kopi — Sachet berubah: Rp2.000 → Rp2.500')).toBeVisible()
    expect(prices).toHaveBeenCalledWith({ sachet: '2500' })
  })

  it('galat stok menyebut nama barang, bukan ID', async () => {
    mockApi(() => ({ status: 409, error: { code: 'INSUFFICIENT_STOCK', message: 'Stok tidak mencukupi.', details: [{ field: 'product_id:p1', reason: 'stok kurang' }] } }))
    renderWithSession(<PaymentDialog sessionId="s1" lines={lines} onClose={() => {}} onSold={() => {}} onDeferred={() => {}} />, ['sales.post'])
    expect(await screen.findByText('Stok tidak mencukupi. Kopi: stok kurang')).toBeVisible()
  })
})
