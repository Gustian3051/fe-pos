import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { listPending } from '@/lib/pending'
import { mockApi, renderWithSession } from '@/test/render'
import { InventoryDetail } from './InventoryDetail'

afterEach(() => vi.unstubAllGlobals())

const unit = (id: string, name: string, factor: string) => ({
  id, unit_id: `m-${id}`, unit_name: name, symbol: name, factor, quantity_step: '1', is_active: true, is_sellable: true, is_purchasable: true, barcodes: [],
})

function backend(options: { mode?: 'POOL' | 'PACKAGED'; value?: boolean; post?: 'lost' } = {}) {
  const mode = options.mode ?? 'PACKAGED'
  return mockApi((method, url) => {
    if (method === 'POST') {
      if (options.post === 'lost') return { status: 503, error: { code: 'TEMPORARILY_UNAVAILABLE', message: 'sibuk' } }
      return { status: 201, data: { id: 'op1' } }
    }
    if (url.includes('/movements')) return { data: [], meta: { next_cursor: null, limit: 25 } }
    if (url.includes('/products/'))
      return { data: { id: 'p1', name: 'Kopi', inventory_mode: mode, units: [unit('pu1', 'sct', '1'), unit('pu2', 'dus', '100')], packaging_edges: [{ parent_product_unit_id: 'pu2', child_product_unit_id: 'pu1', child_count: '100' }] } }
    return {
      data: {
        product_id: 'p1', name: 'Kopi', sku: 'K', base_qty: '500', base_unit: 'sct', inventory_mode: mode, version: '2', low_stock: false,
        buckets: mode === 'PACKAGED' ? [{ product_unit_id: 'pu2', unit_name: 'dus', quantity: '5' }, { product_unit_id: 'pu1', unit_name: 'sct', quantity: '0' }] : [],
        ...(options.value && { value_rp: '750000', average_cost_per_base: '1500' }),
      },
    }
  })
}

const everything = ['inventory.read', 'inventory.opening', 'inventory.adjust', 'inventory.unpack', 'catalog.read']

describe('persediaan', () => {
  it('menampilkan kemasan fisik, tanpa nilai bila server tidak mengirimnya', async () => {
    backend()
    renderWithSession(<InventoryDetail id="p1" />, ['inventory.read', 'catalog.read'])
    expect(await screen.findByRole('table', { name: 'Kemasan fisik' })).toBeInTheDocument()
    expect(screen.queryByText(/Nilai persediaan/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Koreksi stok' })).not.toBeInTheDocument()
  })

  it('curah tidak punya tabel kemasan; nilai tampil bila dikirim', async () => {
    backend({ mode: 'POOL', value: true })
    renderWithSession(<InventoryDetail id="p1" />, everything)
    expect(await screen.findByText(/Nilai persediaan/)).toHaveTextContent('Rp750.000')
    expect(screen.queryByRole('table', { name: 'Kemasan fisik' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Buka kemasan' })).not.toBeInTheDocument()
  })

  it('mengirim koreksi dengan versi stok', async () => {
    const calls = backend()
    renderWithSession(<InventoryDetail id="p1" />, everything)
    await userEvent.click(await screen.findByRole('button', { name: 'Koreksi stok' }))
    await userEvent.selectOptions(screen.getByLabelText('Satuan'), 'pu2')
    await userEvent.selectOptions(screen.getByLabelText('Arah'), 'OUT')
    await userEvent.type(screen.getByLabelText('Jumlah'), '1')
    await userEvent.type(screen.getByLabelText('Alasan'), 'rusak')
    await userEvent.click(screen.getByRole('button', { name: 'Simpan koreksi' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const post = calls.find((c) => c.method === 'POST')!
    expect(post.url).toBe('/api/v1/inventory/adjustments')
    expect(post.body).toEqual({ reason: 'rusak', items: [{ product_unit_id: 'pu2', direction: 'OUT', quantity: '1', expected_inventory_version: '2' }] })
    expect(post.headers.get('Idempotency-Key')).toBeTruthy()
  })

  it('hasil tidak diketahui: dialog ditutup dan perintah stok dikunci', async () => {
    backend({ post: 'lost' })
    renderWithSession(<InventoryDetail id="p1" />, everything)
    await userEvent.click(await screen.findByRole('button', { name: 'Buka kemasan' }))
    await userEvent.type(screen.getByLabelText('Jumlah kemasan dibuka'), '1')
    await userEvent.type(screen.getByLabelText('Alasan'), 'display')
    await userEvent.click(screen.getByLabelText('Kemasan benar-benar dibuka'))
    await userEvent.click(screen.getByRole('button', { name: 'Simpan pembukaan' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(listPending('u1')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Koreksi stok' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Buka kemasan' })).toBeDisabled()
  })
})
