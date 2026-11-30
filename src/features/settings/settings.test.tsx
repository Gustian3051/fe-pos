import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { Settings } from './Settings'

afterEach(() => vi.unstubAllGlobals())

const store = { name: 'Toko', address: 'Jl. Lama', timezone: 'Asia/Jakarta', version: '2' }

it('tab pengaturan mengikuti izin', async () => {
  mockApi(() => ({ data: [], meta: { next_cursor: null, limit: 100 } }))
  renderWithSession(<Settings />, ['registers.write'])
  expect(screen.getByRole('tab', { name: 'Terminal' })).toBeInTheDocument()
  for (const hidden of ['Toko', 'Produk terbatas', 'Pengguna', 'Audit']) expect(screen.queryByRole('tab', { name: hidden })).not.toBeInTheDocument()
})

it('mengubah alamat memperingatkan bahwa kelayakan akan dicabut', async () => {
  const calls = mockApi(() => ({ data: store }))
  renderWithSession(<Settings />, ['settings.read', 'settings.write'])
  const address = await screen.findByLabelText('Alamat')
  expect(screen.queryByText(/kelayakan.*dicabut/i)).not.toBeInTheDocument()
  await userEvent.clear(address)
  await userEvent.type(address, 'Jl. Baru')
  expect(screen.getByText(/kelayakan.*dicabut/i)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Simpan toko' }))
  await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true))
  const patch = calls.find((c) => c.method === 'PATCH')!
  expect(patch.headers.get('If-Match')).toBe('"2"')
  expect(patch.body).toEqual({ name: 'Toko', address: 'Jl. Baru', timezone: 'Asia/Jakarta' })
})

it('tab toko menampilkan nama usaha, kode toko dan cabang', async () => {
  mockApi(() => ({ data: store }))
  renderWithSession(<Settings />, ['settings.read'])
  const info = await screen.findByRole('region', { name: 'Usaha dan cabang' })
  expect(info).toHaveTextContent('Toko Uji')
  expect(info).toHaveTextContent('ABC234')
  expect(info).toHaveTextContent('Cabang Pasar')
})
