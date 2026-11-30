import { computeFactors, describeChain, emptyRow, formFromProduct, toConfigRequest, toProductRequest, type ProductForm, type UnitRow } from './model'
import type { Product } from '@/lib/api/types'

const row = (unitId: string, patch: Partial<UnitRow> = {}): UnitRow => ({ ...emptyRow(), unitId, ...patch })

const coffee: UnitRow[] = [
  row('sachet', { price: '2.000', barcodes: '0012345\n  ' }),
  row('renceng', { childUnitId: 'sachet', childCount: '10', price: '18000' }),
  row('dus', { childUnitId: 'renceng', childCount: '10', price: '165000' }),
]

const form = (patch: Partial<ProductForm> = {}): ProductForm => ({
  sku: 'KOPI', name: 'Kopi', categoryId: 'c', brandId: '', mode: 'PACKAGED', baseUnitId: 'sachet', minimum: '50', isActive: true, rows: coffee, ...patch,
})

const all = { pricing: true, compliance: true, restricted: false }

describe('model produk', () => {
  it('menghitung faktor dari isi kemasan', () => {
    expect(computeFactors('PACKAGED', 'sachet', coffee).map((r) => r.factor)).toEqual(['1', '10', '100'])
  })

  it('memberi faktor kosong untuk siklus atau isi yang belum lengkap', () => {
    const cycle = [row('a'), row('b', { childUnitId: 'c', childCount: '2' }), row('c', { childUnitId: 'b', childCount: '2' })]
    expect(computeFactors('PACKAGED', 'a', cycle).map((r) => r.factor)).toEqual(['1', '', ''])
    expect(computeFactors('PACKAGED', 'a', [row('a'), row('b', { childUnitId: 'a', childCount: '1' })])[1].factor).toBe('')
  })

  it('menampilkan susunan kemasan', () => {
    const names = { sachet: 'sachet', renceng: 'renceng', dus: 'dus' }
    expect(describeChain('sachet', coffee, names)).toBe('1 dus = 10 renceng = 100 sachet')
  })

  it('menyusun permintaan buat produk', () => {
    const body = toProductRequest(form(), all)
    expect(body.units).toEqual([
      { unit_id: 'sachet', factor: '1', quantity_step: '1', selling_price_rp: '2000', is_sellable: true, is_purchasable: true, is_active: true, barcodes: ['0012345'] },
      { unit_id: 'renceng', factor: '10', quantity_step: '1', selling_price_rp: '18000', is_sellable: true, is_purchasable: true, is_active: true, barcodes: [] },
      { unit_id: 'dus', factor: '100', quantity_step: '1', selling_price_rp: '165000', is_sellable: true, is_purchasable: true, is_active: true, barcodes: [] },
    ])
    expect(body.packaging_edges).toEqual([
      { parent_unit_id: 'renceng', child_unit_id: 'sachet', child_count: '10' },
      { parent_unit_id: 'dus', child_unit_id: 'renceng', child_count: '10' },
    ])
    expect(body).toMatchObject({ sku: 'KOPI', brand_id: null, minimum_base_qty: '50', inventory_mode: 'PACKAGED' })
  })

  it('tidak mengirim harga atau kode tanpa izin', () => {
    const body = toProductRequest(form(), { pricing: false, compliance: false, restricted: true })
    expect(body.units.some((u) => 'selling_price_rp' in u || 'restricted_packaging_code' in u)).toBe(false)
  })

  it('curah memakai faktor dan step yang diketik, tanpa susunan', () => {
    const rice = [row('g'), row('kg', { factor: '1.000', step: '0,25', price: '15000' })]
    const body = toProductRequest(form({ mode: 'POOL', baseUnitId: 'g', rows: rice, minimum: '' }), all)
    expect(body.units.map((u) => [u.factor, u.quantity_step])).toEqual([['1', '1'], ['1000', '0.25']])
    expect(body.packaging_edges).toEqual([])
    expect(body.minimum_base_qty).toBe('0')
  })

  it('menolak isian yang tidak sah dengan pesan jelas', () => {
    expect(() => toProductRequest(form({ rows: [row('renceng')] }), all)).toThrow('satuan dasar')
    expect(() => toProductRequest(form({ rows: [coffee[0], row('dus')] }), all)).toThrow('isi kemasan')
    expect(() => toProductRequest(form({ rows: [row('sachet', { price: '1,5' })] }), all)).toThrow('Harga')
  })

  it('ubah konfigurasi: satuan lama tanpa harga dan barcode', () => {
    const product = {
      base_unit_id: 'sachet', inventory_mode: 'PACKAGED',
      units: [{ id: 'pu1', unit_id: 'sachet', factor: '1', quantity_step: '1', selling_price_rp: '2000', is_sellable: true, is_purchasable: true, is_active: true, restricted_packaging_code: null, barcodes: [] }],
      packaging_edges: [], sku: 'KOPI', name: 'Kopi', category_id: 'c', brand_id: null, minimum_base_qty: '0', is_active: true,
    } as unknown as Product
    const editing = formFromProduct(product)
    editing.rows.push(row('dus', { childUnitId: 'sachet', childCount: '40', price: '125000', barcodes: '99' }))
    const body = toConfigRequest(editing, all, product)
    expect(body.units[0]).not.toHaveProperty('selling_price_rp')
    expect(body.units[0]).not.toHaveProperty('barcodes')
    expect(body.units[1]).toMatchObject({ selling_price_rp: '125000', barcodes: ['99'], factor: '40' })
  })
})
