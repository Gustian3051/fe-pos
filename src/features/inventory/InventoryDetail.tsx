'use client'

import { ArrowLeft, PackageOpen, PackagePlus, SlidersHorizontal } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { LoadMore, Table } from '@/components/form/fields'
import { PageTitle } from '@/components/layout/AppShell'
import { QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import type { Balance, Product } from '@/lib/api/types'
import { usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'
import { useHasPending } from '@/lib/pending/useDeferred'
import { AdjustmentDialog, OpeningDialog, UnpackDialog } from './commands'

const KIND: Record<string, string> = {
  OPENING: 'Stok awal', PURCHASE: 'Pembelian', SALE: 'Penjualan', ADJUSTMENT_IN: 'Koreksi masuk', ADJUSTMENT_OUT: 'Koreksi keluar',
  UNPACK_OUT: 'Dibuka', UNPACK_IN: 'Hasil buka',
  SALE_RETURN: 'Retur penjualan', PURCHASE_RETURN: 'Retur ke supplier', PURCHASE_CORRECTION: 'Koreksi harga beli',
  PRODUCTION: 'Produksi',
}

type Movement = {
  id: string; kind: string; source_type: string; source_id: string; product_unit_id: string
  base_delta: string; bucket_delta: string | null; qty_after: string; created_at: string; value_delta_rp?: string
}

const signed = (value: string) => (value.startsWith('-') ? `-${formatQty(value.slice(1))}` : `+${formatQty(value)}`)

function Source({ movement }: { movement: Movement }) {
  const { can } = useSession()
  if (movement.source_type === 'SALE' && can('sales.read.own', 'sales.read.all'))
    return <Link className="text-primary underline" href={`/penjualan/${movement.source_id}`}>lihat</Link>
  if (movement.source_type === 'PURCHASE' && can('purchasing.read'))
    return <Link className="text-primary underline" href={`/pembelian/${movement.source_id}`}>lihat</Link>
  if (movement.source_type === 'PRODUCTION' && can('production.read'))
    return <Link className="text-primary underline" href={`/produksi/${movement.source_id}`}>lihat</Link>
  return null
}

function Movements({ id, units }: { id: string; units: Product['units'] }) {
  const { timezone } = useSession()
  const query = usePaged<Movement>(`/inventory/${id}/movements`)
  const withValue = query.items.some((m) => m.value_delta_rp !== undefined)
  return (
    <section className="space-y-2">
      <h2 className="font-bold">Kartu stok</h2>
      <QueryState query={query} empty={query.items.length === 0} emptyText="Belum ada mutasi.">
        <Table head={['Waktu', 'Jenis', 'Satuan', 'Perubahan (dasar)', 'Kemasan', 'Saldo', ...(withValue ? ['Nilai'] : []), '']}>
          {query.items.map((m) => (
            <tr key={m.id}>
              <td className="whitespace-nowrap">{formatDateTime(m.created_at, timezone)}</td>
              <td>{KIND[m.kind] ?? m.kind}</td>
              <td>{units.find((u) => u.id === m.product_unit_id)?.unit_name}</td>
              <td>{m.base_delta === '0' ? '—' : signed(m.base_delta)}</td>
              <td>{m.bucket_delta && m.bucket_delta !== '0' ? signed(m.bucket_delta) : '—'}</td>
              <td>{formatQty(m.qty_after)}</td>
              {withValue && <td>{m.value_delta_rp !== undefined ? formatRp(m.value_delta_rp) : ''}</td>}
              <td><Source movement={m} /></td>
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </section>
  )
}

function Detail({ balance, product }: { balance: Balance; product: Product }) {
  const { can, user } = useSession()
  const blocked = useHasPending(user.id, ['opening', 'adjustment', 'unpack'])
  const [dialog, setDialog] = useState<'opening' | 'adjustment' | 'unpack' | null>(null)
  const movements = usePaged<Movement>(`/inventory/${balance.product_id}/movements`)
  const fresh = movements.isSuccess && movements.items.length === 0
  const close = () => setDialog(null)
  const props = { product, balance, onClose: close }

  return (
    <div className="space-y-4">
      <PageTitle
        title={balance.name}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-11"><Link href="/persediaan"><ArrowLeft aria-hidden />Kembali</Link></Button>
            {can('inventory.opening') && fresh && product.is_active && (
              <Button className="h-11" disabled={blocked} onClick={() => setDialog('opening')}><PackagePlus aria-hidden />Stok awal</Button>
            )}
            {can('inventory.adjust') && (
              <Button variant="outline" className="h-11" disabled={blocked} onClick={() => setDialog('adjustment')}><SlidersHorizontal aria-hidden />Koreksi stok</Button>
            )}
            {can('inventory.unpack') && balance.inventory_mode === 'PACKAGED' && product.packaging_edges.length > 0 && (
              <Button variant="outline" className="h-11" disabled={blocked} onClick={() => setDialog('unpack')}><PackageOpen aria-hidden />Buka kemasan</Button>
            )}
          </div>
        }
      />
      <div className="space-y-1 rounded-xl border bg-card p-4 shadow-card">
        <p className="text-sm text-muted-foreground">Jumlah setara satuan dasar</p>
        <p className="text-3xl font-extrabold text-primary">{formatQty(balance.base_qty)} {balance.base_unit}</p>
        {balance.low_stock && <Badge tone="warning">Stok menipis</Badge>}
        {balance.value_rp !== undefined && (
          <p className="text-sm">Nilai persediaan {formatRp(balance.value_rp)}{balance.average_cost_per_base ? ` · modal rata-rata Rp${formatQty(balance.average_cost_per_base)} per ${balance.base_unit}` : ''}</p>
        )}
      </div>
      {balance.inventory_mode === 'PACKAGED' && (
        <section className="space-y-2">
          <h2 className="font-bold">Kemasan fisik di rak</h2>
          <p className="text-sm text-muted-foreground">Hanya jumlah ini yang bisa dijual per kemasan. Angka setara di atas bukan jumlah kemasan utuh.</p>
          <div role="table" aria-label="Kemasan fisik" className="grid gap-2 sm:grid-cols-3">
            {balance.buckets.map((b) => (
              <div role="row" key={b.product_unit_id} className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-card">
                <span role="cell">{b.unit_name}</span>
                <span role="cell" className="text-2xl font-extrabold">{formatQty(b.quantity)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <Movements id={balance.product_id} units={product.units} />
      {dialog === 'opening' && <OpeningDialog {...props} />}
      {dialog === 'adjustment' && <AdjustmentDialog {...props} />}
      {dialog === 'unpack' && <UnpackDialog {...props} />}
    </div>
  )
}

export function InventoryDetail({ id }: { id: string }) {
  const balance = useQuery({ queryKey: ['inventory', id], queryFn: () => api<Balance>('GET', `/inventory/${id}`) })
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api<Product>('GET', `/products/${id}`) })
  const failed = balance.isError ? balance : product
  const query = { isPending: balance.isPending || product.isPending, isError: balance.isError || product.isError, error: failed.error, refetch: () => { void balance.refetch(); void product.refetch() } }
  return (
    <QueryState query={query}>
      {balance.data && product.data && <Detail balance={balance.data.data} product={product.data.data} />}
    </QueryState>
  )
}
