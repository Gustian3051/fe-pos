import { screen } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { submit } from '.'
import { PendingBanner } from './PendingBanner'

afterEach(() => vi.unstubAllGlobals())

const op = (id: string, userId: string, business: string, label: string) => ({
  id, userId, business, kind: 'sale', path: '/sales', key: id, body: {}, label, createdAt: new Date().toISOString(),
})

// Satu perangkat bisa dipakai dua usaha; label usaha lain tidak boleh tampil.
it('transaksi tertunda milik usaha lain tidak ditampilkan', async () => {
  localStorage.setItem('pos.pending.v1', JSON.stringify([op('a', 'u2', 'ABC234', 'Penjualan Rp1.000'), op('b', 'u3', 'XYZ789', 'Penjualan Rp9.000')]))
  renderWithSession(<PendingBanner />, [])
  const section = await screen.findByRole('region', { name: 'Transaksi belum pasti' })
  expect(section).toHaveTextContent('Penjualan Rp1.000')
  expect(section).not.toHaveTextContent('Penjualan Rp9.000')
})

it('catatan baru ditandai usaha sesi yang membuatnya', async () => {
  mockApi(() => ({ status: 500, error: { code: 'X', message: 'x' } }))
  renderWithSession(<PendingBanner />, [])
  await expect(submit({ userId: 'u1', kind: 'sale', path: '/sales', body: {}, label: 'x' })).rejects.toBeTruthy()
  expect(JSON.parse(localStorage.getItem('pos.pending.v1')!)[0].business).toBe('ABC234')
})
