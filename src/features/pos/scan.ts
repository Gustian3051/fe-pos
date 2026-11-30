import { api, ApiError } from '@/lib/api/client'
import type { Product, ProductUnit } from '@/lib/api/types'
import type { CartLine } from './cart'

export const toLine = (product: Product, unit: ProductUnit, qty = unit.quantity_step): CartLine => ({
  productId: product.id,
  productUnitId: unit.id,
  name: product.name,
  unit: unit.unit_name,
  qty,
  step: unit.quantity_step,
  priceRp: unit.selling_price_rp!,
})

export const sellable = (product: Product) =>
  product.is_active ? product.units.filter((u) => u.is_active && u.is_sellable && u.selling_price_rp) : []

/** Barcode persis → baris keranjang; null bila bukan barcode yang bisa dijual. */
export async function resolveBarcode(text: string): Promise<CartLine | null> {
  try {
    const { data } = await api<{ product_unit_id: string; product: Product }>('GET', `/products/lookup?barcode=${encodeURIComponent(text.trim())}`)
    const unit = sellable(data.product).find((u) => u.id === data.product_unit_id)
    return unit ? toLine(data.product, unit) : null
  } catch (error) {
    // 404: bukan barcode. 422: teks berspasi, berarti pencarian nama.
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null
    throw error
  }
}

/** Memproses scan satu per satu sehingga urutan tetap walau jaringan tidak rata. */
export function createScanQueue(
  resolve: (text: string) => Promise<CartLine | null>,
  onLine: (line: CartLine) => void,
  onMiss: (text: string, error?: unknown) => void,
  onPending: (count: number) => void = () => {},
) {
  let tail = Promise.resolve()
  let pending = 0
  return (text: string) => {
    onPending(++pending)
    tail = tail.then(async () => {
      try {
        const line = await resolve(text)
        if (line) onLine(line)
        else onMiss(text)
      } catch (error) {
        onMiss(text, error)
      } finally {
        onPending(--pending)
      }
    })
  }
}
