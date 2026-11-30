'use client'

import { useQueries } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Field, Select, TextInput } from '@/components/form/fields'
import { ErrorNote, Loading, relabel } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useSession } from '@/features/auth/session'
import { api, ApiError } from '@/lib/api/client'
import type { Product, Quote } from '@/lib/api/types'
import { compareDecimal, formatQty, formatRp, parseMoneyInput, subMoney, sumMoney } from '@/lib/money'
import { listPending } from '@/lib/pending'
import { submitOrDefer } from '@/lib/pending/useDeferred'
import type { CartLine } from './cart'
import { buildCheckout, diffQuote, quickCash, type PaymentDraft } from './checkout'

export type SaleResult = { id: string; number: string; total_rp: string; payments: { method: string; amount_rp: string; change_rp?: string }[] }

type Other = { method: 'QRIS' | 'TRANSFER'; amount: string; reference: string }

const STALE = ['PRICE_CHANGED', 'INVENTORY_CHANGED', 'POLICY_CHANGED']

// Kembalian di atas ini hampir pasti salah ketik atau barcode yang terscan.
const SUSPICIOUS_CHANGE = '1000000'

export function PaymentDialog({ sessionId, lines, stillCurrent, onPrices, onClose, onSold, onDeferred }: {
  sessionId: string
  lines: CartLine[]
  /** false bila keranjang tersimpan sudah berbeda (diubah tab lain). */
  stillCurrent?: () => boolean
  /** Harga terbaru dari server, untuk memperbarui keranjang. */
  onPrices?: (prices: Record<string, string>) => void
  onClose: () => void
  onSold: (sale: SaleResult) => void
  onDeferred: () => void
}) {
  const { user } = useSession()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [changes, setChanges] = useState<string[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [tendered, setTendered] = useState('')
  const [others, setOthers] = useState<Other[]>([])
  const [unpackOk, setUnpackOk] = useState(false)
  const [eligible, setEligible] = useState(false)
  const [bigOk, setBigOk] = useState(false)
  const [busy, setBusy] = useState(false)
  // Kunci sinkron: dua klik dalam satu giliran tidak boleh lolos bersamaan.
  const sending = useRef(false)

  const names = Object.fromEntries(lines.map((l) => [l.productUnitId, `${l.name} — ${l.unit}`]))
  // Rincian galat server menyebut ID produk atau nomor baris.
  const lineName = useCallback(
    (field: string) => {
      const row = /^items\[(\d+)\]/.exec(field)
      if (row) {
        const line = lines[Number(row[1])]
        return line && `${line.name} — ${line.unit}`
      }
      return lines.find((l) => field === `product_id:${l.productId}`)?.name
    },
    [lines],
  )
  const priced = useRef(onPrices)
  priced.current = onPrices
  const fetchQuote = useCallback(async () => {
    try {
      const { data } = await api<Quote>('POST', '/sales/quote', {
        body: { cashier_session_id: sessionId, items: lines.map((l) => ({ product_unit_id: l.productUnitId, quantity: l.qty })) },
      })
      priced.current?.(Object.fromEntries(data.items.map((it) => [it.product_unit_id, it.unit_price_rp])))
      return data
    } catch (error) {
      throw relabel(error, lineName)
    }
  }, [sessionId, lines, lineName])

  const asked = useRef(false)
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    fetchQuote().then((first) => {
      // Harga bisa berubah sejak barang dimasukkan ke keranjang.
      const changed = first.items.flatMap((it) => {
        const line = lines.find((l) => l.productUnitId === it.product_unit_id)
        return line && line.priceRp !== it.unit_price_rp
          ? [`Harga ${line.name} — ${line.unit} berubah: ${formatRp(line.priceRp)} → ${formatRp(it.unit_price_rp)}`]
          : []
      })
      if (changed.length > 0) setChanges(changed)
      setQuote(first)
    }, setError)
  }, [fetchQuote, lines])

  // Rencana buka kemasan hanya berisi ID satuan, dan satuan induknya sering
  // tidak ada di keranjang: ambil namanya dari produk.
  const products = useQueries({
    queries: (quote?.unpack_plan.length ? [...new Set(lines.map((l) => l.productId))] : []).map((id) => ({
      queryKey: ['product', id],
      queryFn: () => api<Product>('GET', `/products/${id}`),
    })),
  })

  const nonCash = quote ? sumMoney(others.map((o) => parseMoneyInput(o.amount) ?? '0')) : '0'
  const cashDue = quote ? subMoney(quote.total_rp, nonCash) : '0'
  const paid = parseMoneyInput(tendered)
  const change = paid !== null && compareDecimal(paid, cashDue) >= 0 ? subMoney(paid, cashDue) : null
  const suspicious = cashDue !== '0' && change !== null && compareDecimal(change, SUSPICIOUS_CHANGE) > 0

  const payments = (): PaymentDraft[] => {
    if (compareDecimal(cashDue, '0') < 0) throw new Error('Pembayaran non-tunai melebihi total.')
    const list: PaymentDraft[] = []
    if (cashDue !== '0') {
      if (paid === null || compareDecimal(paid, cashDue) < 0) throw new Error('Uang diterima kurang.')
      list.push({ method: 'CASH', amount: cashDue, tendered: paid })
    }
    for (const o of others) {
      const amount = parseMoneyInput(o.amount)
      if (!amount || amount === '0') throw new Error('Nominal non-tunai belum diisi.')
      if (!o.reference.trim()) throw new Error('Nomor referensi non-tunai wajib diisi.')
      list.push({ method: o.method, amount, reference: o.reference })
    }
    return list
  }

  const pay = async (event: FormEvent) => {
    event.preventDefault()
    if (!quote || sending.current) return
    sending.current = true
    setBusy(true)
    setError(null)
    try {
      if (quote.unpack_plan.length > 0 && !unpackOk) throw new Error('Konfirmasi pembukaan kemasan dulu.')
      if (quote.requires_eligibility_confirmation && !eligible) throw new Error('Konfirmasi kelayakan pembeli dulu.')
      if (suspicious && !bigOk) throw new Error('Uang diterima tidak wajar. Periksa angkanya, atau centang bahwa memang benar.')
      // Dibaca tepat sebelum mengirim: tab lain mungkin sudah menjual keranjang ini.
      if (listPending(user.id).some((op) => op.kind === 'sale'))
        throw new Error('Ada penjualan yang belum pasti. Tutup dialog ini dan periksa dulu.')
      if (stillCurrent && !stillCurrent()) throw new Error('Keranjang berubah di tab lain. Tutup dialog ini dan periksa lagi.')
      const body = buildCheckout(sessionId, quote, payments(), quote.unpack_plan.length > 0, quote.requires_eligibility_confirmation ? true : null)
      const sale = await submitOrDefer<SaleResult>({ userId: user.id, kind: 'sale', path: '/sales', body, label: `Penjualan ${formatRp(quote.total_rp)}` })
      if (sale) onSold(sale)
      else onDeferred()
      return // kunci tetap tertutup: dialog ini selesai
    } catch (cause) {
      if (cause instanceof ApiError && STALE.includes(cause.code)) {
        // Tidak pernah mengirim ulang otomatis: kasir harus mengonfirmasi lagi.
        try {
          const next = await fetchQuote()
          setChanges(diffQuote(quote, next, names))
          setQuote(next)
          setUnpackOk(false)
          setEligible(false)
        } catch (again) {
          setQuote(null)
          setError(again)
        }
      } else setError(relabel(cause, lineName))
    }
    sending.current = false
    setBusy(false)
  }

  const owner = (id: string) => products.map((q) => q.data?.data).find((p) => p?.units?.some((u) => u.id === id))
  const unit = (id: string) =>
    owner(id)?.units.find((u) => u.id === id)?.unit_name ?? lines.find((l) => l.productUnitId === id)?.unit ?? 'kemasan'

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
        <DialogTitle>Pembayaran</DialogTitle>
        {!quote && !error && <Loading label="Menghitung harga…" />}
        {!quote && <ErrorNote error={error} />}
        {quote && (
          <form onSubmit={pay} className="space-y-3">
            {changes && (
              <Alert tone="warning" role="status" title="Harga atau stok berubah. Periksa lalu konfirmasi lagi.">
                {changes.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </Alert>
            )}
            <div className="rounded-xl bg-sidebar px-4 py-3 text-white">
              <p className="text-sm text-sidebar-foreground">Total</p>
              <p className="text-4xl font-extrabold tabular-nums">{formatRp(quote.total_rp)}</p>
            </div>
            {quote.unpack_plan.length > 0 && (
              <Alert tone="info" title="Buka kemasan berikut:">
                <ul>
                  {quote.unpack_plan.map((s, i) => (
                    <li key={i}>
                      Buka {formatQty(s.parent_quantity)} {unit(s.parent_product_unit_id)} menjadi {unit(s.child_product_unit_id)}
                      {owner(s.parent_product_unit_id) ? ` (${owner(s.parent_product_unit_id)!.name})` : ''}
                    </li>
                  ))}
                </ul>
                <Check label="Kemasan dibuka sesuai rencana" checked={unpackOk} onChange={(e) => setUnpackOk(e.target.checked)} />
              </Alert>
            )}
            {quote.requires_eligibility_confirmation && (
              <Alert tone="warning">
                <Check label="Pembeli berusia 21 tahun ke atas dan memenuhi syarat" checked={eligible} onChange={(e) => setEligible(e.target.checked)} />
              </Alert>
            )}
            {others.map((o, i) => {
              const set = (patch: Partial<Other>) => setOthers(others.map((x, j) => (j === i ? { ...x, ...patch } : x)))
              return (
                <div key={i} role="group" aria-label={`Non-tunai ${i + 1}`} className="grid gap-2 rounded-xl border bg-muted/50 p-3 sm:grid-cols-3">
                  <Field label="Metode">
                    <Select value={o.method} onChange={(e) => set({ method: e.target.value as Other['method'] })}>
                      <option value="QRIS">QRIS</option>
                      <option value="TRANSFER">Transfer</option>
                    </Select>
                  </Field>
                  <Field label="Nominal (Rp)">
                    <TextInput inputMode="numeric" value={o.amount} onChange={(e) => set({ amount: e.target.value })} />
                  </Field>
                  <Field label="Nomor referensi">
                    <TextInput maxLength={100} value={o.reference} onChange={(e) => set({ reference: e.target.value })} />
                  </Field>
                </div>
              )
            })}
            <Button type="button" variant="outline" className="h-11" onClick={() => setOthers([...others, { method: 'QRIS', amount: others.length ? '' : quote.total_rp, reference: '' }])}>
              Tambah QRIS / transfer
            </Button>
            {others.length > 0 && <p className="text-xs text-muted-foreground">Non-tunai dicatat manual: pastikan dana sudah masuk.</p>}
            {cashDue !== '0' && (
              <>
                <Field label="Uang diterima (Rp)" hint={`Tunai yang harus dibayar ${formatRp(cashDue)}`}>
                  <TextInput
                    inputMode="numeric"
                    className="h-14 text-2xl font-bold tabular-nums md:text-2xl"
                    value={tendered}
                    onChange={(e) => {
                      setTendered(e.target.value)
                      setBigOk(false)
                    }}
                    autoFocus
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {quickCash(cashDue).map((value, i) => (
                    <Button key={value} type="button" variant="outline" className="h-11 flex-1" onClick={() => setTendered(value)}>
                      {i === 0 ? 'Uang pas' : formatRp(value)}
                    </Button>
                  ))}
                </div>
                {suspicious && (
                  <Alert tone="danger">
                    <Check label={`Uang diterima memang benar ${formatRp(paid!)}`} checked={bigOk} onChange={(e) => setBigOk(e.target.checked)} />
                  </Alert>
                )}
                {change !== null && (
                  <p className="flex items-baseline justify-between gap-2 rounded-xl bg-accent px-4 py-3 text-accent-foreground">
                    Kembalian <strong className="text-2xl tabular-nums">{formatRp(change)}</strong>
                  </p>
                )}
              </>
            )}
            <ErrorNote error={error} />
            <Button type="submit" className="h-14 w-full rounded-xl bg-pay text-lg font-extrabold" disabled={busy}>
              {busy ? 'Memproses…' : 'Selesaikan'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
