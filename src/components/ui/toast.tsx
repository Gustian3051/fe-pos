'use client'

import { CircleCheck } from 'lucide-react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

type Item = { id: number; text: string }

const store = createStore<{ items: Item[] }>(() => ({ items: [] }))
let next = 0

/**
 * Hanya untuk konfirmasi sukses ringan. Galat dan hasil yang belum pasti tidak
 * boleh lewat sini: toast hilang sendiri.
 */
export function toast(text: string) {
  const id = ++next
  store.setState((s) => ({ items: [...s.items, { id, text }] }))
  setTimeout(() => store.setState((s) => ({ items: s.items.filter((t) => t.id !== id) })), 3500)
}

export function Toaster() {
  const items = useStore(store, (s) => s.items)
  return (
    // Tidak menangkap klik atau fokus agar tidak mengganggu scanner.
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col items-end gap-2 print:hidden">
      {items.map((t) => (
        <p key={t.id} className="anim-rise flex items-center gap-2 rounded-xl border border-primary/30 bg-card px-4 py-3 text-sm font-semibold shadow-lg">
          <CircleCheck aria-hidden className="size-5 text-primary" />
          {t.text}
        </p>
      ))}
    </div>
  )
}
