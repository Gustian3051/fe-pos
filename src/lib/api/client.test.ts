import { afterEach, vi } from 'vitest'
import { api, ApiError, onUnauthenticated, setCsrf, UnknownOutcomeError } from './client'

function respond(status: number, body: unknown, headers: Record<string, string> = {}) {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(body === null ? null : JSON.stringify(body), { status, headers }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const headersOf = (mock: ReturnType<typeof respond>) => new Headers(mock.mock.calls[0][1]?.headers)

afterEach(() => {
  vi.unstubAllGlobals()
  setCsrf(null)
  onUnauthenticated(() => {})
})

describe('api', () => {
  it('mengembalikan data, meta dan etag', async () => {
    respond(200, { data: [1], meta: { next_cursor: 'c', limit: 25 } }, { ETag: '"3"' })
    expect(await api('GET', '/brands')).toEqual({ data: [1], meta: { next_cursor: 'c', limit: 25 }, etag: '3' })
  })

  it('mengirim CSRF hanya untuk method yang mengubah, beserta If-Match dan key', async () => {
    setCsrf('tok')
    let mock = respond(200, { data: 1 })
    await api('GET', '/x')
    expect(headersOf(mock).has('X-CSRF-Token')).toBe(false)
    mock = respond(200, { data: 1 })
    await api('PATCH', '/x', { body: { a: 1 }, ifMatch: '2', idempotencyKey: 'k' })
    const headers = headersOf(mock)
    expect(headers.get('X-CSRF-Token')).toBe('tok')
    expect(headers.get('If-Match')).toBe('"2"')
    expect(headers.get('Idempotency-Key')).toBe('k')
    expect(mock.mock.calls[0][0]).toBe('/api/v1/x')
    expect(mock.mock.calls[0][1]?.body).toBe('{"a":1}')
  })

  it('menerima 204 tanpa body', async () => {
    respond(204, null)
    expect((await api('POST', '/auth/logout')).data).toBeUndefined()
  })

  it('mengubah 422 menjadi ApiError dengan detail dan request id', async () => {
    respond(422, { error: { code: 'VALIDATION_ERROR', message: 'Data tidak valid.', details: [{ field: 'name', reason: 'wajib' }], request_id: 'r1' } })
    const error = await api('POST', '/x', { body: {} }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR', requestId: 'r1', details: [{ field: 'name', reason: 'wajib' }] })
  })

  it('memanggil handler saat sesi tidak berlaku', async () => {
    const handler = vi.fn()
    onUnauthenticated(handler)
    respond(401, { error: { code: 'UNAUTHENTICATED', message: 'x', request_id: 'r' } })
    await expect(api('GET', '/x')).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledOnce()
  })

  it('tidak memanggil handler untuk sandi salah', async () => {
    const handler = vi.fn()
    onUnauthenticated(handler)
    respond(401, { error: { code: 'INVALID_CREDENTIALS', message: 'x', request_id: 'r' } })
    await expect(api('POST', '/auth/login', { body: {} })).rejects.toBeInstanceOf(ApiError)
    expect(handler).not.toHaveBeenCalled()
  })

  it.each([500, 502, 503, 504])('menganggap %i sebagai hasil tidak diketahui', async (status) => {
    respond(status, { error: { code: 'X', message: 'x', request_id: 'r' } })
    await expect(api('POST', '/sales', { body: {} })).rejects.toBeInstanceOf(UnknownOutcomeError)
  })

  it('menganggap kegagalan jaringan dan respons rusak sebagai hasil tidak diketahui', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network') }))
    await expect(api('POST', '/sales', { body: {} })).rejects.toBeInstanceOf(UnknownOutcomeError)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"data":', { status: 201 })))
    await expect(api('POST', '/sales', { body: {} })).rejects.toBeInstanceOf(UnknownOutcomeError)
  })

  it('membatalkan setelah batas waktu', async () => {
    vi.stubGlobal('fetch', vi.fn((_u, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new Error('aborted'))))))
    await expect(api('POST', '/sales', { body: {}, timeoutMs: 10 })).rejects.toBeInstanceOf(UnknownOutcomeError)
  })
})
