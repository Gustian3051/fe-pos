import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { listPending } from '@/lib/pending'
import { mockApi, renderWithSession } from '@/test/render'
import { CashEntries } from './CashEntries'

const rows = [
  { id: 'e1', number: 'KS-000001', cashier_session_id: 's1', kind: 'EXPENSE', direction: 'OUT', amount_rp: '20000', note: 'galon', actor_name: 'Pemilik', posted_at: '2026-11-29T03:00:00Z', reverses_id: null, reversed: false },
]
const handler = (method: string) => (method === 'GET' ? { data: rows } : { status: 201, data: rows[0] })

it('tanpa izin hanya melihat daftar', async () => {
  mockApi(handler)
  renderWithSession(<CashEntries shiftId="s1" />, ['cashier.open'])
  expect(await screen.findByText(/galon/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Catat kas' })).toBeNull()
  expect(screen.queryByRole('button', { name: /Batalkan/ })).toBeNull()
})

it('mencatat biaya dengan key idempotensi', async () => {
  const calls = mockApi(handler)
  renderWithSession(<CashEntries shiftId="s1" />, ['cash.record'])
  await userEvent.click(await screen.findByRole('button', { name: 'Catat kas' }))
  await userEvent.type(screen.getByLabelText('Jumlah (Rp)'), '15.000')
  await userEvent.type(screen.getByLabelText('Keterangan'), 'ongkos kirim')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  const post = calls.find((c) => c.method === 'POST')!
  expect(post.url).toBe('/api/v1/cash-entries')
  expect(post.body).toEqual({ cashier_session_id: 's1', kind: 'EXPENSE', amount_rp: '15000', note: 'ongkos kirim' })
  expect(post.headers.get('Idempotency-Key')).toBeTruthy()
})

it('batalkan meminta alasan lalu memanggil endpoint pembalik', async () => {
  const calls = mockApi(handler)
  renderWithSession(<CashEntries shiftId="s1" />, ['cash.record'])
  await userEvent.click(await screen.findByRole('button', { name: 'Batalkan KS-000001' }))
  await userEvent.type(screen.getByLabelText('Alasan pembatalan'), 'salah ketik')
  await userEvent.click(screen.getByRole('button', { name: 'Batalkan catatan' }))
  await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/cash-entries/e1/reverse' && c.body.note === 'salah ketik')).toBe(true))
})

it('jawaban hilang masuk daftar belum pasti', async () => {
  mockApi((method) => (method === 'GET' ? { data: rows } : { status: 500 }))
  renderWithSession(<CashEntries shiftId="s1" />, ['cash.record'])
  await userEvent.click(await screen.findByRole('button', { name: 'Catat kas' }))
  await userEvent.type(screen.getByLabelText('Jumlah (Rp)'), '1000')
  await userEvent.type(screen.getByLabelText('Keterangan'), 'x')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(listPending('u1').map((op) => op.kind)).toEqual(['cash']))
})
