'use client'

import { useSyncExternalStore } from 'react'
import { UnknownOutcomeError } from '@/lib/api/client'
import { listPending, subscribePending, submit, type PendingKind, type PendingOp } from '.'

const snapshot = () => (typeof window === 'undefined' ? '' : (localStorage.getItem('pos.pending.v1') ?? ''))

/** true bila pengguna masih punya transaksi sejenis yang hasilnya belum pasti. */
export function useHasPending(userId: string, kinds: PendingKind[]) {
  useSyncExternalStore(subscribePending, snapshot, () => '')
  return listPending(userId).some((op) => kinds.includes(op.kind))
}

/**
 * Mengirim transaksi. Bila hasilnya tidak diketahui, mengembalikan null: form
 * harus ditutup (mengirim ulang dari form akan memakai key baru) dan
 * penyelesaiannya lewat spanduk "Periksa lagi".
 */
export async function submitOrDefer<T>(input: Omit<PendingOp, 'id' | 'key' | 'createdAt'>): Promise<T | null> {
  try {
    return await submit<T>(input)
  } catch (error) {
    if (error instanceof UnknownOutcomeError) return null
    throw error
  }
}
