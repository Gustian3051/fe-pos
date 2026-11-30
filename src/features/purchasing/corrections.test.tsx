import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderWithSession } from '@/test/render'
import { PurchaseDetail } from './History'

const purchase = {
  id: 'p1', number: 'PU-000001', supplier_name: 'PT Sumber', supplier_invoice: null, total_rp: '75000', posted_at: '2026-11-29T03:00:00Z',
  items: [{ id: 'l1', product_name: 'Kopi', unit_name: 'Dus', quantity: '5', base_qty: '500', acquisition_cost_rp: '75000', returned_qty: '0', effective_cost_rp: '75000' }],
  payments: [{ method: 'TRANSFER', amount_rp: '75000', cash_source: null, external_reference: 't' }],
  returns: [], corrections: [],
}
const server = (method: string, url: string) => {
  if (url.endsWith('/sessions/open')) return { data: [{ id: 'sh1', register_code: 'K1', cashier_name: 'Kasir Satu', opened_at: purchase.posted_at }] }
  if (url.endsWith('/corrections/preview')) return { data: { delta_rp: '675000', inventory_delta_rp: '540000', variance_rp: '135000' } }
  if (url.endsWith('/returns/preview')) return { data: { refund_rp: '15000', items: [] } }
  if (method === 'POST') return { status: 201, data: {} }
  return { data: purchase }
}

it('tanpa izin tidak ada tombol retur atau koreksi', async () => {
  mockApi(server)
  renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read'])
  await screen.findByText('Kopi')
  expect(screen.queryByRole('button', { name: 'Koreksi harga' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Retur ke supplier' })).toBeNull()
})

it('koreksi harga menampilkan pembagian selisih dan mengirim harga yang benar', async () => {
  const calls = mockApi(server)
  renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read', 'purchasing.correct'])
  await userEvent.click(await screen.findByRole('button', { name: 'Koreksi harga' }))
  await userEvent.type(screen.getByLabelText('Total harga yang benar: Kopi (Dus)'), '750.000')
  expect(await screen.findByText(/masuk nilai stok Rp540\.000/)).toBeVisible()
  await userEvent.type(screen.getByLabelText('Alasan koreksi'), 'salah ketik')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan koreksi' }))
  await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/purchases/p1/corrections')).toBe(true))
  expect(calls.find((c) => c.url === '/api/v1/purchases/p1/corrections')!.body).toEqual({
    reason: 'salah ketik', settlement: 'EXTERNAL', cashier_session_id: null,
    items: [{ purchase_item_id: 'l1', new_cost_rp: '750000', expected_cost_rp: '75000' }],
  })
})

it('retur supplier ke laci mengirim sumber kas dan shift', async () => {
  const calls = mockApi(server)
  renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read', 'purchasing.correct'])
  await userEvent.click(await screen.findByRole('button', { name: 'Retur ke supplier' }))
  await userEvent.type(screen.getByLabelText('Jumlah diretur: Kopi (Dus)'), '1')
  await screen.findByText('Rp15.000', { selector: 'strong' })
  await userEvent.selectOptions(screen.getByLabelText('Uang diterima lewat'), 'REGISTER')
  await userEvent.type(screen.getByLabelText('Alasan retur'), 'rusak')
  await userEvent.click(screen.getByRole('button', { name: 'Proses retur' }))
  await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/purchases/p1/returns')).toBe(true))
  expect(calls.find((c) => c.url === '/api/v1/purchases/p1/returns')!.body).toEqual({
    reason: 'rusak', expected_refund_rp: '15000', cashier_session_id: 'sh1',
    payments: [{ method: 'CASH', amount_rp: '15000', cash_source: 'REGISTER' }],
    items: [{ purchase_item_id: 'l1', quantity: '1' }],
  })
})
