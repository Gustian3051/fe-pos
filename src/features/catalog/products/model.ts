// Menerjemahkan isian editor menjadi permintaan API. Validasi sebenarnya ada di
// backend (BR-02/BR-04); di sini hanya yang membuat pesan lebih jelas.
import Decimal from 'decimal.js'
import type { Product } from '@/lib/api/types'
import { parseMoneyInput, parseQtyInput } from '@/lib/money'

export type Mode = 'POOL' | 'PACKAGED' | 'RECIPE'

export type UnitRow = {
  unitId: string
  childUnitId: string
  childCount: string
  factor: string
  step: string
  price: string
  sellable: boolean
  purchasable: boolean
  active: boolean
  barcodes: string
  code: string
}

export type ProductForm = {
  sku: string
  name: string
  categoryId: string
  brandId: string
  mode: Mode
  baseUnitId: string
  minimum: string
  isActive: boolean
  rows: UnitRow[]
}

export type Abilities = { pricing: boolean; compliance: boolean; restricted: boolean }

/** Salinan be-pos/internal/compliance/rules.go; server tetap yang menentukan. */
export const PACKAGING_CODES: Record<string, string[]> = {
  TOBACCO: ['PACK', 'CARTON'],
  CIGAR: ['STICK', 'PACK', 'BOX'],
  E_CIGARETTE: ['DEVICE', 'CARTRIDGE', 'BOTTLE', 'PACK'],
}

export const emptyRow = (): UnitRow => ({
  unitId: '', childUnitId: '', childCount: '', factor: '', step: '1', price: '', sellable: true, purchasable: true, active: true, barcodes: '', code: '',
})

export const emptyForm = (): ProductForm => ({
  sku: '', name: '', categoryId: '', brandId: '', mode: 'PACKAGED', baseUnitId: '', minimum: '0', isActive: true, rows: [emptyRow()],
})

export function computeFactors(mode: Mode, baseUnitId: string, rows: UnitRow[]): UnitRow[] {
  if (mode === 'POOL' || mode === 'RECIPE') return rows.map((r) => (r.unitId === baseUnitId ? { ...r, factor: '1' } : r))
  const byUnit = new Map(rows.map((r) => [r.unitId, r]))
  const factor = (unitId: string, seen: Set<string>): string => {
    if (unitId === baseUnitId) return '1'
    const row = byUnit.get(unitId)
    if (!row || seen.has(unitId) || !/^\d+$/.test(row.childCount) || Number(row.childCount) <= 1) return ''
    const child = factor(row.childUnitId, new Set(seen).add(unitId))
    return child ? new Decimal(child).times(row.childCount).toFixed() : ''
  }
  return rows.map((r) => ({ ...r, factor: factor(r.unitId, new Set()) }))
}

/** "1 dus = 10 renceng = 100 sachet" untuk kemasan terbesar. */
export function describeChain(baseUnitId: string, rows: UnitRow[], names: Record<string, string>) {
  const computed = computeFactors('PACKAGED', baseUnitId, rows).filter((r) => r.factor)
  const top = computed.reduce<UnitRow | undefined>((best, r) => (!best || new Decimal(r.factor).gt(best.factor) ? r : best), undefined)
  if (!top || top.unitId === baseUnitId) return ''
  const parts = [`1 ${names[top.unitId] ?? '?'}`]
  for (let row = computed.find((r) => r.unitId === top.childUnitId); row; row = computed.find((r) => r.unitId === row!.childUnitId)) {
    parts.push(`${new Decimal(top.factor).div(row.factor).toFixed()} ${names[row.unitId] ?? '?'}`)
    if (row.unitId === baseUnitId) break
  }
  return parts.join(' = ')
}

const barcodeList = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)

function qty(label: string, input: string) {
  const value = parseQtyInput(input)
  if (value === null) throw new Error(`${label} bukan angka yang sah.`)
  return value
}

/** `existing`: satuan yang sudah tersimpan beserta kode kemasannya. */
function unitInputs(form: ProductForm, can: Abilities, existing: Map<string, string>) {
  if (!form.rows.some((r) => r.unitId === form.baseUnitId)) throw new Error('Pilih satuan dasar yang ada di daftar satuan.')
  return computeFactors(form.mode, form.baseUnitId, form.rows).map((r) => {
    if (!r.unitId) throw new Error('Setiap baris satuan harus dipilih.')
    const isBase = r.unitId === form.baseUnitId
    if (form.mode === 'PACKAGED' && !isBase && !r.factor) throw new Error('Lengkapi isi kemasan (jumlah lebih dari 1, tanpa putaran).')
    const unit: Record<string, unknown> = {
      unit_id: r.unitId,
      factor: isBase ? '1' : form.mode === 'PACKAGED' ? r.factor : qty('Faktor', r.factor),
      quantity_step: form.mode === 'PACKAGED' ? '1' : qty('Step', r.step),
    }
    if (!existing.has(r.unitId)) {
      if (can.pricing && r.price.trim()) {
        const price = parseMoneyInput(r.price)
        if (price === null) throw new Error('Harga jual harus rupiah bulat.')
        unit.selling_price_rp = price
      }
      unit.barcodes = barcodeList(r.barcodes)
    }
    unit.is_sellable = r.sellable
    unit.is_purchasable = r.purchasable
    unit.is_active = r.active
    // Tanpa field ini server mempertahankan kode lama; "" yang menghapusnya.
    if (can.compliance && can.restricted && (r.code || existing.get(r.unitId))) unit.restricted_packaging_code = r.code
    return unit
  })
}

const edges = (form: ProductForm) =>
  form.mode === 'PACKAGED'
    ? form.rows.filter((r) => r.unitId !== form.baseUnitId).map((r) => ({ parent_unit_id: r.unitId, child_unit_id: r.childUnitId, child_count: r.childCount }))
    : []

export function toProductRequest(form: ProductForm, can: Abilities) {
  const units = unitInputs(form, can, new Map())
  return {
    sku: form.sku.trim(),
    name: form.name.trim(),
    category_id: form.categoryId,
    brand_id: form.brandId || null,
    base_unit_id: form.baseUnitId,
    inventory_mode: form.mode,
    minimum_base_qty: form.minimum.trim() ? qty('Stok minimum', form.minimum) : '0',
    is_active: form.isActive,
    units,
    packaging_edges: edges(form),
  }
}

export function toConfigRequest(form: ProductForm, can: Abilities, product: Product) {
  return {
    base_unit_id: form.baseUnitId,
    inventory_mode: form.mode,
    units: unitInputs(form, can, new Map(product.units.map((u) => [u.unit_id, u.restricted_packaging_code ?? '']))),
    packaging_edges: edges(form),
  }
}

// Desimal server memakai titik; isian membacanya gaya Indonesia, jadi "1.125"
// harus ditampilkan "1,125" agar tidak terbaca seribu seratus dua puluh lima.
const typed = (value: string) => value.replace('.', ',')

export function formFromProduct(product: Product): ProductForm {
  const unitOf = new Map(product.units.map((u) => [u.id, u.unit_id]))
  return {
    sku: product.sku,
    name: product.name,
    categoryId: product.category_id,
    brandId: product.brand_id ?? '',
    mode: product.inventory_mode as Mode,
    baseUnitId: product.base_unit_id,
    minimum: typed(product.minimum_base_qty),
    isActive: product.is_active,
    rows: product.units.map((u) => {
      const edge = product.packaging_edges.find((e) => e.parent_product_unit_id === u.id)
      return {
        unitId: u.unit_id,
        childUnitId: edge ? (unitOf.get(edge.child_product_unit_id) ?? '') : '',
        childCount: edge?.child_count ?? '',
        factor: product.inventory_mode === 'POOL' || product.inventory_mode === 'RECIPE' ? typed(u.factor) : u.factor,
        step: typed(u.quantity_step),
        price: u.selling_price_rp ?? '',
        sellable: u.is_sellable,
        purchasable: u.is_purchasable,
        active: u.is_active,
        barcodes: '',
        code: u.restricted_packaging_code ?? '',
      }
    }),
  }
}
