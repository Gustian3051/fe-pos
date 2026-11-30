'use client'

import { Banknote, Coins, ReceiptText, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { Table, Toolbar } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Card, StatCard } from '@/components/ui/card'
import { useSession } from '@/features/auth/session'
import type { Balance, Shift } from '@/lib/api/types'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'
import { NeedsRange, RangeFields, useRange, useReport, type ProfitReport, type SalesReport } from './Reports'

type ShiftRow = Pick<Shift, 'id' | 'status' | 'opened_at' | 'variance_rp'> & { cashier_name: string; register_code: string }

export function Dashboard() {
  const { can, timezone } = useSession()
  const range = useRange()
  const sales = useReport<SalesReport>('/reports/sales', range.query, range.ready)
  const profit = useReport<ProfitReport>('/reports/profit', range.query, range.ready && can('reports.cost'))
  const low = useReport<Balance[]>('/reports/stock', 'low_stock=true&limit=10', can('reports.stock'))
  const shifts = useReport<ShiftRow[]>('/reports/shifts', 'limit=5', can('cashier.emergency_close'))

  return (
    <div className="space-y-4">
      <Toolbar>
        <RangeFields range={range} />
      </Toolbar>
      {!range.ready ? <NeedsRange /> : <QueryState query={sales}>
        {sales.data && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Banknote} label="Omzet" value={formatRp(sales.data.total_rp)} />
            <StatCard icon={ReceiptText} tone="info" label="Transaksi" value={String(sales.data.transaction_count)} />
            {can('reports.cost') && profit.data && (
              <>
                <StatCard icon={Coins} tone="warning" label="HPP" value={formatRp(profit.data.cogs_rp)} />
                <StatCard icon={TrendingUp} label="Laba kotor" value={formatRp(profit.data.gross_profit_rp)} tone={profit.data.gross_profit_rp.startsWith('-') ? 'danger' : undefined} />
              </>
            )}
          </div>
        )}
      </QueryState>}
      {can('reports.stock') && (
        <Card title="Stok menipis">
          <QueryState query={low} empty={low.data?.length === 0} emptyText="Tidak ada stok yang menipis.">
            <ul className="divide-y">
              {low.data?.map((b) => (
                <li key={b.product_id} className="flex min-h-12 items-center justify-between gap-2">
                  <Link className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline" href={`/persediaan/${b.product_id}`}>
                    {b.name}
                  </Link>
                  <Badge tone="warning">
                    {formatQty(b.base_qty)} {b.base_unit}
                  </Badge>
                </li>
              ))}
            </ul>
            {low.data?.length === 10 && (
              <p className="pt-2 text-sm text-muted-foreground">
                Hanya 10 pertama. <Link className="font-semibold text-primary underline" href="/persediaan">Buka Persediaan</Link> dan centang “Hanya stok menipis” untuk semuanya.
              </p>
            )}
          </QueryState>
        </Card>
      )}
      {can('cashier.emergency_close') && (
        <section className="space-y-2">
          <h2 className="font-bold">Shift terakhir</h2>
          <QueryState query={shifts} empty={shifts.data?.length === 0} emptyText="Belum ada shift.">
            <Table head={['Dibuka', 'Kasir', 'Terminal', 'Selisih']}>
              {shifts.data?.map((s) => (
                <tr key={s.id}>
                  <td className="whitespace-nowrap">{formatDateTime(s.opened_at, timezone)}</td>
                  <td>{s.cashier_name}</td>
                  <td>{s.register_code}</td>
                  <td className={s.variance_rp && s.variance_rp !== '0' ? 'font-semibold text-danger' : ''}>
                    {s.status === 'OPEN' ? <Badge tone="info">masih terbuka</Badge> : formatRp(s.variance_rp ?? '0')}
                  </td>
                </tr>
              ))}
            </Table>
          </QueryState>
        </section>
      )}
    </div>
  )
}
