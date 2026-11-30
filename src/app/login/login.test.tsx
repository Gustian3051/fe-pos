import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi } from '@/test/render'
import LoginPage from './page'

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }))
afterEach(() => vi.unstubAllGlobals())

function server(loginStatus = 200) {
  return mockApi((method, url) => {
    if (!url.endsWith('/auth/login')) return { status: 401, error: { code: 'UNAUTHENTICATED', message: 'Silakan masuk.' } }
    if (loginStatus !== 200) return { status: loginStatus, error: { code: 'INVALID_CREDENTIALS', message: 'Kode toko, username atau password salah.' } }
    return { data: { user: { id: 'u1' }, permissions: [], csrf_token: 't' } }
  })
}

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LoginPage />
    </QueryClientProvider>,
  )
}

const sent = (calls: ReturnType<typeof mockApi>) => calls.find((c) => c.url.endsWith('/auth/login'))?.body

it('karyawan masuk dengan kode toko, dan kodenya diingat', async () => {
  const calls = server()
  open()
  await userEvent.type(await screen.findByLabelText('Kode toko'), 'abc234')
  await userEvent.type(screen.getByLabelText('Username'), 'kasir')
  await userEvent.type(screen.getByLabelText('Password'), 'sandi-panjang-1')
  await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
  await waitFor(() => expect(sent(calls)).toEqual({ code: 'ABC234', username: 'kasir', password: 'sandi-panjang-1' }))
  await waitFor(() => expect(localStorage.getItem('pos.storeCode')).toBe('ABC234'))
})

it('kode yang diingat terisi dan bisa diganti', async () => {
  localStorage.setItem('pos.storeCode', 'ABC234')
  server()
  open()
  const code = await screen.findByLabelText('Kode toko')
  expect(code).toHaveValue('ABC234')
  expect(screen.getByLabelText('Username')).toHaveFocus()
  await userEvent.clear(code)
  await userEvent.type(code, 'xyz789')
  expect(code).toHaveValue('XYZ789')
})

it('kode tidak diingat bila gagal masuk', async () => {
  server(401)
  open()
  await userEvent.type(await screen.findByLabelText('Kode toko'), 'abc234')
  await userEvent.type(screen.getByLabelText('Username'), 'kasir')
  await userEvent.type(screen.getByLabelText('Password'), 'salah-sekali-123')
  await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('salah')
  expect(localStorage.getItem('pos.storeCode')).toBeNull()
})

it('pemilik utama masuk dengan email', async () => {
  const calls = server()
  open()
  await userEvent.click(await screen.findByRole('tab', { name: 'Pemilik (email)' }))
  expect(screen.queryByLabelText('Kode toko')).not.toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Email'), 'bos@contoh.id')
  await userEvent.type(screen.getByLabelText('Password'), 'sandi-panjang-1')
  await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
  await waitFor(() => expect(sent(calls)).toEqual({ email: 'bos@contoh.id', password: 'sandi-panjang-1' }))
})

it('tab yang terpilih menunjuk panel yang ada', async () => {
  server()
  open()
  for (const name of ['Karyawan', 'Pemilik (email)']) {
    const tab = await screen.findByRole('tab', { name })
    await userEvent.click(tab)
    expect(document.getElementById(tab.getAttribute('aria-controls')!)).toContainElement(screen.getByLabelText('Password'))
  }
})
