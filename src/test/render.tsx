import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { vi } from 'vitest'
import { SessionProvider } from '@/features/auth/session'

export function renderWithSession(ui: ReactElement, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const session = { user: { id: 'u1', username: 'uji', display_name: 'Uji' }, permissions, csrf_token: 't', timezone: 'Asia/Jakarta', business: { code: 'ABC234', name: 'Toko Uji' }, outlet: { id: 'o1', name: 'Cabang Pasar' } }
  return render(
    <QueryClientProvider client={client}>
      <SessionProvider session={session} logout={async () => {}}>
        {ui}
      </SessionProvider>
    </QueryClientProvider>,
  )
}

type Handler = (method: string, url: string, body: any, headers: Headers) => { status?: number; data?: unknown; meta?: unknown; error?: unknown }

/** Backend tiruan di batas jaringan; mengembalikan daftar panggilan. */
export function mockApi(handler: Handler) {
  const calls: { method: string; url: string; body: any; headers: Headers }[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(init.body as string) : undefined
    const headers = new Headers(init.headers)
    calls.push({ method, url, body, headers })
    const { status = 200, ...payload } = handler(method, url, body, headers)
    return new Response(JSON.stringify(payload), { status })
  }))
  return calls
}
