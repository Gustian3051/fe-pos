'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, FormDialog, Select, TextInput } from '@/components/form/fields'
import { ErrorNote } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { useSession } from '@/features/auth/session'
import { useDrawer } from '@/features/shift/useDrawer'
import { api } from '@/lib/api/client'
import { formatQty, formatRp, parseQtyInput, subMoney } from '@/lib/money'
import { submitOrDefer } from '@/lib/pending/useDeferred'
import { useDebounced } from '@/lib/useDebounced'

export type ReturnableItem = { id: string; product_name: string; unit_name: string; quantity: string; returned_qty: string }
type Line = { sale_item_id: string; quantity: string; condition: 'SELLABLE' | 'DAMAGED' }

const CONDITIONS = [
  { value: 'SELLABLE', label: 'Layak jual' },
  { value: 'DAMAGED', label: 'Rusak' },
] as const

export const remaining = (item: { quantity: string; returned_qty: string }) => subMoney(item.quantity, item.returned_qty)

export function ReturnDialog({ saleId, number, items, onClose }: { saleId: string; number: string; items: ReturnableItem[]; onClose: () => void }) {
  const { user } = useSession()
  const client = useQueryClient()
  const open = items.filter((it) => remaining(it) !== '0')
  const [input, setInput] = useState<Record<string, string>>({})
  const [method, setMethod] = useState('CASH')
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')
  const drawer = useDrawer(method === 'CASH')

  // Hanya isian yang sah; isian salah ditolak saat disimpan.
  const lines = open.flatMap((it) =>
    CONDITIONS.flatMap(({ value }): Line[] => {
      const quantity = parseQtyInput(input[`${it.id}:${value}`] ?? '')
      return quantity && quantity !== '0' ? [{ sale_item_id: it.id, quantity, condition: value }] : []
    }),
  )
  const preview = (body: Line[]) =>
    api<{ total_rp: string }>('POST', `/sales/${saleId}/returns/preview`, { body: { items: body } }).then((r) => r.data.total_rp)
  const key = useDebounced(JSON.stringify(lines), 300)
  const total = useQuery({ queryKey: ['return-preview', saleId, key], queryFn: () => preview(JSON.parse(key) as Line[]), enabled: key !== '[]', retry: false })
  const shown = key === JSON.stringify(lines) ? total.data : undefined

  const submit = async () => {
    const invalid = Object.values(input).some((v) => v.trim() !== '' && parseQtyInput(v) === null)
    if (invalid || lines.length === 0) throw new Error('Isi jumlah yang diretur dengan angka yang benar.')
    if (!reason.trim()) throw new Error('Alasan wajib diisi.')
    if (method !== 'CASH' && !reference.trim()) throw new Error('Nomor referensi wajib diisi.')
    const shift = method === 'CASH' ? drawer.require() : null
    const current = await preview(lines)
    if (current !== shown) {
      await client.invalidateQueries({ queryKey: ['return-preview', saleId] })
      throw new Error(`Periksa uang kembali (${formatRp(current)}), lalu tekan sekali lagi.`)
    }
    await submitOrDefer({
      userId: user.id,
      kind: 'sale-return',
      path: `/sales/${saleId}/returns`,
      body: {
        reason: reason.trim(),
        items: lines,
        expected_total_rp: current,
        cashier_session_id: shift,
        payments: [{ method, amount_rp: current, ...(method !== 'CASH' && { external_reference: reference.trim() }) }],
      },
      label: `Retur ${number} ${formatRp(current)}`,
    })
    await client.invalidateQueries()
  }

  return (
    <FormDialog title={`Retur ${number}`} submitLabel="Proses retur" wide onClose={onClose} onSubmit={submit}>
      {open.map((it) => (
        <fieldset key={it.id} className="space-y-2 rounded-xl border bg-muted/50 p-3">
          <legend className="px-1 text-sm font-semibold">
            {it.product_name} · sisa {formatQty(remaining(it))} {it.unit_name}
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {CONDITIONS.map(({ value, label }) => (
              <Field key={value} label={`${label}: ${it.product_name} (${it.unit_name})`}>
                <TextInput
                  inputMode="decimal"
                  value={input[`${it.id}:${value}`] ?? ''}
                  onChange={(e) => setInput({ ...input, [`${it.id}:${value}`]: e.target.value })}
                />
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
      <Alert tone="info">
        <p>Barang layak jual masuk stok lagi; barang rusak dicatat sebagai kerugian.</p>
      </Alert>
      <p className="flex items-baseline justify-between gap-2 rounded-xl bg-accent px-4 py-3 text-lg text-accent-foreground">
        Uang kembali <strong>{shown ? formatRp(shown) : '—'}</strong>
      </p>
      <ErrorNote error={lines.length > 0 ? total.error : null} />
      <Field label="Uang kembali lewat">
        <Select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="CASH">Tunai dari laci</option>
          <option value="QRIS">QRIS</option>
          <option value="TRANSFER">Transfer</option>
        </Select>
      </Field>
      {method === 'CASH' ? (
        drawer.field
      ) : (
        <Field label="Nomor referensi">
          <TextInput maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
      )}
      <Field label="Alasan retur">
        <TextInput maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Field>
    </FormDialog>
  )
}
