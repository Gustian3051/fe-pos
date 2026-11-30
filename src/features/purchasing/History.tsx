'use client'

import { ArrowLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { LoadMore, Select, Table } from '@/components/form/fields'
import { HistoryFilter, useHistoryFilter, withParams } from '@/components/form/HistoryFilter'
import { PageTitle } from '@/components/layout/AppShell'
import { QueryState } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { PurchaseActions, PurchaseDocuments, type PurchaseCorrection, type PurchaseReturn } from '@/features/purchasing/Corrections'
import { api } from '@/lib/api/client'
import type { Supplier } from '@/lib/api/types'
import { useAll, usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'

type Summary = { id: string; number: string; supplier_name: string; supplier_invoice: string | null; total_rp: string; posted_at: string }
type Detail = Summary & {
  items: { id: string; product_name: string; unit_name: string; quantity: string; base_qty: string; acquisition_cost_rp: string; returned_qty: string; effective_cost_rp: string }[]
  returns: PurchaseReturn[]
  corrections: PurchaseCorrection[]
  payments: { method: string; amount_rp: string; cash_source: string | null; external_reference: string | null }[]
}

export const METHODS: Record<string, string> = { CASH: 'Tunai', QRIS: 'QRIS', TRANSFER: 'Transfer' }

export function PurchaseHistory() {
  const { timezone, can } = useSession()
  const suppliers = useAll<Supplier>('/suppliers', can('suppliers.read'))
  const [supplier, setSupplier] = useState('')
  const filter = useHistoryFilter()
  const params = { ...filter.params, ...(supplier && { supplier_id: supplier }) }
  const query = usePaged<Summary>(withParams('/purchases', params))
  const emptyText = Object.keys(params).length > 0 ? 'Tidak ada pembelian yang cocok.' : 'Belum ada pembelian.'
  return (
    <div className="space-y-3">
      <HistoryFilter filter={filter} searchLabel="Nomor atau faktur" />
      <Select aria-label="Saring supplier" className="sm:w-64 sm:max-w-full" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
        <option value="">Semua supplier</option>
        {suppliers.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      <QueryState query={query} empty={query.items.length === 0} emptyText={emptyText}>
        <Table head={['Nomor', 'Waktu', 'Supplier', 'Faktur', 'Total']}>
          {query.items.map((p) => (
            <tr key={p.id}>
              <td>
                <Link className="inline-flex min-h-11 items-center font-medium text-primary hover:underline" href={`/pembelian/${p.id}`}>
                  {p.number}
                </Link>
              </td>
              <td className="whitespace-nowrap">{formatDateTime(p.posted_at, timezone)}</td>
              <td>{p.supplier_name}</td>
              <td>{p.supplier_invoice ?? '—'}</td>
              <td className="font-bold">{formatRp(p.total_rp)}</td>
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </div>
  )
}

export function PurchaseDetail({ id }: { id: string }) {
  const { timezone } = useSession()
  const query = useQuery({ queryKey: ['purchase', id], queryFn: async () => (await api<Detail>('GET', `/purchases/${id}`)).data })
  const p = query.data
  return (
    <QueryState query={query}>
      {p && (
        <div className="space-y-3">
          <PageTitle title={`Pembelian ${p.number}`} actions={<Button asChild variant="outline" className="h-11"><Link href="/pembelian"><ArrowLeft aria-hidden />Kembali</Link></Button>} />
          <p className="text-sm text-muted-foreground">
            {p.supplier_name} · {formatDateTime(p.posted_at, timezone)}
            {p.supplier_invoice ? ` · faktur ${p.supplier_invoice}` : ''}
          </p>
          <Table head={['Barang', 'Satuan', 'Jumlah', 'Setara dasar', 'Harga beli']}>
            {p.items.map((it) => (
              <tr key={it.id}>
                <td className="font-medium">{it.product_name}</td>
                <td>{it.unit_name}</td>
                <td>
                  {formatQty(it.quantity)}
                  {it.returned_qty !== '0' && <span className="block text-xs text-danger">diretur {formatQty(it.returned_qty)}</span>}
                </td>
                <td>{formatQty(it.base_qty)}</td>
                <td>
                  {formatRp(it.effective_cost_rp)}
                  {it.effective_cost_rp !== it.acquisition_cost_rp && (
                    <span className="block text-xs text-muted-foreground">semula {formatRp(it.acquisition_cost_rp)}</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          <p className="rounded-xl bg-accent px-4 py-3 text-right text-lg font-extrabold text-accent-foreground">Total saat dicatat {formatRp(p.total_rp)}</p>
          <ul className="space-y-1 rounded-xl border bg-card p-4 text-sm shadow-card">
            {p.payments.map((pay, i) => (
              <li key={i}>
                {METHODS[pay.method]} {formatRp(pay.amount_rp)}
                {pay.cash_source === 'REGISTER' ? ' dari laci' : pay.cash_source === 'EXTERNAL' ? ' di luar laci' : ''}
                {pay.external_reference ? ` · ref ${pay.external_reference}` : ''}
              </li>
            ))}
          </ul>
          <PurchaseActions purchaseId={p.id} number={p.number} items={p.items} />
          <PurchaseDocuments returns={p.returns} corrections={p.corrections} />
        </div>
      )}
    </QueryState>
  )
}
