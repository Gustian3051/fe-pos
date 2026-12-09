'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, TextInput, useAction } from '@/components/form/fields'
import { ErrorNote } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api } from '@/lib/api/client'
import type { Product, ProductionOrder } from '@/lib/api/types'
import { useDebounced } from '@/lib/useDebounced'
import { emptyForm, toProductionRequest, type ProductionForm as Form } from './model'

function ProductPicker({ onPick }: { onPick: (unitId: string, productName: string, unitName: string) => void }) {
  const [search, setSearch] = useState('')
  const term = useDebounced(search.trim(), 250)
  const query = useQuery({
    queryKey: ['production-picker', term],
    queryFn: () => api<Product[]>('GET', `/products?limit=20&search=${encodeURIComponent(term)}`),
    enabled: term.length > 0,
  })
  return (
    <div className="space-y-2">
      <Field label="Produk">
        <TextInput aria-label="Cari produk POOL" placeholder="Cari produk (nama atau SKU)" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Field>
      {term && query.data?.data.length === 0 && <p className="text-sm text-muted-foreground">Tidak ditemukan.</p>}
      {term && (
        <ul className="flex flex-wrap gap-2">
          {query.data?.data
            .filter((p) => p.inventory_mode === 'POOL' && p.is_active)
            .flatMap((p) =>
              p.units.filter((u) => u.is_active).map((u) => (
                <li key={u.id}>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 text-sm"
                    onClick={() => {
                      onPick(u.id, p.name, u.unit_name)
                      setSearch('')
                    }}
                  >
                    {p.name} — {u.unit_name}
                  </Button>
                </li>
              )),
            )}
        </ul>
      )}
    </div>
  )
}

export function ProductionForm({ onDone }: { onDone: (id: string) => void }) {
  const client = useQueryClient()
  const action = useAction()
  const [form, setForm] = useState<Form>(emptyForm())
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    action.run(async () => {
      const body = toProductionRequest(form)
      const res = await api<ProductionOrder>('POST', '/production-orders', { body })
      await client.invalidateQueries({ queryKey: ['production-orders'] })
      onDone(res.data.id)
    })
  }

  return (
    <Card className="p-4">
      <form className="space-y-4" onSubmit={submit}>
        <ProductPicker onPick={(unitId, productName, unitName) => set({ productUnitId: unitId, productName, unitName })} />
        {form.productUnitId && (
          <p className="text-sm font-semibold">
            Dipilih: {form.productName} — {form.unitName}
          </p>
        )}
        <Field label="Jumlah diproduksi">
          <TextInput value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} required />
        </Field>
        <Field label="Tanggal produksi">
          <TextInput type="datetime-local" value={form.producedAt} onChange={(e) => set({ producedAt: e.target.value })} required />
        </Field>
        <Field label="Catatan (opsional)">
          <TextInput value={form.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={500} />
        </Field>
        <ErrorNote error={action.error} />
        <Button type="submit" disabled={action.busy || !form.productUnitId} className="h-11">
          {action.busy ? 'Memproses...' : 'Produksi sekarang'}
        </Button>
      </form>
    </Card>
  )
}
