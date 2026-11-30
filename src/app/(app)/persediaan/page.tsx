'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, LoadMore, Table, TextInput, Toolbar } from '@/components/form/fields'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import type { Balance } from '@/lib/api/types'
import { usePaged } from '@/lib/api/useAll'
import { formatQty, formatRp } from '@/lib/money'
import { useDebounced } from '@/lib/useDebounced'

function Stock() {
  const [search, setSearch] = useState('')
  const [low, setLow] = useState(false)
  const term = useDebounced(search.trim(), 250)
  const params = new URLSearchParams({ ...(term && { search: term }), ...(low && { low_stock: 'true' }) }).toString()
  const query = usePaged<Balance>(params ? `/inventory?${params}` : '/inventory')
  const withValue = query.items.some((b) => b.value_rp !== undefined)

  return (
    <>
      <PageTitle title="Persediaan" description="Jumlah barang yang ada di toko saat ini." />
      <Toolbar className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <TextInput aria-label="Cari stok" placeholder="Cari nama atau SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Check label="Hanya stok menipis" checked={low} onChange={(e) => setLow(e.target.checked)} />
      </Toolbar>
      <QueryState query={query} empty={query.items.length === 0} emptyText="Tidak ada stok yang cocok.">
        <Table head={['Produk', 'Setara satuan dasar', 'Kemasan fisik', ...(withValue ? ['Nilai'] : [])]}>
          {query.items.map((b) => (
            <tr key={b.product_id}>
              <td>
                <Link href={`/persediaan/${b.product_id}`} className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
                  {b.name}
                </Link>
              </td>
              <td>
                {formatQty(b.base_qty)} {b.base_unit}
                {b.low_stock && <Badge tone="warning" className="ml-2">menipis</Badge>}
              </td>
              <td>{b.inventory_mode === 'PACKAGED' ? b.buckets.map((k) => `${formatQty(k.quantity)} ${k.unit_name}`).join(' · ') : '—'}</td>
              {withValue && <td>{b.value_rp !== undefined ? formatRp(b.value_rp) : ''}</td>}
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </>
  )
}

export default function Page() {
  return (
    <RequirePermission anyOf={['inventory.read']}>
      <Stock />
    </RequirePermission>
  )
}
