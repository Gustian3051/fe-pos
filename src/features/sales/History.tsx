'use client'

import { RotateCcw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { LoadMore, Table } from '@/components/form/fields'
import { HistoryFilter, useHistoryFilter, withParams } from '@/components/form/HistoryFilter'
import { QueryState } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { remaining, ReturnDialog } from '@/features/sales/ReturnDialog'
import { ReturnList, type SaleReturn } from '@/features/sales/ReturnList'
import { useCurrentShift } from '@/features/shift/useCurrentShift'
import { api } from '@/lib/api/client'
import { usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'
import { useHasPending } from '@/lib/pending/useDeferred'
import { useState } from 'react'

type Summary = { id: string; number: string; cashier_name: string; total_rp: string; posted_at: string; cogs_rp?: string }
type Detail = Summary & {
  items: { id: string; product_name: string; unit_name: string; quantity: string; returned_qty: string; line_total_rp: string; cogs_rp?: string }[]
  returns: SaleReturn[]
}

export function SalesHistory() {
  const { timezone, can } = useSession()
  const { shift } = useCurrentShift(can('cashier.open'))
  const [onlyShift, setOnlyShift] = useState(false)
  const filter = useHistoryFilter()
  const params = { ...filter.params, ...(onlyShift && shift && { cashier_session_id: shift.id }) }
  const query = usePaged<Summary>(withParams('/sales', params))
  const withCost = query.items.some((s) => s.cogs_rp !== undefined)
  const emptyText = Object.keys(params).length > 0 ? 'Tidak ada penjualan yang cocok.' : 'Belum ada penjualan.'
  return (
    <div className="space-y-3">
      <HistoryFilter filter={filter} searchLabel="Nomor struk" />
      {shift && (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={onlyShift} onChange={(e) => setOnlyShift(e.target.checked)} />
          Hanya shift saya yang sedang terbuka
        </label>
      )}
      <QueryState query={query} empty={query.items.length === 0} emptyText={emptyText}>
        <Table head={['Nomor', 'Waktu', 'Kasir', 'Total', ...(withCost ? ['HPP'] : [])]}>
          {query.items.map((s) => (
            <tr key={s.id}>
              <td>
                <Link className="inline-flex min-h-11 items-center font-medium text-primary hover:underline" href={`/penjualan/${s.id}`}>
                  {s.number}
                </Link>
              </td>
              <td className="whitespace-nowrap">{formatDateTime(s.posted_at, timezone)}</td>
              <td>{s.cashier_name}</td>
              <td className="font-bold">{formatRp(s.total_rp)}</td>
              {withCost && <td>{s.cogs_rp !== undefined ? formatRp(s.cogs_rp) : ''}</td>}
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </div>
  )
}

export function SaleItems({ id }: { id: string }) {
  const { user, can } = useSession()
  // Retur ulang saat hasil sebelumnya belum pasti bisa tercatat dua kali.
  const unsure = useHasPending(user.id, ['sale-return'])
  const [returning, setReturning] = useState(false)
  const query = useQuery({ queryKey: ['sale', id], queryFn: async () => (await api<Detail>('GET', `/sales/${id}`)).data })
  const sale = query.data
  const withCost = sale?.cogs_rp !== undefined
  return (
    <QueryState query={query}>
      {sale && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Rincian</h2>
            {can('sales.return') && sale.items.some((it) => remaining(it) !== '0') && (
              <Button variant="outline" className="h-11" disabled={unsure} onClick={() => setReturning(true)}>
                <RotateCcw aria-hidden />
                Retur
              </Button>
            )}
          </div>
          {unsure && can('sales.return') && (
            <Alert tone="warning">
              <p>Ada retur yang belum pasti. Selesaikan lewat spanduk di atas dulu.</p>
            </Alert>
          )}
          <Table head={['Barang', 'Jumlah', 'Subtotal', ...(withCost ? ['HPP'] : [])]}>
            {sale.items.map((it, i) => (
              <tr key={i}>
                <td className="font-medium">{it.product_name}</td>
                <td>
                  {formatQty(it.quantity)} {it.unit_name}
                </td>
                <td>{formatRp(it.line_total_rp)}</td>
                {withCost && <td>{it.cogs_rp !== undefined ? formatRp(it.cogs_rp) : ''}</td>}
              </tr>
            ))}
          </Table>
          {withCost && <p className="text-right text-sm text-muted-foreground">HPP total {formatRp(sale.cogs_rp!)}</p>}
          <ReturnList saleNumber={sale.number} returns={sale.returns} />
          {returning && <ReturnDialog saleId={sale.id} number={sale.number} items={sale.items} onClose={() => setReturning(false)} />}
        </div>
      )}
    </QueryState>
  )
}
