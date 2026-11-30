import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { Dashboard } from './Dashboard'
import { Reports } from './Reports'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function backend() {
  return mockApi((_m, url) => {
    if (url.includes('/reports/profit')) return { data: { revenue_rp: '1000', cogs_rp: '150000', gross_profit_rp: '-149000', damaged_loss_rp: '0', purchase_variance_rp: '0', expense_rp: '0', net_after_rp: '-149000', daily: [] } }
    if (url.includes('/reports/sales')) return { data: { transaction_count: 3, gross_rp: '1000', return_rp: '0', total_rp: '1000', payment_breakdown: [{ method: 'CASH', amount_rp: '1000' }], daily: [] } }
    return { data: [], meta: { next_cursor: null, limit: 25 } }
  })
}

it('dashboard memakai tanggal zona toko dan menampilkan rugi sebagai laba kotor negatif', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-29T17:00:00Z')) // 30 Nov di Jakarta
  const calls = backend()
  renderWithSession(<Dashboard />, ['reports.sales', 'reports.cost', 'reports.stock', 'cashier.emergency_close'])
  expect(await screen.findByText('-Rp149.000')).toBeInTheDocument()
  expect(screen.getByText('Laba kotor')).toBeInTheDocument()
  expect(screen.queryByText(/laba bersih/i)).not.toBeInTheDocument()
  expect(calls.some((c) => c.url === '/api/v1/reports/sales?from=2026-11-30&to=2026-11-30')).toBe(true)
})

it('dashboard tanpa izin biaya tidak meminta laporan laba', async () => {
  const calls = backend()
  renderWithSession(<Dashboard />, ['reports.sales'])
  expect(await screen.findByText('Rp1.000')).toBeInTheDocument()
  expect(calls.some((c) => c.url.includes('/reports/profit'))).toBe(false)
  expect(screen.queryByText('Laba kotor')).not.toBeInTheDocument()
})

it('tab laporan mengikuti izin dan CSV mengikuti filter', async () => {
  backend()
  renderWithSession(<Reports />, ['reports.stock'])
  expect(screen.getByRole('tab', { name: 'Stok' })).toBeInTheDocument()
  for (const hidden of ['Penjualan', 'Laba kotor', 'Shift']) expect(screen.queryByRole('tab', { name: hidden })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Unduh CSV' })).toHaveAttribute('href', '/api/v1/reports/stock?format=csv')
})

it('mengubah tanggal mengubah tautan CSV', async () => {
  backend()
  renderWithSession(<Reports />, ['reports.sales'])
  await userEvent.clear(screen.getByLabelText('Dari'))
  await userEvent.type(screen.getByLabelText('Dari'), '2026-11-01')
  await userEvent.clear(screen.getByLabelText('Sampai'))
  await userEvent.type(screen.getByLabelText('Sampai'), '2026-11-30')
  expect(screen.getByRole('link', { name: 'Unduh CSV' })).toHaveAttribute('href', '/api/v1/reports/sales?from=2026-11-01&to=2026-11-30&format=csv')
})

it('laba menampilkan barang rusak, selisih pembelian, biaya dari laci dan hasilnya', async () => {
  mockApi(() => ({ data: { revenue_rp: '187000', cogs_rp: '168000', gross_profit_rp: '19000', damaged_loss_rp: '1500', purchase_variance_rp: '-80000', expense_rp: '20000', net_after_rp: '-82500', daily: [] } }))
  renderWithSession(<Reports />, ['reports.cost'])
  expect(await screen.findByText('-Rp82.500')).toBeInTheDocument()
  for (const text of ['Barang rusak', 'Selisih retur & koreksi beli', 'Biaya dari laci', 'Laba setelah biaya']) expect(screen.getByText(text)).toBeInTheDocument()
  expect(screen.getByText(/tidak termasuk biaya yang dibayar di luar laci/)).toBeInTheDocument()
})

it('penjualan menampilkan retur dan omzet bersih', async () => {
  mockApi(() => ({ data: { transaction_count: 1, gross_rp: '207000', return_rp: '20000', total_rp: '187000', payment_breakdown: [], daily: [] } }))
  renderWithSession(<Reports />, ['reports.sales'])
  expect(await screen.findByText('Rp187.000')).toBeInTheDocument()
  expect(screen.getAllByText('Retur').length).toBeGreaterThan(0)
  expect(screen.getByText('Rp20.000')).toBeInTheDocument()
})
