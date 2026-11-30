// Temuan review tahap 2.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PurchaseDetail } from '@/features/purchasing/History'
import { CashDrawer } from '@/features/shift/CashDrawer'
import { ShiftList } from '@/features/shift/ShiftList'
import { mockApi, renderWithSession } from '@/test/render'
import { SaleItems } from './History'

const at = '2026-11-29T03:00:00Z'
const sale = {
  id: 's1', number: 'SL-1', cashier_name: 'K', total_rp: '36000', posted_at: at, returns: [],
  items: [{ id: 'i1', product_name: 'Kopi', unit_name: 'Renceng', quantity: '2', returned_qty: '0', line_total_rp: '36000' }],
}
const purchase = {
  id: 'p1', number: 'PU-1', supplier_name: 'S', supplier_invoice: null, total_rp: '1000', posted_at: at, payments: [], returns: [], corrections: [],
  items: [{ id: 'l1', product_name: 'Teh', unit_name: 'Dus', quantity: '2', base_qty: '20', acquisition_cost_rp: '1000', returned_qty: '0', effective_cost_rp: '1000' }],
}
const shift = (id: string, code: string) => ({ id, register_code: code, cashier_name: `Kasir ${code}`, opened_at: at })

function pending(kind: string) {
  localStorage.setItem('pos.pending.v1', JSON.stringify([{ id: 'k', userId: 'u1', kind, path: '/x', key: 'k', body: {}, label: 'x', createdAt: at }]))
}

it('retur yang belum pasti mengunci tombol Retur', async () => {
  pending('sale-return')
  mockApi(() => ({ data: sale }))
  renderWithSession(<SaleItems id="s1" />, ['sales.read.all', 'sales.return'])
  expect(await screen.findByRole('button', { name: 'Retur' })).toBeDisabled()
  expect(screen.getByText(/belum pasti/)).toBeVisible()
})

it.each(['purchase-return', 'purchase-correction'])('%s yang belum pasti mengunci retur dan koreksi pembelian', async (kind) => {
  pending(kind)
  mockApi(() => ({ data: purchase }))
  renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read', 'purchasing.correct'])
  expect(await screen.findByRole('button', { name: 'Retur ke supplier' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Koreksi harga' })).toBeDisabled()
})

it('dua laci terbuka: tidak ada yang terpilih diam-diam', async () => {
  const calls = mockApi((_m, url) => (url.endsWith('/sessions/open') ? { data: [shift('a', 'K1'), shift('b', 'K2')] } : { data: [] }))
  renderWithSession(<CashDrawer />, ['cash.record'])
  const select = await screen.findByLabelText('Laci (shift terbuka)')
  expect(select).toHaveValue('')
  expect(calls.some((c) => c.url.includes('/cash-entries'))).toBe(false)
  await userEvent.selectOptions(select, 'b')
  expect(await screen.findByRole('button', { name: 'Catat kas' })).toBeVisible()
  expect(calls.some((c) => c.url === '/api/v1/cash-entries?cashier_session_id=b')).toBe(true)
})

it('catatan kas shift tertutup tetap bisa dilihat, tanpa bisa diubah', async () => {
  const row = { id: 's9', register_code: 'K1', cashier_id: 'x', cashier_name: 'Kasir', status: 'CLOSED', opened_at: at,
    opening_cash_rp: '1000', expected_cash_rp: '500', actual_cash_rp: '500', variance_rp: '0', close_note: null }
  const entry = { id: 'e1', number: 'KS-1', kind: 'OWNER_DRAW', direction: 'OUT', amount_rp: '500', note: 'diambil', actor_name: 'P', posted_at: at, reverses_id: null, reversed: false }
  mockApi((_m, url) => (url.includes('/cash-entries') ? { data: [entry] } : { data: [row], meta: { next_cursor: null, limit: 25 } }))
  renderWithSession(<ShiftList />, ['cashier.emergency_close', 'cash.record'])
  await userEvent.click((await screen.findAllByRole('button', { name: 'Kas K1' }))[0])
  expect(await screen.findByText(/diambil/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Catat kas' })).toBeNull()
  expect(screen.queryByRole('button', { name: /Batalkan/ })).toBeNull()
})

it('retur supplier memperingatkan bahwa harga tidak bisa dikoreksi lagi', async () => {
  mockApi((_m, url) => (url.endsWith('/sessions/open') ? { data: [] } : { data: purchase }))
  renderWithSession(<PurchaseDetail id="p1" />, ['purchasing.read', 'purchasing.correct'])
  await userEvent.click(await screen.findByRole('button', { name: 'Retur ke supplier' }))
  expect(screen.getByRole('dialog')).toHaveTextContent('tidak bisa dikoreksi lagi')
})
