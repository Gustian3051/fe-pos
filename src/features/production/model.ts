import { parseQtyInput } from '@/lib/money'

export type ProductionForm = {
  productUnitId: string
  productName: string
  unitName: string
  quantity: string
  notes: string
  producedAt: string
}

export const emptyForm = (): ProductionForm => ({
  productUnitId: '',
  productName: '',
  unitName: '',
  quantity: '1',
  notes: '',
  producedAt: new Date().toISOString().slice(0, 16),
})

export function toProductionRequest(form: ProductionForm) {
  if (!form.productUnitId) throw new Error('Pilih produk yang akan diproduksi.')
  const quantity = parseQtyInput(form.quantity)
  if (!quantity || quantity === '0') throw new Error('Jumlah tidak sah.')
  if (!form.producedAt) throw new Error('Tanggal produksi wajib diisi.')
  return {
    product_unit_id: form.productUnitId,
    quantity,
    notes: form.notes.trim(),
    produced_at: new Date(form.producedAt).toISOString(),
  }
}
