import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import type { Quote } from '@/lib/api/types'
import { listPending } from '@/lib/pending'
import { mockApi, renderWithSession } from '@/test/render'
import { buildCheckout, diffQuote, quickCash } from './checkout'
import { PaymentDialog } from './PaymentDialog'

afterEach(() => vi.unstubAllGlobals())

const quote = (price = '165000'): Quote =>
  ({
    items: [{ product_unit_id: 'dus', quantity: '1', factor: '100', base_qty: '100', unit_price_rp: price, price_version: '1', line_total_rp: price, inventory_version: '2' }],
    unpack_plan: [], total_rp: price, requires_eligibility_confirmation: false, policy_version: '1',
  }) as Quote

const names = { dus: 'Kopi — dus' }

describe('perhitungan checkout', () => {
  it('menyusun body sesuai kontrak', () => {
    const body = buildCheckout('s1', quote(), [{ method: 'CASH', amount: '165000', tendered: '200000' }], false, null)
    expect(body).toEqual({
      cashier_session_id: 's1',
      items: [{ product_unit_id: 'dus', quantity: '1', expected_unit_price_rp: '165000', expected_price_version: '1', expected_inventory_version: '2' }],
      unpack_plan: [], unpack_confirmed: false, expected_total_rp: '165000', expected_policy_version: '1', eligibility_confirmed: null,
      payments: [{ method: 'CASH', amount_rp: '165000', tendered_rp: '200000' }],
    })
    expect(buildCheckout('s1', quote(), [{ method: 'QRIS', amount: '165000', reference: ' q1 ' }], false, null).payments).toEqual([
      { method: 'QRIS', amount_rp: '165000', external_reference: 'q1' },
    ])
  })

  it('menawarkan nominal cepat', () => {
    expect(quickCash('207000')).toEqual(['207000', '250000', '300000'])
    expect(quickCash('100000')).toEqual(['100000', '150000', '200000'])
    expect(quickCash('45000')).toEqual(['45000', '50000', '100000'])
  })

  it('menjelaskan perubahan harga', () => {
    expect(diffQuote(quote(), quote('170000'), names)).toEqual(['Harga Kopi — dus berubah: Rp165.000 → Rp170.000', 'Total berubah: Rp165.000 → Rp170.000'])
  })
})

type Server = { sale?: 'lost' | 'stale' }

function backend(options: Server = {}) {
  let stale = options.sale === 'stale'
  return mockApi((_method, url) => {
    if (url.endsWith('/sales/quote')) return { data: quote(stale ? '165000' : options.sale === 'stale' ? '170000' : '165000') }
    if (url.endsWith('/sales')) {
      if (options.sale === 'lost') return { status: 503, error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'x' } }
      if (stale) {
        stale = false
        return { status: 409, error: { code: 'PRICE_CHANGED', message: 'Harga produk berubah.' } }
      }
      return { status: 201, data: { id: 'sale-1', number: 'SL-000001', total_rp: '165000', payments: [{ method: 'CASH', amount_rp: '165000', change_rp: '35000' }] } }
    }
    return { data: null }
  })
}

const lines = [{ productId: 'p', productUnitId: 'dus', name: 'Kopi', unit: 'dus', qty: '1', step: '1', priceRp: '165000' }]
const open = (onSold = vi.fn(), onDeferred = vi.fn()) => {
  renderWithSession(<PaymentDialog sessionId="s1" lines={lines} onClose={() => {}} onSold={onSold} onDeferred={onDeferred} />, ['sales.post'])
  return { onSold, onDeferred }
}

describe('dialog pembayaran', () => {
  it('klik ganda dan Enter berulang hanya mengirim satu penjualan', async () => {
    const calls = backend()
    const { onSold } = open()
    await userEvent.type(await screen.findByLabelText('Uang diterima (Rp)'), '200000')
    const button = screen.getByRole('button', { name: 'Selesaikan' })
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.submit(button.closest('form')!)
    await waitFor(() => expect(onSold).toHaveBeenCalledOnce())
    expect(calls.filter((c) => c.url === '/api/v1/sales')).toHaveLength(1)
  })

  it('harga berubah: quote baru, perubahan ditampilkan, tidak dikirim ulang otomatis', async () => {
    const calls = backend({ sale: 'stale' })
    const { onSold } = open()
    await userEvent.type(await screen.findByLabelText('Uang diterima (Rp)'), '200000')
    await userEvent.click(screen.getByRole('button', { name: 'Selesaikan' }))
    expect(await screen.findByText(/Harga atau stok berubah/)).toBeInTheDocument()
    expect(calls.filter((c) => c.url === '/api/v1/sales')).toHaveLength(1)
    expect(calls.filter((c) => c.url === '/api/v1/sales/quote')).toHaveLength(2)
    expect(onSold).not.toHaveBeenCalled()
  })

  it('hasil tidak diketahui: tersimpan untuk diperiksa, bukan dianggap berhasil', async () => {
    backend({ sale: 'lost' })
    const { onSold, onDeferred } = open()
    await userEvent.type(await screen.findByLabelText('Uang diterima (Rp)'), '165000')
    await userEvent.click(screen.getByRole('button', { name: 'Selesaikan' }))
    await waitFor(() => expect(onDeferred).toHaveBeenCalledOnce())
    expect(onSold).not.toHaveBeenCalled()
    expect(listPending('u1')).toMatchObject([{ kind: 'sale', path: '/sales' }])
  })

  it('uang kurang tidak dikirim', async () => {
    const calls = backend()
    open()
    await userEvent.type(await screen.findByLabelText('Uang diterima (Rp)'), '1000')
    await userEvent.click(screen.getByRole('button', { name: 'Selesaikan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Uang diterima kurang')
    expect(calls.filter((c) => c.url === '/api/v1/sales')).toHaveLength(0)
  })
})
