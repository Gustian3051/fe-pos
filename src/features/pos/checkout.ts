import Decimal from 'decimal.js'
import type { Quote } from '@/lib/api/types'
import { formatRp } from '@/lib/money'

export type PaymentDraft = { method: 'CASH' | 'QRIS' | 'TRANSFER'; amount: string; tendered?: string; reference?: string }

/** Body POST /sales. Semua angka berasal dari quote server. */
export function buildCheckout(sessionId: string, quote: Quote, payments: PaymentDraft[], unpackConfirmed: boolean, eligibility: boolean | null) {
  return {
    cashier_session_id: sessionId,
    items: quote.items.map((it) => ({
      product_unit_id: it.product_unit_id,
      quantity: it.quantity,
      expected_unit_price_rp: it.unit_price_rp,
      expected_price_version: it.price_version,
      expected_inventory_version: it.inventory_version,
    })),
    unpack_plan: quote.unpack_plan,
    unpack_confirmed: unpackConfirmed,
    expected_total_rp: quote.total_rp,
    expected_policy_version: quote.policy_version,
    eligibility_confirmed: eligibility,
    payments: payments.map((p) => ({
      method: p.method,
      amount_rp: p.amount,
      ...(p.method === 'CASH' ? { tendered_rp: p.tendered } : { external_reference: (p.reference ?? '').trim() }),
    })),
  }
}

/** Uang pas, lalu dua kelipatan Rp50.000 berikutnya yang lazim. */
export function quickCash(totalRp: string) {
  const total = new Decimal(totalRp)
  const next = (step: number, above: Decimal) => above.div(step).floor().plus(1).times(step)
  const first = next(50_000, total)
  return [total, first, next(50_000, first).lt(next(100_000, first)) && first.mod(100_000).isZero() ? next(50_000, first) : next(100_000, first)]
    .map((v) => v.toFixed())
}

export function diffQuote(before: Quote, after: Quote, names: Record<string, string>) {
  const changes: string[] = []
  for (const item of after.items) {
    const old = before.items.find((i) => i.product_unit_id === item.product_unit_id)
    if (old && old.unit_price_rp !== item.unit_price_rp)
      changes.push(`Harga ${names[item.product_unit_id]} berubah: ${formatRp(old.unit_price_rp)} → ${formatRp(item.unit_price_rp)}`)
  }
  if (JSON.stringify(before.unpack_plan) !== JSON.stringify(after.unpack_plan)) changes.push('Rencana buka kemasan berubah.')
  if (before.total_rp !== after.total_rp) changes.push(`Total berubah: ${formatRp(before.total_rp)} → ${formatRp(after.total_rp)}`)
  return changes
}
