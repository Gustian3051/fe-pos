'use client'

import { Printer } from 'lucide-react'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'

export type SaleReturn = {
  id: string
  number: string
  posted_at: string
  actor_name: string
  reason: string
  total_rp: string
  items: { sale_item_id: string; product_name: string; unit_name: string; quantity: string; condition: string; refund_rp: string }[]
  payments: { method: string; amount_rp: string; external_reference: string | null }[]
}

const METHODS: Record<string, string> = { CASH: 'Tunai', QRIS: 'QRIS', TRANSFER: 'Transfer' }

/** Daftar retur satu nota. Yang dicetak hanya bukti yang dipilih. */
export function ReturnList({ saleNumber, returns }: { saleNumber: string; returns: SaleReturn[] }) {
  const { timezone } = useSession()
  const [printing, setPrinting] = useState('')
  if (returns.length === 0) return null

  const print = (id: string) => {
    flushSync(() => setPrinting(id))
    document.body.classList.add('print-slip')
    window.print()
    document.body.classList.remove('print-slip')
  }

  return (
    <section className="space-y-2">
      <h2 className="font-bold">Retur</h2>
      {returns.map((r) => (
        <article key={r.id} id={printing === r.id ? 'return-slip' : undefined} className="space-y-1 rounded-xl border bg-card p-4 text-sm shadow-card print:border-0 print:shadow-none">
          <p className="font-semibold">
            Bukti retur {r.number} · nota {saleNumber}
          </p>
          <p className="text-muted-foreground">
            {formatDateTime(r.posted_at, timezone)} · {r.actor_name} · {r.reason}
          </p>
          <ul>
            {r.items.map((it, i) => (
              <li key={i}>
                {it.product_name} {formatQty(it.quantity)} {it.unit_name}
                {it.condition === 'DAMAGED' ? ' (rusak)' : ''} — {formatRp(it.refund_rp)}
              </li>
            ))}
          </ul>
          <p className="font-bold">
            Uang kembali {formatRp(r.total_rp)} · {r.payments.map((p) => METHODS[p.method] + (p.external_reference ? ` ref ${p.external_reference}` : '')).join(', ')}
          </p>
          <Button variant="outline" className="h-11 print:hidden" aria-label={`Cetak bukti ${r.number}`} onClick={() => print(r.id)}>
            <Printer aria-hidden />
            Cetak bukti
          </Button>
        </article>
      ))}
    </section>
  )
}
