// Pengembalian uang lewat lebih dari satu cara. Cara utama menerima sisanya,
// jadi alur satu cara tetap seperti biasa.
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRp, parseMoneyInput, subMoney, sumMoney } from '@/lib/money'
import { Field, Select, TextInput } from './fields'

export type RefundPart = { method: string; amount: string; reference: string }
type Option = { value: string; label: string }

export const needsReference = (method: string) => method === 'TRANSFER' || method === 'QRIS'

/** Bagian-bagian yang dikirim; cara utama ada di urutan pertama. */
export function splitRefund(total: string, primary: { method: string; reference: string }, extras: RefundPart[]): RefundPart[] {
  if (total === '0') return []
  const others = extras.map((e) => {
    const amount = parseMoneyInput(e.amount)
    if (!amount || amount === '0') throw new Error('Isi nominal setiap cara tambahan.')
    return { ...e, amount }
  })
  const rest = subMoney(total, sumMoney(others.map((e) => e.amount)))
  if (rest.startsWith('-')) throw new Error(`Cara tambahan melebihi ${formatRp(total)}.`)
  const parts = rest === '0' ? others : [{ ...primary, amount: rest }, ...others]
  if (parts.some((p) => needsReference(p.method) && !p.reference.trim())) throw new Error('Nomor referensi wajib diisi.')
  return parts
}

export function ExtraRefunds({ options, rows, onChange }: { options: Option[]; rows: RefundPart[]; onChange: (rows: RefundPart[]) => void }) {
  const set = (i: number, patch: Partial<RefundPart>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} role="group" aria-label={`Cara tambahan ${i + 1}`} className="grid gap-2 rounded-xl border bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <Field label="Lewat">
            <Select value={row.method} onChange={(e) => set(i, { method: e.target.value })}>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nominal (Rp)">
            <TextInput inputMode="numeric" value={row.amount} onChange={(e) => set(i, { amount: e.target.value })} />
          </Field>
          {needsReference(row.method) ? (
            <Field label="Referensi">
              <TextInput maxLength={100} value={row.reference} onChange={(e) => set(i, { reference: e.target.value })} />
            </Field>
          ) : (
            <span />
          )}
          <Button type="button" variant="outline" className="h-11" aria-label={`Hapus cara tambahan ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      ))}
      {rows.length < 9 && (
        <Button type="button" variant="outline" className="h-11" onClick={() => onChange([...rows, { method: options.at(-1)!.value, amount: '', reference: '' }])}>
          <Plus aria-hidden />
          Bagi ke cara lain
        </Button>
      )}
      {rows.length > 0 && <p className="text-xs text-muted-foreground">Cara utama menerima sisanya.</p>}
    </div>
  )
}
