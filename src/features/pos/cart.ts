// Keranjang disimpan per pengguna agar selamat dari sesi habis dan muat ulang,
// tetapi tidak terlihat oleh pengguna lain di perangkat yang sama.
import { createStore, type StoreApi } from 'zustand/vanilla'
import { addQty, isStep, parseQtyInput } from '@/lib/money'

export type CartLine = {
  productId: string
  productUnitId: string
  name: string
  unit: string
  qty: string
  step: string
  priceRp: string
}

export type Cart = {
  lines: CartLine[]
  add: (line: CartLine) => void
  setQty: (productUnitId: string, input: string) => boolean
  remove: (productUnitId: string) => void
  /** Harga di keranjang mengikuti hitungan server. */
  reprice: (prices: Record<string, string>) => void
  clear: () => void
}

const key = (userId: string) => `pos.cart.${userId}`
const stores = new Map<string, StoreApi<Cart>>()

function load(userId: string): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '[]') as CartLine[]
  } catch {
    return []
  }
}

function save(userId: string, lines: CartLine[]) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(lines))
  } catch {
    // Keranjang tetap ada di memori; hanya tidak bertahan setelah muat ulang.
  }
}

export function cartFor(userId: string): StoreApi<Cart> {
  let store = stores.get(userId)
  if (store) return store
  store = createStore<Cart>((set, get) => {
    const put = (lines: CartLine[]) => {
      save(userId, lines)
      set({ lines })
    }
    return {
      lines: load(userId),
      add: (line) => {
        const lines = get().lines
        const existing = lines.find((l) => l.productUnitId === line.productUnitId)
        put(existing ? lines.map((l) => (l === existing ? { ...line, qty: addQty(l.qty, line.qty) } : l)) : [...lines, line])
      },
      setQty: (productUnitId, input) => {
        const qty = parseQtyInput(input)
        const line = get().lines.find((l) => l.productUnitId === productUnitId)
        if (!line || qty === null || !isStep(qty, line.step)) return false
        put(get().lines.map((l) => (l === line ? { ...l, qty } : l)))
        return true
      },
      remove: (productUnitId) => put(get().lines.filter((l) => l.productUnitId !== productUnitId)),
      reprice: (prices) => put(get().lines.map((l) => (prices[l.productUnitId] ? { ...l, priceRp: prices[l.productUnitId] } : l))),
      clear: () => put([]),
    }
  })
  stores.set(userId, store)
  return store
}

/** Isi keranjang yang tersimpan sekarang (bisa diubah tab lain). */
export const storedCart = (userId: string) => load(userId)

// Tab lain mengubah keranjang: ikuti, agar yang sudah dijual tidak dijual lagi.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    for (const [userId, store] of stores) {
      if (event.key === key(userId) || event.key === null) store.setState({ lines: load(userId) })
    }
  })
}

/** Untuk pengujian: melupakan keadaan di memori seperti memuat ulang halaman. */
export const resetCartCache = () => stores.clear()
