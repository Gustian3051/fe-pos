'use client'

import { Printer } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, Select } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'

type Receipt = {
  number: string; posted_at: string; store_name_snapshot: string; store_address_snapshot: string; cashier_name_snapshot: string
  items: { sku: string; product_name: string; unit_name: string; quantity: string; unit_price_rp: string; line_total_rp: string }[]
  total_rp: string
  payments: { method: string; amount_rp: string; tendered_rp?: string; change_rp?: string; external_reference?: string | null }[]
}

const METHODS: Record<string, string> = { CASH: 'Tunai', QRIS: 'QRIS', TRANSFER: 'Transfer' }
const WIDTH_KEY = 'pos.receiptWidth'

const Row = ({ left, right, bold }: { left: string; right: string; bold?: boolean }) => (
  <div className={`flex justify-between gap-2 ${bold ? 'font-bold' : ''}`}>
    <span>{left}</span>
    <span className="whitespace-nowrap">{right}</span>
  </div>
)

function Paper({ receipt, width }: { receipt: Receipt; width: string }) {
  const { timezone } = useSession()
  return (
    <article
      id="receipt"
      aria-label={`Struk ${receipt.number}`}
      style={{ width: `${width}mm` }}
      className="bg-white p-2 font-mono text-[11px] leading-snug text-black shadow"
    >
      <div className="text-center">
        <p className="text-[13px] font-bold">{receipt.store_name_snapshot}</p>
        <p>{receipt.store_address_snapshot}</p>
      </div>
      <hr className="my-1 border-dashed border-black" />
      <p>{receipt.number}</p>
      <p>{formatDateTime(receipt.posted_at, timezone)}</p>
      <p>Kasir: {receipt.cashier_name_snapshot}</p>
      <hr className="my-1 border-dashed border-black" />
      {receipt.items.map((it, i) => (
        <div key={i}>
          <p className="break-words">{it.product_name}</p>
          <Row left={`${formatQty(it.quantity)} ${it.unit_name} x ${formatRp(it.unit_price_rp)}`} right={formatRp(it.line_total_rp)} />
        </div>
      ))}
      <hr className="my-1 border-dashed border-black" />
      <Row left="TOTAL" right={formatRp(receipt.total_rp)} bold />
      {receipt.payments.map((p, i) => (
        <div key={i}>
          <Row left={METHODS[p.method] ?? p.method} right={formatRp(p.tendered_rp ?? p.amount_rp)} />
          {p.change_rp != null && <Row left="Kembali" right={formatRp(p.change_rp)} />}
          {p.external_reference && <p className="break-all">Ref: {p.external_reference}</p>}
        </div>
      ))}
      <p className="mt-2 text-center">Terima kasih</p>
    </article>
  )
}

function readWidth() {
  try {
    return localStorage.getItem(WIDTH_KEY) === '80' ? '80' : '58'
  } catch {
    return '58'
  }
}

export function ReceiptView({ id }: { id: string }) {
  const [width, setWidth] = useState(readWidth)
  const query = useQuery({ queryKey: ['receipt', id], queryFn: async () => (await api<Receipt>('GET', `/sales/${id}/receipt`)).data })
  const change = (value: string) => {
    setWidth(value)
    try {
      localStorage.setItem(WIDTH_KEY, value)
    } catch {
      // Hanya preferensi tampilan.
    }
  }
  return (
    <QueryState query={query}>
      {query.data && (
        <div className="space-y-3 rounded-xl border bg-card p-4 shadow-card">
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Lebar kertas">
              <Select value={width} onChange={(e) => change(e.target.value)}>
                <option value="58">58 mm</option>
                <option value="80">80 mm</option>
              </Select>
            </Field>
            <Button className="h-11" onClick={() => window.print()}>
              <Printer aria-hidden />
              Cetak struk
            </Button>
          </div>
          <Alert tone="info">
            <p>Bila printer gagal, transaksi tetap sah; cetak lagi kapan saja dari sini.</p>
          </Alert>
          {/* Tanpa position/transform: struk dicetak absolut dari pojok halaman. */}
          <div className="flex justify-center overflow-x-auto rounded-lg bg-muted p-4 print:overflow-visible">
            <Paper receipt={query.data} width={width} />
          </div>
        </div>
      )}
    </QueryState>
  )
}
