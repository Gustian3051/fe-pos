'use client'

import { ArrowLeft, BookOpen, Boxes, History as HistoryIcon, Layers, Pencil, Tag } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { FormDialog, Table, TextInput, useAction } from '@/components/form/fields'
import { PageTitle } from '@/components/layout/AppShell'
import { ErrorNote, QueryState } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { ActiveBadge, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import type { Brand, Category, MeasureUnit, Product, ProductUnit } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatQty, formatRp, parseQtyInput } from '@/lib/money'
import { describeChain, formFromProduct, toConfigRequest, type ProductForm } from './model'
import { RecipeEditor } from './RecipeEditor'
import { PriceDialog } from './PriceDialog'
import { ModeField, ProductFields } from './ProductFields'
import { UnitEditor } from './UnitEditor'

function History({ productId, unit, onClose }: { productId: string; unit: ProductUnit; onClose: () => void }) {
  const { timezone, can, user } = useSession()
  // Nama pengguna lain hanya bisa dibaca pemegang izin pengguna.
  const users = useAll<{ id: string; username: string }>('/users', can('users.write'))
  const name = (id: string) => (id === user.id ? user.username : (users.data?.find((u) => u.id === id)?.username ?? id.slice(0, 8)))
  const query = useQuery({
    queryKey: ['price-history', unit.id],
    queryFn: () => api<{ price_version: string; old_price_rp: string | null; new_price_rp: string; changed_by: string; changed_at: string; reason: string }[]>('GET', `/products/${productId}/units/${unit.id}/price-history`),
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
        <DialogTitle>Histori harga {unit.unit_name}</DialogTitle>
        <QueryState query={query} empty={query.data?.data.length === 0}>
          <Table head={['Waktu', 'Dari', 'Menjadi', 'Oleh', 'Alasan']}>
            {query.data?.data.map((h) => (
              <tr key={h.price_version}>
                <td>{formatDateTime(h.changed_at, timezone)}</td>
                <td>{h.old_price_rp ? formatRp(h.old_price_rp) : '—'}</td>
                <td>{formatRp(h.new_price_rp)}</td>
                <td>{h.changed_by ? name(h.changed_by) : '—'}</td>
                <td>{h.reason}</td>
              </tr>
            ))}
          </Table>
        </QueryState>
      </DialogContent>
    </Dialog>
  )
}

function Barcodes({ product, unit }: { product: Product; unit: ProductUnit }) {
  const { can } = useSession()
  const client = useQueryClient()
  const action = useAction()
  const [code, setCode] = useState('')
  const [disabling, setDisabling] = useState<{ id: string; barcode: string } | null>(null)
  const reload = () => client.invalidateQueries({ queryKey: ['product', product.id] })
  const setActive = (id: string, is_active: boolean) =>
    action.run(async () => {
      await api('PATCH', `/barcodes/${id}`, { body: { is_active } })
      await reload()
      toast(is_active ? 'Barcode diaktifkan.' : 'Barcode dinonaktifkan.')
    })
  const add = () =>
    action.run(async () => {
      await api('POST', `/products/${product.id}/units/${unit.id}/barcodes`, { body: { barcode: code } })
      setCode('')
      await reload()
      toast('Barcode ditambahkan.')
    })
  return (
    <div className="space-y-2">
      <ul className="space-y-2 border-t pt-3">
        {unit.barcodes.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2">
            <span className={b.is_active ? 'font-mono' : 'font-mono text-muted-foreground line-through'}>{b.barcode}</span>
            {can('catalog.write') && (
              <Button
                variant="outline"
                className="h-11"
                aria-label={`${b.is_active ? 'Nonaktifkan' : 'Aktifkan'} barcode ${b.barcode}`}
                onClick={() => (b.is_active ? setDisabling(b) : void setActive(b.id, true))}
              >
                {b.is_active ? 'Nonaktifkan' : 'Aktifkan'}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {can('catalog.write') && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
          <TextInput aria-label={`Barcode baru ${unit.unit_name}`} placeholder="Barcode baru" value={code} onChange={(e) => setCode(e.target.value)} required />
          <Button type="submit" variant="outline" className="h-11" disabled={action.busy}>
            Tambah
          </Button>
        </form>
      )}
      <ErrorNote error={action.error} />
      {disabling && (
        <ConfirmDialog title="Nonaktifkan barcode?" confirmLabel="Ya, nonaktifkan" onConfirm={() => setActive(disabling.id, false)} onClose={() => setDisabling(null)}>
          Barcode {disabling.barcode} tidak akan dikenali saat discan di kasir.
        </ConfirmDialog>
      )}
    </div>
  )
}

function Detail({ product }: { product: Product }) {
  const { can } = useSession()
  const client = useQueryClient()
  const categories = useAll<Category>('/categories')
  const brands = useAll<Brand>('/brands')
  const units = useAll<MeasureUnit>('/units')
  const [editing, setEditing] = useState<'info' | 'units' | null>(null)
  // Versi saat dialog dibuka: perubahan orang lain tidak boleh tertimpa diam-diam.
  const [version, setVersion] = useState(product.version)
  const [form, setForm] = useState<ProductForm>(() => formFromProduct(product))
  const [pricing, setPricing] = useState<ProductUnit | null>(null)
  const [history, setHistory] = useState<ProductUnit | null>(null)
  const [editingRecipe, setEditingRecipe] = useState(false)
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('resep') === '1') {
      setEditingRecipe(true)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  const restrictedClass = categories.data?.find((c) => c.id === form.categoryId)?.regulatory_class ?? product.regulatory_class
  const abilities = { pricing: can('pricing.write'), compliance: can('compliance.write'), restricted: restrictedClass !== 'GENERAL' }
  const reload = () => client.invalidateQueries({ queryKey: ['product', product.id] })
  const open = (what: 'info' | 'units') => {
    setForm(formFromProduct(product))
    setVersion(product.version)
    setEditing(what)
  }

  const saveInfo = async () => {
    const minimum = parseQtyInput(form.minimum || '0')
    if (minimum === null) throw new Error('Stok minimum bukan angka yang sah.')
    await api('PATCH', `/products/${product.id}`, {
      ifMatch: version,
      body: {
        sku: form.sku, name: form.name, category_id: form.categoryId, minimum_base_qty: minimum, is_active: form.isActive,
        // Merek yang dikirim harus aktif, jadi hanya dikirim bila memang diganti.
        ...(form.brandId !== (product.brand_id ?? '') && { brand_id: form.brandId || null }),
      },
    })
    await reload()
  }
  const saveUnits = async () => {
    await api('PUT', `/products/${product.id}/unit-configuration`, { ifMatch: version, body: toConfigRequest(form, abilities, product) })
    await reload()
  }

  const names = Object.fromEntries((units.data ?? []).map((u) => [u.id, u.symbol]))
  const chain = product.inventory_mode === 'PACKAGED' ? describeChain(product.base_unit_id, formFromProduct(product).rows, names) : ''

  return (
    <>
      <PageTitle
        title={product.name}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-11">
              <Link href="/produk">
                <ArrowLeft aria-hidden />
                Kembali
              </Link>
            </Button>
            {can('inventory.read') && (
              <Button asChild variant="outline" className="h-11">
                <Link href={`/persediaan/${product.id}`}>
                  <Boxes aria-hidden />
                  Lihat stok
                </Link>
              </Button>
            )}
            {can('catalog.write') && (
              <>
                <Button variant="outline" className="h-11" onClick={() => open('info')}>
                  <Pencil aria-hidden />
                  Ubah data
                </Button>
                <Button variant="outline" className="h-11" onClick={() => open('units')}>
                  <Layers aria-hidden />
                  Ubah satuan
                </Button>
                {product.inventory_mode === 'RECIPE' && (
                  <Button variant="outline" className="h-11" onClick={() => setEditingRecipe(true)}>
                    <BookOpen aria-hidden />
                    Ubah resep
                  </Button>
                )}
              </>
            )}
          </div>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge>SKU {product.sku}</Badge>
        <Badge tone="info">{product.inventory_mode === 'PACKAGED' ? 'Kemasan fisik' : product.inventory_mode === 'RECIPE' ? 'Racikan' : 'Curah'}</Badge>
        <Badge>stok minimum {formatQty(product.minimum_base_qty)}</Badge>
        <ActiveBadge active={product.is_active} />
      </div>
      {chain && <p className="mb-3 rounded-xl border border-primary/30 bg-accent p-4 font-bold text-accent-foreground">{chain}</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {product.units.map((unit) => (
          <section key={unit.id} aria-label={`Satuan ${unit.unit_name}`} className="space-y-3 rounded-xl border bg-card p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">
                {unit.unit_name} ({unit.symbol}) × {formatQty(unit.factor)}
              </h2>
              <p className="text-xl font-extrabold text-primary">{unit.selling_price_rp ? formatRp(unit.selling_price_rp) : 'Tanpa harga'}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {unit.is_sellable ? 'Dijual' : 'Tidak dijual'} · {unit.is_purchasable ? 'dibeli' : 'tidak dibeli'} · {unit.is_active ? 'aktif' : 'nonaktif'}
              {unit.restricted_packaging_code ? ` · kode ${unit.restricted_packaging_code}` : ''}
            </p>
            {can('pricing.write') && (
              <div className="flex gap-2">
                <Button variant="outline" className="h-11" onClick={() => setPricing(unit)}>
                  <Tag aria-hidden />
                  Ubah harga
                </Button>
                <Button variant="outline" className="h-11" onClick={() => setHistory(unit)}>
                  <HistoryIcon aria-hidden />
                  Histori
                </Button>
              </div>
            )}
            <Barcodes product={product} unit={unit} />
          </section>
        ))}
      </div>
      {editing === 'info' && (
        <FormDialog wide success="Data produk tersimpan." title="Ubah data produk" onClose={() => setEditing(null)} onSubmit={saveInfo}>
          <ProductFields form={form} onChange={setForm} categories={categories.data ?? []} brands={brands.data ?? []} lockClass={can('compliance.write') ? undefined : product.regulatory_class} />
        </FormDialog>
      )}
      {editing === 'units' && (
        <FormDialog wide success="Satuan tersimpan." title="Ubah satuan dan kemasan" onClose={() => setEditing(null)} onSubmit={saveUnits}>
          <Alert tone="info" title="Catatan">
            <p>
              Setelah ada mutasi stok, hanya pilihan dijual, dibeli, aktif dan kode kemasan yang bisa diubah. Mengisi harga tidak otomatis membuat satuan dijual: centang "Dijual" di sini.
            </p>
          </Alert>
          <ModeField form={form} onChange={setForm} />
          <UnitEditor form={form} onChange={setForm} units={units.data ?? []} can={abilities} restrictedClass={restrictedClass} locked={new Set(product.units.map((u) => u.unit_id))} />
        </FormDialog>
      )}
      {pricing && <PriceDialog productId={product.id} unit={pricing} onClose={() => setPricing(null)} />}
      {history && <History productId={product.id} unit={history} onClose={() => setHistory(null)} />}
      {editingRecipe && <RecipeEditor productId={product.id} onClose={() => setEditingRecipe(false)} />}
    </>
  )
}

export function ProductDetail({ id }: { id: string }) {
  const query = useQuery({ queryKey: ['product', id], queryFn: () => api<Product>('GET', `/products/${id}`) })
  return <QueryState query={query}>{query.data && <Detail product={query.data.data} />}</QueryState>
}
