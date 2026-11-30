import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderWithSession } from '@/test/render'
import { SaleItems } from './History'

const sale = {
  id: 's1', number: 'SL-000001', cashier_name: 'Kasir', total_rp: '36000', posted_at: '2026-11-29T03:00:00Z',
  items: [{ id: 'i1', product_name: 'Kopi', unit_name: 'Renceng', quantity: '2', returned_qty: '0', line_total_rp: '36000' }],
  returns: [] as unknown[],
}
const done = {
  id: 'r1', number: 'SR-000001', sale_id: 's1', posted_at: '2026-11-29T04:00:00Z', actor_name: 'Pemilik', reason: 'batal', total_rp: '18000',
  items: [{ sale_item_id: 'i1', product_name: 'Kopi', unit_name: 'Renceng', quantity: '1', condition: 'DAMAGED', refund_rp: '18000' }],
  payments: [{ method: 'CASH', amount_rp: '18000', external_reference: null }],
}
const server = (detail: typeof sale) => (method: string, url: string) => {
  if (url.endsWith('/sessions/open')) return { data: [{ id: 'sh1', register_code: 'K1', cashier_name: 'Kasir Satu', opened_at: sale.posted_at }] }
  if (url.endsWith('/returns/preview')) return { data: { total_rp: '18000', items: [] } }
  if (method === 'POST') return { status: 201, data: done }
  return { data: detail }
}

it('tombol retur hanya untuk pemegang izin dan selama masih ada sisa', async () => {
  mockApi(server(sale))
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all'])
  await screen.findByText('Kopi')
  expect(screen.queryByRole('button', { name: 'Retur' })).toBeNull()
})

it('tidak menawarkan retur bila semua sudah diretur', async () => {
  mockApi(server({ ...sale, items: [{ ...sale.items[0], returned_qty: '2' }] }))
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all', 'sales.return'])
  await screen.findByText('Kopi')
  expect(screen.queryByRole('button', { name: 'Retur' })).toBeNull()
})

it('retur tunai: nilai dari server, laci dipilih, body tepat', async () => {
  const calls = mockApi(server(sale))
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all', 'sales.return'])
  await userEvent.click(await screen.findByRole('button', { name: 'Retur' }))
  await userEvent.type(screen.getByLabelText('Rusak: Kopi (Renceng)'), '1')
  expect(await screen.findByText('Rp18.000', { selector: 'strong' })).toBeVisible()
  await userEvent.type(screen.getByLabelText('Alasan retur'), 'batal')
  await userEvent.click(screen.getByRole('button', { name: 'Proses retur' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  const post = calls.find((c) => c.method === 'POST' && c.url === '/api/v1/sales/s1/returns')!
  expect(post.body).toEqual({
    reason: 'batal', expected_total_rp: '18000', cashier_session_id: 'sh1',
    payments: [{ method: 'CASH', amount_rp: '18000' }],
    items: [{ sale_item_id: 'i1', quantity: '1', condition: 'DAMAGED' }],
  })
  expect(post.headers.get('Idempotency-Key')).toBeTruthy()
})

it('retur QRIS wajib referensi dan tidak memakai laci', async () => {
  const calls = mockApi(server(sale))
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all', 'sales.return'])
  await userEvent.click(await screen.findByRole('button', { name: 'Retur' }))
  await userEvent.type(screen.getByLabelText('Layak jual: Kopi (Renceng)'), '1')
  await userEvent.selectOptions(screen.getByLabelText('Uang kembali lewat'), 'QRIS')
  await userEvent.type(screen.getByLabelText('Nomor referensi'), 'rf-9')
  await userEvent.type(screen.getByLabelText('Alasan retur'), 'batal')
  await screen.findByText('Rp18.000', { selector: 'strong' })
  await userEvent.click(screen.getByRole('button', { name: 'Proses retur' }))
  await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/sales/s1/returns')).toBe(true))
  expect(calls.find((c) => c.url === '/api/v1/sales/s1/returns')!.body).toMatchObject({
    cashier_session_id: null, payments: [{ method: 'QRIS', amount_rp: '18000', external_reference: 'rf-9' }],
  })
})

it('daftar retur tampil dan buktinya bisa dicetak', async () => {
  mockApi(server({ ...sale, returns: [done] }))
  const print = vi.fn()
  window.print = print
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all'])
  expect(await screen.findByText(/SR-000001/)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Cetak bukti SR-000001' }))
  expect(print).toHaveBeenCalled()
})
