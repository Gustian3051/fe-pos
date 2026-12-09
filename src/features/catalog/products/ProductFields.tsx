'use client'

import { Check, Field, Select, TextInput } from '@/components/form/fields'
import type { Brand, Category } from '@/lib/api/types'
import { CLASS_LABELS } from '../masters/panels'
import type { ProductForm } from './model'

type Props = {
  form: ProductForm
  onChange: (form: ProductForm) => void
  categories: Category[]
  brands: Brand[]
  /** Bila diisi, hanya kategori kelas ini yang boleh dipilih (tanpa izin kepatuhan). */
  lockClass?: string
}

export function ProductFields({ form, onChange, categories, brands, lockClass }: Props) {
  const set = (patch: Partial<ProductForm>) => onChange({ ...form, ...patch })
  const classOf = (id: string) => categories.find((c) => c.id === id)?.regulatory_class
  // Kode kemasan milik kelas lama tidak boleh ikut terkirim.
  const setCategory = (categoryId: string) =>
    set({ categoryId, ...(classOf(categoryId) !== classOf(form.categoryId) && { rows: form.rows.map((r) => ({ ...r, code: '' })) }) })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="SKU">
        <TextInput value={form.sku} onChange={(e) => set({ sku: e.target.value })} required />
      </Field>
      <Field label="Nama produk">
        <TextInput value={form.name} onChange={(e) => set({ name: e.target.value })} required />
      </Field>
      <Field label="Kategori">
        <Select value={form.categoryId} onChange={(e) => setCategory(e.target.value)} required>
          <option value="">Pilih…</option>
          {categories.filter((c) => c.is_active || c.id === form.categoryId).map((c) => (
            <option key={c.id} value={c.id} disabled={lockClass !== undefined && c.regulatory_class !== lockClass}>
              {c.name}
              {c.regulatory_class !== 'GENERAL' ? ` — ${CLASS_LABELS[c.regulatory_class]}` : ''}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Merek">
        <Select value={form.brandId} onChange={(e) => set({ brandId: e.target.value })}>
          <option value="">Tanpa merek</option>
          {brands.filter((b) => b.is_active || b.id === form.brandId).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Stok minimum (dalam satuan dasar)">
        <TextInput inputMode="decimal" value={form.minimum} onChange={(e) => set({ minimum: e.target.value })} />
      </Field>
      <Check label="Produk aktif" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
    </div>
  )
}

const MODE_HINTS: Record<string, string> = {
  PACKAGED: 'Kemasan fisik: dus harus dibuka sebelum dijual per sachet.',
  POOL: 'Curah: satu saldo, satuan lain hanya takaran.',
  RECIPE: 'Racikan: stok bahan dikurangi otomatis saat terjual; atur bahan di detail produk.',
}

export function ModeField({ form, onChange, disabled }: { form: ProductForm; onChange: (form: ProductForm) => void; disabled?: boolean }) {
  return (
    <Field label="Cara menyimpan stok" hint={MODE_HINTS[form.mode] ?? ''}>
      <Select value={form.mode} disabled={disabled} onChange={(e) => onChange({ ...form, mode: e.target.value as ProductForm['mode'] })}>
        <option value="PACKAGED">Kemasan fisik</option>
        <option value="POOL">Curah (timbang atau takar)</option>
        <option value="RECIPE">Racikan (dari bahan baku)</option>
      </Select>
    </Field>
  )
}
