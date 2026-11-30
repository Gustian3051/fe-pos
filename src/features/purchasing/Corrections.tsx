'use client'

import { PencilLine, Undo2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, FormDialog, Select, TextInput } from '@/components/form/fields'
import { ExtraRefunds, needsReference, splitRefund, type RefundPart } from '@/components/form/SplitRefund'
import { ErrorNote } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { useDrawer } from '@/features/shift/useDrawer'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp, parseMoneyInput, parseQtyInput, subMoney } from '@/lib/money'
import { submitOrDefer, useHasPending } from '@/lib/pending/useDeferred'
import { useDebounced } from '@/lib/useDebounced'

export type CorrectableItem = {
  id: string
  product_name: string
  unit_name: string
  quantity: string
  returned_qty: string
  effective_cost_rp: string
}
export type PurchaseReturn = {
  id: string
  number: string
  posted_at: string
  actor_name: string
  reason: string
  refund_rp: string
  stock_value_rp?: string
  items: { product_name: string; unit_name: string; quantity: string; refund_rp: string; stock_value_rp?: string }[]
  payments: { method: string; amount_rp: string; cash_source: string | null; external_reference: string | null }[]
}
export type PurchaseCorrection = {
  id: string
  number: string
  posted_at: string
  actor_name: string
  reason: string
  settlement: string
  delta_rp: string
  inventory_delta_rp?: string
  items: { product_name: string; unit_name: string; old_cost_rp: string; new_cost_rp: string }[]
}

type Props = { purchaseId: string; number: string; items: CorrectableItem[]; onClose: () => void }

const left = (it: CorrectableItem) => subMoney(it.quantity, it.returned_qty)
const REFUND_VIA = [
  { value: 'EXTERNAL', label: 'Tunai di luar laci' },
  { value: 'REGISTER', label: 'Tunai ke laci' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'QRIS', label: 'QRIS' },
]

const paidVia = (p: PurchaseReturn['payments'][number]) =>
  `${p.method === 'CASH' ? (p.cash_source === 'REGISTER' ? 'tunai ke laci' : 'tunai di luar laci') : p.method === 'QRIS' ? 'QRIS' : 'transfer'} ${formatRp(p.amount_rp)}${p.external_reference ? ` (ref ${p.external_reference})` : ''}`

const deltaText = (delta: string) => (delta.startsWith('-') ? `harga turun ${formatRp(delta.slice(1))}` : `harga naik ${formatRp(delta)}`)

/** Pratinjau dari server untuk isian saat ini; `shown` kosong selama usang. */
function usePreview<T>(path: string, lines: unknown[]) {
  const client = useQueryClient()
  const current = JSON.stringify(lines)
  const key = useDebounced(current, 300)
  const fetch = async (items: unknown) => (await api<T>('POST', path, { body: { items } })).data
  const query = useQuery({ queryKey: [path, key], queryFn: () => fetch(JSON.parse(key)), enabled: key !== '[]', retry: false })
  /** Hitungan terbaru sekaligus menggantikan yang tampil, agar bisa dikonfirmasi. */
  const refresh = async (items: unknown[]) => {
    const data = await fetch(items)
    client.setQueryData([path, JSON.stringify(items)], data)
    return data
  }
  return { shown: key === current && lines.length > 0 ? query.data : undefined, error: lines.length > 0 ? query.error : null, refresh }
}

function ReturnDialog({ purchaseId, number, items, onClose }: Props) {
  const { user } = useSession()
  const client = useQueryClient()
  const open = items.filter((it) => left(it) !== '0')
  const [input, setInput] = useState<Record<string, string>>({})
  const [method, setMethod] = useState('EXTERNAL')
  const [reference, setReference] = useState('')
  const [extras, setExtras] = useState<RefundPart[]>([])
  const [reason, setReason] = useState('')
  const toDrawer = method === 'REGISTER' || extras.some((e) => e.method === 'REGISTER')
  const drawer = useDrawer(toDrawer)
  const lines = open.flatMap((it) => {
    const quantity = parseQtyInput(input[it.id] ?? '')
    return quantity && quantity !== '0' ? [{ purchase_item_id: it.id, quantity }] : []
  })
  const preview = usePreview<{ refund_rp: string }>(`/purchases/${purchaseId}/returns/preview`, lines)
  const refund = preview.shown?.refund_rp

  const submit = async () => {
    const invalid = Object.values(input).some((v) => v.trim() !== '' && parseQtyInput(v) === null)
    if (invalid || lines.length === 0) throw new Error('Isi jumlah yang diretur dengan angka yang benar.')
    if (!reason.trim()) throw new Error('Alasan wajib diisi.')
    const current = (await preview.refresh(lines)).refund_rp
    if (current !== refund) throw new Error(`Periksa uang yang diterima (${formatRp(current)}), lalu tekan sekali lagi.`)
    const parts = splitRefund(current, { method, reference }, extras)
    const shift = parts.some((p) => p.method === 'REGISTER') ? drawer.require() : null
    const payments = parts.map((p) =>
      needsReference(p.method)
        ? { method: p.method, amount_rp: p.amount, external_reference: p.reference.trim() }
        : { method: 'CASH', amount_rp: p.amount, cash_source: p.method },
    )
    await submitOrDefer({
      userId: user.id,
      kind: 'purchase-return',
      path: `/purchases/${purchaseId}/returns`,
      body: { reason: reason.trim(), items: lines, expected_refund_rp: current, cashier_session_id: shift, payments },
      label: `Retur ${number}`,
    })
    await client.invalidateQueries()
  }

  return (
    <FormDialog title={`Retur ke supplier — ${number}`} submitLabel="Proses retur" wide onClose={onClose} onSubmit={submit}>
      <Alert tone="warning">
        <p>Setelah diretur, harga beli baris itu tidak bisa dikoreksi lagi. Bila harganya salah catat, lakukan koreksi harga dulu.</p>
      </Alert>
      {open.map((it) => (
        <Field key={it.id} label={`Jumlah diretur: ${it.product_name} (${it.unit_name})`} hint={`Sisa ${formatQty(left(it))} ${it.unit_name}`}>
          <TextInput inputMode="decimal" value={input[it.id] ?? ''} onChange={(e) => setInput({ ...input, [it.id]: e.target.value })} />
        </Field>
      ))}
      <p className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-accent px-4 py-3 text-lg text-accent-foreground">
        Uang diterima kembali <strong>{refund !== undefined ? formatRp(refund) : '—'}</strong>
      </p>
      <ErrorNote error={preview.error} />
      <Field label="Uang diterima lewat">
        <Select value={method} onChange={(e) => setMethod(e.target.value)}>
          {REFUND_VIA.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
      {needsReference(method) && (
        <Field label="Nomor referensi">
          <TextInput maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
      )}
      <ExtraRefunds options={REFUND_VIA} rows={extras} onChange={setExtras} />
      {toDrawer && drawer.field}
      <Field label="Alasan retur">
        <TextInput maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Field>
    </FormDialog>
  )
}

type Split = { delta_rp: string; inventory_delta_rp?: string; variance_rp?: string }

function CorrectionDialog({ purchaseId, number, items, onClose }: Props) {
  const { user } = useSession()
  const client = useQueryClient()
  // Baris yang sudah diretur tidak bisa dikoreksi.
  const open = items.filter((it) => it.returned_qty === '0')
  const [input, setInput] = useState<Record<string, string>>({})
  const [settlement, setSettlement] = useState('EXTERNAL')
  const [reason, setReason] = useState('')
  const drawer = useDrawer(settlement === 'REGISTER')
  const lines = open.flatMap((it) => {
    const value = parseMoneyInput(input[it.id] ?? '')
    return value !== null && value !== it.effective_cost_rp
      ? [{ purchase_item_id: it.id, new_cost_rp: value, expected_cost_rp: it.effective_cost_rp }]
      : []
  })
  const preview = usePreview<Split>(`/purchases/${purchaseId}/corrections/preview`, lines)
  const split = preview.shown

  const submit = async () => {
    const invalid = Object.values(input).some((v) => v.trim() !== '' && parseMoneyInput(v) === null)
    if (invalid || lines.length === 0) throw new Error('Isi harga yang benar dalam rupiah bulat, berbeda dari harga sekarang.')
    if (!reason.trim()) throw new Error('Alasan wajib diisi.')
    const shift = settlement === 'REGISTER' ? drawer.require() : null
    const current = await preview.refresh(lines)
    if (current.delta_rp !== split?.delta_rp || current.inventory_delta_rp !== split?.inventory_delta_rp)
      throw new Error('Perhitungan berubah. Periksa angkanya, lalu tekan sekali lagi.')
    await submitOrDefer({
      userId: user.id,
      kind: 'purchase-correction',
      path: `/purchases/${purchaseId}/corrections`,
      body: { reason: reason.trim(), items: lines, settlement, cashier_session_id: shift },
      label: `Koreksi harga ${number}`,
    })
    await client.invalidateQueries()
  }

  return (
    <FormDialog title={`Koreksi harga — ${number}`} submitLabel="Simpan koreksi" wide onClose={onClose} onSubmit={submit}>
      {open.length === 0 && <p>Semua baris sudah pernah diretur, jadi tidak bisa dikoreksi.</p>}
      {open.map((it) => (
        <Field
          key={it.id}
          label={`Total harga yang benar: ${it.product_name} (${it.unit_name})`}
          hint={`${formatQty(it.quantity)} ${it.unit_name}, tercatat ${formatRp(it.effective_cost_rp)}`}
        >
          <TextInput inputMode="numeric" value={input[it.id] ?? ''} onChange={(e) => setInput({ ...input, [it.id]: e.target.value })} />
        </Field>
      ))}
      {split && (
        <p className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
          Selisih: {deltaText(split.delta_rp)}
          {split.inventory_delta_rp !== undefined && split.variance_rp !== undefined
            ? `; masuk nilai stok ${formatRp(split.inventory_delta_rp)}, sisanya ${formatRp(split.variance_rp)} menjadi selisih di laporan`
            : ''}
          .
        </p>
      )}
      <ErrorNote error={preview.error} />
      <Field label="Uang selisih" hint="Pilih “di luar laci” juga bila uangnya sudah benar sejak awal atau shiftnya sudah ditutup.">
        <Select value={settlement} onChange={(e) => setSettlement(e.target.value)}>
          <option value="EXTERNAL">Di luar laci</option>
          <option value="REGISTER">Lewat laci (naik = keluar, turun = masuk)</option>
        </Select>
      </Field>
      {settlement === 'REGISTER' && drawer.field}
      <Field label="Alasan koreksi">
        <TextInput maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Field>
    </FormDialog>
  )
}

export function PurchaseActions({ purchaseId, number, items }: Omit<Props, 'onClose'>) {
  const { user, can } = useSession()
  // Mengulang saat hasil sebelumnya belum pasti bisa tercatat dua kali.
  const unsure = useHasPending(user.id, ['purchase-return', 'purchase-correction'])
  const [dialog, setDialog] = useState<'return' | 'correction' | null>(null)
  if (!can('purchasing.correct')) return null
  const close = () => setDialog(null)
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" className="h-11" disabled={unsure} onClick={() => setDialog('correction')}>
        <PencilLine aria-hidden />
        Koreksi harga
      </Button>
      {items.some((it) => left(it) !== '0') && (
        <Button variant="outline" className="h-11" disabled={unsure} onClick={() => setDialog('return')}>
          <Undo2 aria-hidden />
          Retur ke supplier
        </Button>
      )}
      {unsure && (
        <Alert tone="warning" className="w-full">
          <p>Ada retur atau koreksi yang belum pasti. Selesaikan lewat spanduk di atas dulu.</p>
        </Alert>
      )}
      {dialog === 'return' && <ReturnDialog purchaseId={purchaseId} number={number} items={items} onClose={close} />}
      {dialog === 'correction' && <CorrectionDialog purchaseId={purchaseId} number={number} items={items} onClose={close} />}
    </div>
  )
}

export function PurchaseDocuments({ returns, corrections }: { returns: PurchaseReturn[]; corrections: PurchaseCorrection[] }) {
  const { timezone } = useSession()
  if (returns.length === 0 && corrections.length === 0) return null
  return (
    <section className="space-y-2 text-sm">
      <h2 className="font-bold">Retur dan koreksi</h2>
      {corrections.map((c) => (
        <article key={c.id} className="rounded-xl border bg-card p-4 shadow-card">
          <p className="font-semibold">
            {c.number} · koreksi harga · {deltaText(c.delta_rp)} · {c.settlement === 'REGISTER' ? 'lewat laci' : 'di luar laci'}
          </p>
          <p className="text-muted-foreground">
            {formatDateTime(c.posted_at, timezone)} · {c.actor_name} · {c.reason}
          </p>
          {c.items.map((it, i) => (
            <p key={i}>
              {it.product_name} ({it.unit_name}): {formatRp(it.old_cost_rp)} → {formatRp(it.new_cost_rp)}
            </p>
          ))}
          {c.inventory_delta_rp !== undefined && <p>Masuk nilai stok {formatRp(c.inventory_delta_rp)}</p>}
        </article>
      ))}
      {returns.map((r) => (
        <article key={r.id} className="rounded-xl border bg-card p-4 shadow-card">
          <p className="font-semibold">
            {r.number} · retur · uang kembali {formatRp(r.refund_rp)}
          </p>
          <p className="text-muted-foreground">
            {formatDateTime(r.posted_at, timezone)} · {r.actor_name} · {r.reason}
          </p>
          {r.items.map((it, i) => (
            <p key={i}>
              {it.product_name} {formatQty(it.quantity)} {it.unit_name} · {formatRp(it.refund_rp)}
            </p>
          ))}
          {r.payments.length > 0 && <p>Diterima: {r.payments.map(paidVia).join(', ')}</p>}
          {r.stock_value_rp !== undefined && <p>Nilai stok keluar {formatRp(r.stock_value_rp)}</p>}
        </article>
      ))}
    </section>
  )
}
