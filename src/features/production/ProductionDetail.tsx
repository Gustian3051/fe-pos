'use client'

import { ArrowLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { PageTitle } from '@/components/layout/AppShell'
import { Table } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import type { ProductionOrder } from '@/lib/api/types'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'

function Detail({ order }: { order: ProductionOrder }) {
  const { timezone } = useSession()
  return (
    <>
      <PageTitle
        title={`Produksi ${order.number}`}
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/produksi">
              <ArrowLeft aria-hidden />
              Kembali
            </Link>
          </Button>
        }
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <Badge>{order.product_name} — {order.unit_name}</Badge>
        <Badge>Jumlah: {formatQty(order.quantity)}</Badge>
        <Badge tone="info">COGS: {formatRp(order.cogs_rp)}</Badge>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Diproduksi: {formatDateTime(order.produced_at, timezone)}
        {order.notes && ` · ${order.notes}`}
      </p>
      <section className="space-y-2">
        <h2 className="font-bold">Bahan yang dikonsumsi</h2>
        <Table head={['Bahan', 'Jumlah', 'Biaya']}>
          {order.items.map((item) => (
            <tr key={item.id}>
              <td>{item.ingredient_name}</td>
              <td>{formatQty(item.qty)}</td>
              <td>{formatRp(item.cost_rp)}</td>
            </tr>
          ))}
        </Table>
      </section>
    </>
  )
}

export function ProductionDetail({ id }: { id: string }) {
  const query = useQuery({ queryKey: ['production-order', id], queryFn: () => api<ProductionOrder>('GET', `/production-orders/${id}`) })
  return <QueryState query={query}>{query.data && <Detail order={query.data.data} />}</QueryState>
}
