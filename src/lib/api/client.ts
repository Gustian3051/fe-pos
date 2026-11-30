// Satu-satunya jalur ke backend (kontrak: be-pos/README.md).

export type ApiResult<T> = {
  data: T
  meta?: { next_cursor: string | null; limit: number }
  etag?: string
}

export type ApiDetail = { field?: string; reason: string }

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ApiDetail[] = [],
    readonly requestId?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Server mungkin sudah memproses permintaan; hanya boleh diulang dengan key yang sama. */
export class UnknownOutcomeError extends Error {
  constructor() {
    super('Hasil belum diketahui. Periksa lagi sebelum mengulang.')
    this.name = 'UnknownOutcomeError'
  }
}

// Token CSRF hanya di memori.
let csrf: string | null = null
let unauthenticated: () => void = () => {}

export function setCsrf(token: string | null) {
  csrf = token
}

export function onUnauthenticated(handler: () => void) {
  unauthenticated = handler
}

// Penolakan yang berarti data di layar (atau token CSRF) sudah usang.
const STALE = ['VERSION_MISMATCH', 'PURCHASE_CHANGED', 'LINE_RETURNED', 'RETURN_CHANGED', 'SHIFT_CLOSED', 'SHIFT_ALREADY_OPEN', 'ALREADY_REVERSED', 'CSRF_INVALID']
let stale: () => void = () => {}

export function onStale(handler: () => void) {
  stale = handler
}

// Permintaan yang tidak mengubah data: kegagalannya bukan "hasil belum diketahui".
const readsOnly = (method: string, path: string) => method === 'GET' || /\/(login|quote|preview|check)$/.test(path)

const unreachable = (status: number) => new ApiError(status, 'UNREACHABLE', 'Server tidak dapat dihubungi. Coba lagi.')

type Options = {
  body?: unknown
  ifMatch?: string
  idempotencyKey?: string
  signal?: AbortSignal
  timeoutMs?: number
}

export async function api<T>(method: string, path: string, options: Options = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {}
  // Unggahan berkas: browser sendiri yang menulis Content-Type beserta boundary.
  const upload = options.body instanceof FormData
  if (options.body !== undefined && !upload) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf
  if (options.ifMatch) headers['If-Match'] = `"${options.ifMatch}"`
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000)
  options.signal?.addEventListener('abort', () => controller.abort())

  let response: Response
  let payload: any
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: upload ? (options.body as FormData) : options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'same-origin',
      signal: controller.signal,
    })
    const text = response.status === 204 ? '' : await response.text()
    payload = text ? JSON.parse(text) : undefined
  } catch (cause) {
    if (options.signal?.aborted) throw cause
    if (readsOnly(method, path)) throw unreachable(0)
    throw new UnknownOutcomeError()
  } finally {
    clearTimeout(timer)
  }

  if (response.ok) {
    const etag = response.headers.get('ETag')?.replace(/"/g, '')
    return { data: payload?.data as T, ...(payload?.meta && { meta: payload.meta }), ...(etag && { etag }) }
  }
  if (response.status >= 500 && !readsOnly(method, path)) throw new UnknownOutcomeError()

  const error = payload?.error
  if (!error && response.status >= 500) throw unreachable(response.status)
  if (error?.code === 'UNAUTHENTICATED') unauthenticated()
  if (STALE.includes(error?.code)) stale()
  const message = error?.code === 'CSRF_INVALID' ? 'Sesi diperbarui. Periksa nama pengguna di menu, lalu ulangi.' : (error?.message ?? 'Permintaan gagal.')
  throw new ApiError(response.status, error?.code ?? 'UNKNOWN', message, error?.details ?? [], error?.request_id)
}
