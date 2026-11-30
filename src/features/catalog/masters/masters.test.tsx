import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { fetchAll } from '@/lib/api/useAll'
import { mockApi, renderWithSession } from '@/test/render'
import { BrandPanel } from './panels'

afterEach(() => vi.unstubAllGlobals())

const brand = { id: 'b1', name: 'Merek A', is_active: true, version: '3' }

describe('data induk', () => {
  it('fetchAll menggabungkan semua halaman', async () => {
    const calls = mockApi((_m, url) =>
      url.includes('cursor=')
        ? { data: [{ id: '2' }], meta: { next_cursor: null, limit: 100 } }
        : { data: [{ id: '1' }], meta: { next_cursor: 'c1', limit: 100 } })
    expect(await fetchAll('/brands')).toEqual([{ id: '1' }, { id: '2' }])
    expect(calls.map((c) => c.url)).toEqual(['/api/v1/brands?limit=100', '/api/v1/brands?limit=100&cursor=c1'])
  })

  it('tanpa catalog.write tidak ada tombol ubah', async () => {
    mockApi(() => ({ data: [brand], meta: { next_cursor: null, limit: 100 } }))
    renderWithSession(<BrandPanel />, ['catalog.read'])
    expect(await screen.findByText('Merek A')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /tambah/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ubah/i })).not.toBeInTheDocument()
  })

  it('mengirim If-Match dan menampilkan pesan versi usang', async () => {
    const calls = mockApi((method) =>
      method === 'PATCH'
        ? { status: 412, error: { code: 'VERSION_MISMATCH', message: 'Data sudah berubah. Muat ulang lalu coba lagi.' } }
        : { data: [brand], meta: { next_cursor: null, limit: 100 } })
    renderWithSession(<BrandPanel />, ['catalog.read', 'catalog.write'])
    await userEvent.click(await screen.findByRole('button', { name: 'Ubah Merek A' }))
    await userEvent.clear(screen.getByLabelText('Nama'))
    await userEvent.type(screen.getByLabelText('Nama'), 'Merek B')
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Muat ulang'))
    const patch = calls.find((c) => c.method === 'PATCH')!
    expect(patch.headers.get('If-Match')).toBe('"3"')
    expect(patch.body).toEqual({ name: 'Merek B', is_active: true })
  })
})
