import { screen } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { AppShell } from './AppShell'

vi.mock('next/navigation', () => ({ usePathname: () => '/kasir' }))
afterEach(() => vi.unstubAllGlobals())

it('nama usaha tampil di aplikasi', () => {
  mockApi(() => ({ data: [] }))
  renderWithSession(<AppShell>isi</AppShell>, ['sales.create'])
  expect(screen.getAllByText('Toko Uji').length).toBeGreaterThan(0)
})
