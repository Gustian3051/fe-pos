'use client'

import { Check, Plus, Trash2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Field, Select, TextInput, useAction } from '@/components/form/fields'
import { ErrorNote } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/features/auth/session'
import { useCurrentShift } from '@/features/shift/useCurrentShift'
import { api } from '@/lib/api/client'
import type { Balance, Product, Supplier } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'
import { formatRp } from '@/lib/money'
import { submitOrDefer, useHasPending } from '@/lib/pending/useDeferred'
import { useDebounced } from '@/lib/useDebounced'
import { paymentsRemaining, purchaseTotal, toPurchaseRequest, type PaymentRow, type PurchaseForm as Form, type PurchaseLine } from './model'

function ProductPicker({ onPick }: { onPick: (line: PurchaseLine) => void }) {
  const [search, setSearch] = useState('')
  const term = useDebounced(search.trim(), 250)
  const query = useQuery({
    queryKey: ['purchase-picker', term],
    queryFn: () => api<Product[]>('GET', `/products?limit=20&search=${encodeURIComponent(term)}`),
    enabled: term.length > 0,
  })
  return (
    <div className="space-y-2">
      <TextInput aria-label="Cari barang yang dibeli" placeholder="Cari barang (nama, SKU, barcode)" value={search} onChange={(e) => setSearch(e.target.value)} />
      {term && query.data?.data.length === 0 && <p className="text-sm text-muted-foreground">Tidak ditemukan.</p>}
      {term && (
        <ul aria-label="Hasil pencarian barang" className="flex flex-wrap gap-2">
          {query.data?.data.flatMap((p) =>
            p.units.filter((u) => u.is_purchasable && u.is_active && p.is_active).map((u) => (
              <li key={u.id}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    onPick({ productId: p.id, productName: p.name, unitId: u.id, unitName: u.unit_name, quantity: '1', cost: '' })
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
      {term && query.data?.meta?.next_cursor && <p className="text-sm text-muted-foreground">Masih ada hasil lain. Ketik lebih spesifik.</p>}
    </div>
  )
}

export function PurchaseForm({ onDone }: { onDone: (id: string | null) => void }) {
  const { can, user } = useSession()
  const client = useQueryClient()
  const suppliers = useAll<Supplier>('/suppliers')
  const { shift } = useCurrentShift(can('cashier.open'))
  const blocked = useHasPending(user.id, ['purchase'])
  const action = useAction()
  const [form, setForm] = useState<Form>({ supplierId: '', invoice: '', lines: [], payments: [{ method: 'TRANSFER', amount: '', source: '', reference: '' }] })
  const total = purchaseTotal(form.lines)
  const remaining = paymentsRemaining(total, form.payments)
  const setLine = (i: number, patch: Partial<PurchaseLine>) => setForm({ ...form, lines: form.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const setPayment = (i: number, patch: Partial<PaymentRow>) => setForm({ ...form, payments: form.payments.map((p, j) => (j === i ? { ...p, ...patch } : p)) })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void action.run(async () => {
      const ids = [...new Set(form.lines.map((l) => l.productId))]
      const versions: Record<string, string> = {}
      if (ids.length > 0) {
        const { data } = await api<Balance[]>('GET', `/inventory?limit=100&${ids.map((id) => `product_id=${id}`).join('&')}`)
        for (const b of data) versions[b.product_id] = b.version
      }
      const body = toPurchaseRequest(form, versions, shift?.id ?? null)
      const result = await submitOrDefer<{ id: string }>({ userId: user.id, kind: 'purchase', path: '/purchases', body, label: `Pembelian ${formatRp(total)}` })
      await client.invalidateQueries()
      onDone(result?.id ?? null)
    })
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-4">
      <Card title="1. Supplier">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Supplier">
          <Select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
            <option value="">Pilih…</option>
            {suppliers.data?.filter((s) => s.is_active).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nomor faktur supplier (opsional)">
          <TextInput maxLength={100} value={form.invoice} onChange={(e) => setForm({ ...form, invoice: e.target.value })} />
        </Field>
      </div>
      </Card>

      <Card title="2. Barang yang dibeli">
      <ProductPicker onPick={(line) => setForm((f) => ({ ...f, lines: [...f.lines, line] }))} />
      {form.lines.map((line, i) => (
        <div key={i} role="group" aria-label={`Barang ${i + 1}`} className="grid gap-2 rounded-xl border bg-muted/50 p-3 sm:grid-cols-[1fr_7rem_11rem_auto] sm:items-end">
          <p className="font-medium">
            {line.productName} — {line.unitName}
          </p>
          <Field label="Jumlah">
            <TextInput inputMode="decimal" value={line.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} />
          </Field>
          <Field label="Total harga beli (Rp)">
            <TextInput inputMode="numeric" value={line.cost} onChange={(e) => setLine(i, { cost: e.target.value })} />
          </Field>
          <Button type="button" variant="outline" className="h-11" aria-label={`Hapus barang ${i + 1}`} onClick={() => setForm({ ...form, lines: form.lines.filter((_, j) => j !== i) })}>
            <Trash2 aria-hidden />
            Hapus
          </Button>
        </div>
      ))}
      <p className="rounded-xl bg-accent px-4 py-3 text-right text-xl font-extrabold text-accent-foreground">Total {formatRp(total)}</p>
      </Card>

      <Card title="3. Pembayaran">

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-muted-foreground">Pembayaran (lunas)</legend>
        {form.payments.map((p, i) => (
          <div key={i} role="group" aria-label={`Pembayaran ${i + 1}`} className="grid gap-2 rounded-xl border bg-muted/50 p-3 sm:grid-cols-3">
            <Field label="Metode">
              <Select value={p.method} onChange={(e) => setPayment(i, { method: e.target.value as PaymentRow['method'], source: e.target.value === 'CASH' ? 'EXTERNAL' : '' })}>
                <option value="TRANSFER">Transfer</option>
                <option value="QRIS">QRIS</option>
                <option value="CASH">Tunai</option>
              </Select>
            </Field>
            <Field label="Nominal (Rp)">
              <TextInput inputMode="numeric" value={p.amount} onChange={(e) => setPayment(i, { amount: e.target.value })} />
            </Field>
            {p.method === 'CASH' ? (
              <Field label="Sumber uang">
                <Select value={p.source} onChange={(e) => setPayment(i, { source: e.target.value as PaymentRow['source'] })}>
                  <option value="EXTERNAL">Di luar laci</option>
                  {can('cashier.open') && shift && <option value="REGISTER">Dari laci shift saya</option>}
                </Select>
              </Field>
            ) : (
              <Field label="Nomor referensi">
                <TextInput maxLength={100} value={p.reference} onChange={(e) => setPayment(i, { reference: e.target.value })} />
              </Field>
            )}
            {form.payments.length > 1 && (
              <Button type="button" variant="outline" className="h-11 sm:col-span-3 sm:justify-self-end" aria-label={`Hapus pembayaran ${i + 1}`} onClick={() => setForm({ ...form, payments: form.payments.filter((_, j) => j !== i) })}>
                <Trash2 aria-hidden />
                Hapus pembayaran
              </Button>
            )}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={() => setForm({ ...form, payments: [...form.payments, { method: 'CASH', amount: '', source: 'EXTERNAL', reference: '' }] })}>
            <Plus aria-hidden />
            Tambah pembayaran
          </Button>
          <p className={remaining === '0' ? 'text-muted-foreground' : 'font-semibold text-danger'}>Sisa belum dibayar {formatRp(remaining)}</p>
        </div>
      </fieldset>
      </Card>
      <ErrorNote error={action.error} />
      <Button type="submit" className="h-12 w-full sm:w-auto sm:px-8" disabled={action.busy || blocked}>
        <Check aria-hidden />
        {action.busy ? 'Menyimpan…' : 'Posting pembelian'}
      </Button>
    </form>
  )
}
