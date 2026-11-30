import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderWithSession } from '@/test/render'
import { ChangePassword } from './ChangePassword'

async function fill(current: string, next: string, again: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Ganti password' }))
  await userEvent.type(screen.getByLabelText('Password lama'), current)
  await userEvent.type(screen.getByLabelText('Password baru'), next)
  await userEvent.type(screen.getByLabelText('Ulangi password baru'), again)
  await userEvent.click(screen.getByRole('button', { name: 'Simpan password' }))
}

it('ulangan berbeda ditolak tanpa memanggil server', async () => {
  const calls = mockApi(() => ({}))
  renderWithSession(<ChangePassword />, [])
  await fill('sandi-lama-123', 'sandi-baru-98765', 'sandi-baru-98766')
  expect(await screen.findByRole('alert')).toHaveTextContent('tidak sama')
  expect(calls).toHaveLength(0)
})

it('berhasil: mengirim keduanya, menutup dialog dan memberi tahu', async () => {
  const calls = mockApi(() => ({}))
  renderWithSession(<ChangePassword />, [])
  await fill('sandi-lama-123', 'sandi-baru-98765', 'sandi-baru-98765')
  expect(await screen.findByRole('status')).toHaveTextContent('Password diganti')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(calls[0]).toMatchObject({
    method: 'POST',
    url: '/api/v1/auth/change-password',
    body: { current_password: 'sandi-lama-123', new_password: 'sandi-baru-98765' },
  })
})

it('password lama salah: pesan tampil dan dialog tetap terbuka', async () => {
  mockApi(() => ({
    status: 422,
    error: { code: 'VALIDATION_ERROR', message: 'Data tidak valid.', details: [{ field: 'current_password', reason: 'password lama salah' }] },
  }))
  renderWithSession(<ChangePassword />, [])
  await fill('salah-sekali-123', 'sandi-baru-98765', 'sandi-baru-98765')
  expect(await screen.findByRole('alert')).toHaveTextContent('Password lama salah')
  expect(screen.getByRole('alert')).not.toHaveTextContent('current_password')
  expect(screen.getByRole('dialog')).toBeVisible()
})

it('galat password baru ditulis tanpa nama teknis', async () => {
  mockApi(() => ({
    status: 422,
    error: { code: 'VALIDATION_ERROR', message: 'Data tidak valid.', details: [{ field: 'new_password', reason: 'harus berbeda dari password lama' }] },
  }))
  renderWithSession(<ChangePassword />, [])
  await fill('sandi-lama-123', 'sandi-lama-123', 'sandi-lama-123')
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('Password baru harus berbeda dari password lama')
  expect(alert).not.toHaveTextContent('new_password')
})
