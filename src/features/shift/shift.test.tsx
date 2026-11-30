import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { MyShift } from './MyShift'

afterEach(() => vi.unstubAllGlobals())

const open = {
  id: 's1', register_id: 'r1', user_id: 'u1', status: 'OPEN', opening_cash_rp: '200000', expected_cash_rp: '407000',
  actual_cash_rp: null, variance_rp: null, close_note: null, opened_at: '2026-11-29T01:00:00Z', closed_at: null, version: '1',
}

function backend() {
  return mockApi((method, url, body) => {
    if (method === 'POST') {
      if (!body.close_note) return { status: 422, error: { code: 'VALIDATION_ERROR', message: 'Data tidak valid.', details: [{ field: 'close_note', reason: 'wajib bila ada selisih' }] } }
      return { data: { ...open, status: 'CLOSED', actual_cash_rp: '406000', variance_rp: '-1000', close_note: body.close_note, closed_at: '2026-11-29T09:00:00Z' } }
    }
    if (url.includes('/registers')) return { data: [{ id: 'r1', code: 'K1', name: 'Kasir 1', is_active: true }], meta: { next_cursor: null, limit: 100 } }
    if (url.includes('/cash-entries')) return { data: [] }
    return { data: open }
  })
}

describe('shift kasir', () => {
  it('tidak menampilkan kas seharusnya sebelum ditutup', async () => {
    backend()
    renderWithSession(<MyShift />, ['cashier.open', 'cashier.close'])
    expect(await screen.findByText('Rp200.000')).toBeInTheDocument()
    expect(screen.queryByText(/seharusnya/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Rp407.000')).not.toBeInTheDocument()
  })

  it('selisih: angka dikunci, catatan diminta, lalu hasil ditampilkan', async () => {
    const calls = backend()
    renderWithSession(<MyShift />, ['cashier.open', 'cashier.close'])
    await userEvent.click(await screen.findByRole('button', { name: 'Tutup shift' }))
    await userEvent.type(screen.getByLabelText('Uang di laci hasil hitungan (Rp)'), '406.000')
    await userEvent.click(screen.getByRole('button', { name: 'Tutup sekarang' }))
    const note = await screen.findByLabelText('Penyebab uang tidak pas')
    expect(screen.getByLabelText('Uang di laci hasil hitungan (Rp)')).toHaveAttribute('readonly')
    expect(screen.getByRole('dialog').textContent).not.toMatch(/407|1\.000/)
    await userEvent.type(note, 'salah kembalian')
    await userEvent.click(screen.getByRole('button', { name: 'Tutup sekarang' }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Hasil tutup shift' })).toBeInTheDocument())
    expect(screen.getByRole('region', { name: 'Hasil tutup shift' })).toHaveTextContent('-Rp1.000')
    expect(screen.getByRole('region', { name: 'Hasil tutup shift' })).toHaveTextContent('Rp407.000')
    const posts = calls.filter((c) => c.method === 'POST')
    expect(posts.map((p) => p.body)).toEqual([
      { actual_cash_rp: '406000', close_note: '' },
      { actual_cash_rp: '406000', close_note: 'salah kembalian' },
    ])
    expect(posts[0].headers.get('Idempotency-Key')).not.toBe(posts[1].headers.get('Idempotency-Key'))
  })
})
