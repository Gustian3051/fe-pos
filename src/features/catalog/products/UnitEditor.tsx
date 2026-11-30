'use client'

import { Plus, Trash2 } from 'lucide-react'
import { Check, Field, Select, TextInput } from '@/components/form/fields'
import { Button } from '@/components/ui/button'
import type { MeasureUnit } from '@/lib/api/types'
import { computeFactors, describeChain, emptyRow, PACKAGING_CODES, type Abilities, type ProductForm, type UnitRow } from './model'

type Props = {
  form: ProductForm
  onChange: (form: ProductForm) => void
  units: MeasureUnit[]
  can: Abilities
  restrictedClass: string
  /** Satuan yang sudah tersimpan: harga dan barcode dikelola terpisah. */
  locked?: Set<string>
}

export function UnitEditor({ form, onChange, units, can, restrictedClass, locked = new Set() }: Props) {
  const names = Object.fromEntries(units.map((u) => [u.id, u.symbol]))
  const computed = computeFactors(form.mode, form.baseUnitId, form.rows)
  const set = (index: number, patch: Partial<UnitRow>) => onChange({ ...form, rows: form.rows.map((r, i) => (i === index ? { ...r, ...patch } : r)) })
  const chain = form.mode === 'PACKAGED' ? describeChain(form.baseUnitId, form.rows, names) : ''

  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 font-bold">Satuan jual dan beli</legend>
      {form.rows.map((row, i) => {
        const isBase = row.unitId !== '' && row.unitId === form.baseUnitId
        // Sebelum satuan dasar dipilih, baris pertama dianggap calon dasarnya.
        const baseLike = isBase || (!form.baseUnitId && i === 0)
        const existing = locked.has(row.unitId)
        const label = names[row.unitId] ?? `baris ${i + 1}`
        return (
          <div key={i} role="group" aria-label={`Satuan ${i + 1}`} className="space-y-2 rounded-xl border bg-muted/50 p-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <Field label="Satuan">
                <Select
                  value={row.unitId}
                  disabled={existing}
                  onChange={(e) => {
                    const wasBase = isBase
                    set(i, { unitId: e.target.value })
                    if (wasBase || !form.baseUnitId) onChange({ ...form, baseUnitId: e.target.value, rows: form.rows.map((r, j) => (j === i ? { ...r, unitId: e.target.value } : r)) })
                  }}
                >
                  <option value="">Pilih…</option>
                  {units.filter((u) => u.is_active || u.id === row.unitId).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </Select>
              </Field>
              {form.mode === 'PACKAGED' && !baseLike && (
                <>
                  <Field label="Berisi">
                    <TextInput inputMode="numeric" value={row.childCount} onChange={(e) => set(i, { childCount: e.target.value })} />
                  </Field>
                  <Field label="Dari satuan">
                    <Select value={row.childUnitId} onChange={(e) => set(i, { childUnitId: e.target.value })}>
                      <option value="">Pilih…</option>
                      {form.rows.filter((r, j) => j !== i && r.unitId).map((r) => (
                        <option key={r.unitId} value={r.unitId}>
                          {names[r.unitId]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Setara satuan dasar">
                    <TextInput value={computed[i].factor} readOnly tabIndex={-1} />
                  </Field>
                </>
              )}
              {form.mode === 'POOL' && !baseLike && (
                <Field label="Faktor ke satuan dasar">
                  <TextInput inputMode="decimal" value={row.factor} onChange={(e) => set(i, { factor: e.target.value })} />
                </Field>
              )}
              {form.mode === 'POOL' && (
                <Field label="Kelipatan jual (step)">
                  <TextInput inputMode="decimal" value={row.step} onChange={(e) => set(i, { step: e.target.value })} />
                </Field>
              )}
              {!existing && can.pricing && (
                <Field label="Harga jual">
                  <TextInput inputMode="numeric" value={row.price} onChange={(e) => set(i, { price: e.target.value })} />
                </Field>
              )}
              {can.restricted && can.compliance && (
                <Field label="Kode kemasan terbatas">
                  <Select value={row.code} onChange={(e) => set(i, { code: e.target.value })}>
                    <option value="">Tidak diisi</option>
                    {(PACKAGING_CODES[restrictedClass] ?? []).map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
            {!existing && (
              <Field label="Barcode (satu per baris)">
                <textarea className="min-h-11 w-full rounded-lg border border-input bg-card p-2 text-sm" rows={1} value={row.barcodes} onChange={(e) => set(i, { barcodes: e.target.value })} />
              </Field>
            )}
            {row.sellable && (!row.price.trim() ? (
              <p className="text-xs text-warning">Belum bisa dijual sebelum ada harga.</p>
            ) : can.restricted && can.compliance && !row.code ? (
              <p className="text-xs text-warning">Belum bisa dijual tanpa kode kemasan terbatas.</p>
            ) : null)}
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="base-unit" className="size-5" checked={isBase} disabled={!row.unitId} onChange={() => onChange({ ...form, baseUnitId: row.unitId })} />
                Satuan dasar
              </label>
              <Check label="Dijual" checked={row.sellable} onChange={(e) => set(i, { sellable: e.target.checked })} />
              <Check label="Dibeli" checked={row.purchasable} onChange={(e) => set(i, { purchasable: e.target.checked })} />
              <Check label="Aktif" checked={row.active} onChange={(e) => set(i, { active: e.target.checked })} />
              {form.rows.length > 1 && (
                <Button type="button" variant="outline" className="h-11" aria-label={`Hapus satuan ${label}`} onClick={() => onChange({ ...form, rows: form.rows.filter((_, j) => j !== i) })}>
                  <Trash2 aria-hidden />
                  Hapus
                </Button>
              )}
            </div>
          </div>
        )
      })}
      {chain && <p className="rounded-xl border border-primary/30 bg-accent p-3 font-bold text-accent-foreground">{chain}</p>}
      {!can.pricing && <p className="text-sm text-muted-foreground">Harga diisi oleh pengguna berizin harga; tanpa harga satuan belum bisa dijual.</p>}
      <Button type="button" variant="outline" className="h-11" onClick={() => onChange({ ...form, rows: [...form.rows, emptyRow()] })}>
        <Plus aria-hidden />
        Tambah satuan
      </Button>
    </fieldset>
  )
}
