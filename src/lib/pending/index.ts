// Transaksi uang/stok disimpan SEBELUM dikirim. Bila hasilnya tidak diketahui,
// hanya key dan body yang sama persis yang boleh dikirim ulang.
import { api, ApiError } from '@/lib/api/client'

export type PendingKind = 'sale' | 'purchase' | 'opening' | 'adjustment' | 'unpack' | 'shift-open' | 'shift-close' | 'cash' | 'sale-return' | 'purchase-return' | 'purchase-correction'

export type PendingOp = {
  id: string
  userId: string
  /** Kode toko pembuatnya; diisi submit. */
  business?: string
  kind: PendingKind
  path: string
  key: string
  body: unknown
  label: string
  createdAt: string
}

const STORAGE_KEY = 'pos.pending.v1'
let currentBusiness = ''

/** Dipanggil saat sesi tampil, agar catatan baru ditandai usahanya. */
export function setPendingBusiness(code: string) {
  currentBusiness = code
}
const listeners = new Set<() => void>()

function read(): PendingOp[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PendingOp[]) : []
  } catch {
    return []
  }
}

function write(ops: PendingOp[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ops))
  listeners.forEach((listener) => listener())
}

export function subscribePending(listener: () => void) {
  listeners.add(listener)
  // Perubahan dari tab lain datang lewat event storage.
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener('storage', fromOtherTab)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', fromOtherTab)
  }
}

export const listPending = (userId: string) => read().filter((op) => op.userId === userId)
/** Pengguna lain pada usaha yang sama; usaha lain di perangkat ini tidak ditampilkan. */
export const listOthers = (userId: string, business: string) => read().filter((op) => op.userId !== userId && op.business === business)

export function discard(id: string) {
  write(read().filter((op) => op.id !== id))
}

const randomKey = () => `${Date.now().toString(36)}-${crypto.randomUUID()}`

async function send<T>(op: PendingOp, notRecorded: (error: ApiError) => boolean): Promise<T> {
  try {
    const result = await api<T>('POST', op.path, { body: op.body, idempotencyKey: op.key })
    discard(op.id)
    return result.data
  } catch (error) {
    if (error instanceof ApiError && notRecorded(error)) discard(op.id)
    throw error
  }
}

/**
 * Kirim ulang: hanya penolakan dari aturan bisnis (409/422) yang membuktikan
 * transaksi asli tidak tercatat. 401, 403, 429 dan konflik key dijawab sebelum
 * server memeriksa key, jadi catatannya harus tetap disimpan.
 */
export const isDefiniteRejection = (error: unknown) =>
  error instanceof ApiError && (error.status === 409 || error.status === 422) && error.code !== 'IDEMPOTENCY_CONFLICT'

export const resend = <T>(op: PendingOp) => send<T>(op, isDefiniteRejection)

export async function submit<T>(input: Omit<PendingOp, 'id' | 'key' | 'createdAt'>): Promise<T> {
  const key = randomKey()
  const op: PendingOp = { ...input, business: currentBusiness, id: key, key, createdAt: new Date().toISOString() }
  try {
    write([...read(), op])
  } catch {
    throw new Error('Tidak dikirim: penyimpanan perangkat tidak bisa ditulis. Kosongkan data situs lain lalu coba lagi.')
  }
  // Pengiriman pertama: 4xx apa pun berarti tidak ada yang tertulis.
  return send<T>(op, () => true)
}
