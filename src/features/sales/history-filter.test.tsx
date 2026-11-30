import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PurchaseHistory } from '@/features/purchasing/History'
import { mockApi, renderWithSession } from '@/test/render'
import { SalesHistory } from './History'

const empty = () => ({ data: [], meta: { next_cursor: null, limit: 25 } })

it('penjualan: nomor dan tanggal dikirim ke server, hasil kosong memberi tahu', async () => {
  const calls = mockApi(empty)
  renderWithSession(<SalesHistory />, ['sales.read.own'])
  await screen.findByText('Belum ada penjualan.')
  expect(calls.at(-1)!.url).toBe('/api/v1/sales')
  await userEvent.type(screen.getByLabelText('Nomor struk'), ' 123 ')
  fireEvent.change(screen.getByLabelText('Dari tanggal'), { target: { value: '2026-11-01' } })
  await waitFor(() => expect(calls.at(-1)!.url).toBe('/api/v1/sales?search=123&from=2026-11-01'))
  expect(await screen.findByText('Tidak ada penjualan yang cocok.')).toBeVisible()
})

it('pembelian: nomor atau faktur dan sampai tanggal dikirim', async () => {
  const calls = mockApi(empty)
  renderWithSession(<PurchaseHistory />, ['purchasing.read'])
  await userEvent.type(screen.getByLabelText('Nomor atau faktur'), 'FAK')
  fireEvent.change(screen.getByLabelText('Sampai tanggal'), { target: { value: '2026-11-30' } })
  await waitFor(() => expect(calls.at(-1)!.url).toBe('/api/v1/purchases?search=FAK&to=2026-11-30'))
  expect(await screen.findByText('Tidak ada pembelian yang cocok.')).toBeVisible()
})

it('tahun yang baru setengah diketik tidak dikirim', async () => {
  const calls = mockApi(empty)
  renderWithSession(<SalesHistory />, ['sales.read.own'])
  await screen.findByText('Belum ada penjualan.')
  for (const value of ['0002-11-30', '0020-11-30', '0202-11-30', '2026-11-30'])
    fireEvent.change(screen.getByLabelText('Sampai tanggal'), { target: { value } })
  await waitFor(() => expect(calls.at(-1)!.url).toBe('/api/v1/sales?to=2026-11-30'))
  expect(calls.map((c) => c.url)).toEqual(['/api/v1/sales', '/api/v1/sales?to=2026-11-30'])
})

it('tanggal terbalik: memberi tahu dan tidak memanggil server dengan rentang itu', async () => {
  const calls = mockApi(empty)
  renderWithSession(<SalesHistory />, ['sales.read.own'])
  await screen.findByText('Belum ada penjualan.')
  fireEvent.change(screen.getByLabelText('Dari tanggal'), { target: { value: '2026-11-20' } })
  fireEvent.change(screen.getByLabelText('Sampai tanggal'), { target: { value: '2026-11-10' } })
  expect(await screen.findByText(/Tanggal awal setelah tanggal akhir/)).toBeVisible()
  await new Promise((r) => setTimeout(r, 500))
  expect(calls.some((c) => c.url.includes('from='))).toBe(false)
})
