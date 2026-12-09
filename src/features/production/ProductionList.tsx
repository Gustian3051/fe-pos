'use client'

import Link from 'next/link'
import { HistoryFilter, useHistoryFilter, withParams } from '@/components/form/HistoryFilter'
import { LoadMore, Table } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { useSession } from '@/features/auth/session'
import { usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'
import type { ProductionOrderSummary } from '@/lib/api/types'

export function ProductionList() {
  const { timezone } = useSession()
  const filter = useHistoryFilter()
  const query = usePaged<ProductionOrderSummary>(withParams('/production-orders', filter.params))
  return (
    <div className="space-y-3">
      <HistoryFilter filter={filter} searchLabel="Nomor produksi" />
      <QueryState query={query} empty={query.items.length === 0} emptyText="Belum ada produksi.">
        <Table head={['Nomor', 'Waktu produksi', 'Produk', 'Jumlah', 'COGS']}>
          {query.items.map((o) => (
            <tr key={o.id}>
              <td>
                <Link className="inline-flex min-h-11 items-center font-medium text-primary hover:underline" href={`/produksi/${o.id}`}>
                  {o.number}
                </Link>
              </td>
              <td className="whitespace-nowrap">{formatDateTime(o.produced_at, timezone)}</td>
              <td>{o.product_name} — {o.unit_name}</td>
              <td>{formatQty(o.quantity)}</td>
              <td>{formatRp(o.cogs_rp)}</td>
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </div>
  )
}
