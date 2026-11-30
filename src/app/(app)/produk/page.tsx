'use client'

import { FileSpreadsheet, Plus, Tags } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { LoadMore, Select, Table, TextInput, Toolbar } from '@/components/form/fields'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { QueryState } from '@/components/state/states'
import { ActiveBadge, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import type { Category, Product } from '@/lib/api/types'
import { useAll, usePaged } from '@/lib/api/useAll'
import { useDebounced } from '@/lib/useDebounced'
import { formatRp } from '@/lib/money'

function Products() {
  const { can } = useSession()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const term = useDebounced(search.trim(), 250)
  const params = new URLSearchParams({ ...(term && { search: term }), ...(category && { category_id: category }) }).toString()
  const query = usePaged<Product>(params ? `/products?${params}` : '/products')
  const categories = useAll<Category>('/categories')

  return (
    <>
      <PageTitle
        title="Produk"
        description="Daftar barang, satuan, dan harga jual."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-11">
              <Link href="/produk/master">
                <Tags aria-hidden />
                Kategori, merek, satuan
              </Link>
            </Button>
            {can('catalog.write') && can('pricing.write') && (
              <Button asChild variant="outline" className="h-11">
                <Link href="/produk/impor">
                  <FileSpreadsheet aria-hidden />
                  Impor dari Excel
                </Link>
              </Button>
            )}
            {can('catalog.write') && (
              <Button asChild className="h-11">
                <Link href="/produk/baru">
                  <Plus aria-hidden />
                  Tambah produk
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <Toolbar className="mb-3 flex flex-col gap-2 sm:flex-row">
        <TextInput aria-label="Cari produk" placeholder="Cari nama, SKU, atau barcode" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select aria-label="Saring kategori" className="sm:w-60" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Semua kategori</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Toolbar>
      <QueryState query={query} empty={query.items.length === 0} emptyText="Tidak ada produk yang cocok.">
        <Table head={['Produk', 'SKU', 'Satuan dan harga', 'Status']}>
          {query.items.map((p) => (
            <tr key={p.id}>
              <td>
                <Link href={`/produk/${p.id}`} className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-2 hover:underline">
                  {p.name}
                </Link>
              </td>
              <td>{p.sku}</td>
              <td>
                <div className="flex flex-wrap gap-1">
                  {p.units.map((u) => (
                    <Badge key={u.id} tone={u.selling_price_rp ? 'neutral' : 'warning'}>
                      {u.symbol}
                      {u.selling_price_rp ? ` ${formatRp(u.selling_price_rp)}` : ' (tanpa harga)'}
                    </Badge>
                  ))}
                </div>
              </td>
              <td><ActiveBadge active={p.is_active} /></td>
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
    <RequirePermission anyOf={['catalog.read']}>
      <Products />
    </RequirePermission>
  )
}
