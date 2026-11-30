'use client'

import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ScanLine, ShoppingCart, Store } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type FormEvent } from 'react'
import { LoadMore } from '@/components/form/fields'
import { Empty, QueryState } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useSession } from '@/features/auth/session'
import { MyShift } from '@/features/shift/MyShift'
import { useCurrentShift } from '@/features/shift/useCurrentShift'
import { api } from '@/lib/api/client'
import type { Balance, Category, Product, ProductUnit } from '@/lib/api/types'
import { useAll, usePaged } from '@/lib/api/useAll'
import { formatQty, formatRp } from '@/lib/money'
import { useHasPending } from '@/lib/pending/useDeferred'
import { useDebounced } from '@/lib/useDebounced'
import { cn } from '@/lib/utils'
import { storedCart, type CartLine } from './cart'
import { CartPanel, cartTotal, useCart } from './CartPanel'
import { Done } from './Done'
import { PaymentDialog, type SaleResult } from './PaymentDialog'
import { createScanQueue, resolveBarcode, sellable, toLine } from './scan'

function UnitPicker({ product, balance, onPick, onClose }: { product: Product; balance?: Balance; onPick: (unit: ProductUnit) => void; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{product.name}</DialogTitle>
        <div className="grid gap-2">
          {sellable(product).map((unit) => {
            const physical = balance?.buckets.find((b) => b.product_unit_id === unit.id)
            return (
              <Button key={unit.id} variant="outline" className="h-auto min-h-16 justify-between rounded-xl px-4" onClick={() => onPick(unit)}>
                <span className="text-left">
                  {unit.unit_name}
                  {physical && <span className="block text-xs text-muted-foreground">di rak {formatQty(physical.quantity)}</span>}
                </span>
                <span className="text-lg font-extrabold text-primary">{formatRp(unit.selling_price_rp!)}</span>
              </Button>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Dua huruf pertama nama; produk tidak punya foto. */
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase()

function Chips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const categories = useAll<Category>('/categories')
  const active = categories.data?.filter((c) => c.is_active) ?? []
  // Hanya saringan tambahan: bila gagal dimuat, kasir tetap jalan tanpanya.
  if (active.length === 0) return null
  return (
    <div role="group" aria-label="Kategori" className="flex gap-2 overflow-x-auto pb-1">
      {[{ id: '', name: 'Semua' }, ...active].map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
          className={cn(
            'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors',
            value === c.id ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:border-primary hover:bg-accent',
          )}
        >
          {c.name}
        </button>
      ))}
    </div>
  )
}

function Grid({ search, category, onChoose }: { search: string; category: string; onChoose: (product: Product, balance?: Balance) => void }) {
  const params = `${search ? `&search=${encodeURIComponent(search)}` : ''}${category ? `&category_id=${category}` : ''}`
  const query = usePaged<Product>(`/products?sellable=true&limit=24${params}`)
  // Stok diminta per halaman produk, jadi kartu lama tidak kehilangan stoknya.
  const stock = useQueries({
    queries: (query.data?.pages ?? []).filter((page) => page.data.length > 0).map((page) => {
      const ids = page.data.map((p) => p.id)
      return {
        queryKey: ['stock', ids],
        queryFn: async () => (await api<Balance[]>('GET', `/inventory?limit=100&${ids.map((id) => `product_id=${id}`).join('&')}`)).data,
      }
    }),
  })
  const balances = new Map(stock.flatMap((q) => q.data ?? []).map((b) => [b.product_id, b]))

  return (
    <QueryState query={query} empty={query.items.length === 0} emptyText="Tidak ada produk yang bisa dijual.">
      <ul aria-label="Daftar produk" className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
        {query.items.map((product) => {
          const units = sellable(product)
          if (units.length === 0) return null
          const balance = balances.get(product.id)
          return (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onChoose(product, balance)}
                className="flex h-full min-h-24 w-full flex-col gap-1 rounded-xl border bg-card p-3 text-left shadow-card transition hover:border-primary hover:shadow-md active:scale-[0.98]"
              >
                <span className="flex items-start gap-2">
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-xs font-extrabold text-accent-foreground">
                    {initials(product.name)}
                  </span>
                  <span className="min-w-0 text-sm leading-snug font-semibold break-words">{product.name}</span>
                </span>
                <span className="mt-auto flex flex-wrap items-center justify-between gap-1">
                  <span className="text-base font-extrabold text-primary">{formatRp(units[0].selling_price_rp!)}</span>
                  {balance?.low_stock && <Badge tone="warning">stok menipis</Badge>}
                </span>
                <span className="text-xs text-muted-foreground">
                  {units[0].unit_name}
                  {units.length > 1 ? ` · ${units.length} satuan` : ''}
                  {balance ? ` · stok ${formatQty(balance.base_qty)} ${balance.base_unit}` : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <LoadMore query={query} />
    </QueryState>
  )
}

function Selling({ shiftId }: { shiftId: string }) {
  const { user } = useSession()
  const client = useQueryClient()
  const cart = useCart(user.id)
  const locked = useHasPending(user.id, ['sale'])
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState('')
  const [picking, setPicking] = useState<{ product: Product; balance?: Balance } | null>(null)
  // Salinan keranjang saat "Bayar" ditekan; dialog menjual persis isi ini.
  const [paying, setPaying] = useState<CartLine[] | null>(null)
  const [scanning, setScanning] = useState(0)
  const [misses, setMisses] = useState<string[]>([])
  const [sheet, setSheet] = useState(false)
  const [sale, setSale] = useState<SaleResult | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const term = useDebounced(search.trim(), 250)
  const lockedRef = useRef(locked)
  lockedRef.current = locked

  const add = useCallback(
    (line: Parameters<typeof cart.add>[0]) => {
      if (lockedRef.current) {
        setMisses((list) => [...list, `${line.name} (${line.unit}) TIDAK ditambahkan: selesaikan transaksi yang belum pasti.`])
        return
      }
      cart.add(line)
      setNotice(`${line.name} (${line.unit}) masuk keranjang.`)
    },
    [cart.add],
  )

  const scan = useMemo(
    () =>
      createScanQueue(
        resolveBarcode,
        (line) => {
          add(line)
          setSearch('')
        },
        (miss, error) => {
          // Bukan barcode: perlakukan sebagai pencarian.
          setSearch(miss)
          // Hasil pencarian tidak boleh tersembunyi oleh chip yang sedang aktif.
          setCategory('')
          // Angka panjang hampir pasti hasil scan: barang itu belum masuk, jadi
          // peringatannya tidak boleh hilang tertimpa scan berikutnya.
          if (error || /^\d{6,}$/.test(miss))
            setMisses((list) => [...list, error ? `Gagal memeriksa "${miss}". Scan ulang.` : `Barcode "${miss}" tidak dikenal; barang belum masuk keranjang.`])
          else setNotice(`Menampilkan hasil pencarian "${miss}".`)
        },
        setScanning,
      ),
    [add],
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = text.trim()
    if (!value) return
    setText('')
    scan(value)
  }

  const choose = (product: Product, balance?: Balance) => {
    const units = sellable(product)
    if (units.length === 1) add(toLine(product, units[0]))
    else setPicking({ product, balance })
  }

  const stillCurrent = () => {
    const signature = (lines: CartLine[]) => JSON.stringify(lines.map((l) => [l.productUnitId, l.qty]))
    return paying !== null && signature(storedCart(user.id)) === signature(paying)
  }

  const finish = (result: SaleResult) => {
    setPaying(null)
    setMisses([])
    setSheet(false)
    cart.clear()
    setSale(result)
    void client.invalidateQueries()
  }

  const panel = (heading: boolean) => (
    <CartPanel userId={user.id} heading={heading} locked={locked} waiting={scanning > 0} onPay={() => setPaying(cart.lines)} />
  )

  return (
    <div className="lg:grid lg:h-[calc(100dvh-2.5rem)] lg:grid-cols-[1fr_22rem] lg:gap-4">
      <div className="min-h-0 space-y-3 overflow-y-auto pb-24 lg:pr-1 lg:pb-0">
        <form onSubmit={submit} className="relative">
          <ScanLine aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary" />
          <Input
            ref={input}
            aria-label="Cari atau scan"
            placeholder="Cari nama / SKU atau scan barcode…"
            className="h-14 rounded-xl border-2 border-primary bg-card pl-12 text-base shadow-card md:text-base"
            value={text}
            autoFocus
            autoComplete="off"
            onChange={(e) => {
              setText(e.target.value)
              setSearch(e.target.value)
            }}
          />
        </form>
        <Chips
          value={category}
          onChange={(id) => {
            setCategory(id)
            // Fokus kembali ke kolom scan agar scanner tidak menekan chip.
            input.current?.focus()
          }}
        />
        <p role="status" className="min-h-5 text-sm font-semibold text-primary">{notice}</p>
        {misses.length > 0 && (
          <Alert tone="danger" role="alert">
            {misses.map((miss, i) => (
              <p key={i} className="font-semibold">
                {miss}
              </p>
            ))}
            <Button variant="outline" className="h-11" onClick={() => setMisses([])}>
              Sudah diperiksa
            </Button>
          </Alert>
        )}
        <Grid search={term} category={category} onChoose={choose} />
      </div>
      <div className="hidden min-h-0 overflow-hidden rounded-xl border bg-card shadow-card lg:block">{panel(true)}</div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-3 shadow-[0_-4px_16px_rgb(16_60_35/0.08)] lg:hidden">
        <Button className="h-14 w-full bg-pay text-base font-bold" onClick={() => setSheet(true)}>
          <ShoppingCart aria-hidden />
          Keranjang {cart.lines.length} · {formatRp(cartTotal(cart.lines))}
        </Button>
      </div>
      {sheet && (
        <Dialog open onOpenChange={setSheet}>
          <DialogContent aria-describedby={undefined} className="flex h-[90dvh] flex-col gap-0 overflow-hidden p-0">
            <DialogTitle className="px-4 py-3">Keranjang</DialogTitle>
            <div className="min-h-0 flex-1">{panel(false)}</div>
          </DialogContent>
        </Dialog>
      )}
      {picking && (
        <UnitPicker
          {...picking}
          onClose={() => setPicking(null)}
          onPick={(unit) => {
            add(toLine(picking.product, unit))
            setPicking(null)
          }}
        />
      )}
      {paying && (
        <PaymentDialog
          sessionId={shiftId}
          lines={paying}
          stillCurrent={stillCurrent}
          onPrices={cart.reprice}
          onClose={() => setPaying(null)}
          onSold={finish}
          onDeferred={() => {
            setPaying(null)
            setSheet(false)
          }}
        />
      )}
      {sale && (
        <Done
          sale={sale}
          onClose={(typed) => {
            setSale(null)
            setNotice('')
            if (typed) {
              setText(typed)
              setSearch(typed)
            }
            // Fokus setelah dialog lepas agar karakter berikutnya masuk ke sini.
            requestAnimationFrame(() => input.current?.focus())
          }}
        />
      )}
    </div>
  )
}

export function Register() {
  const current = useCurrentShift()
  return (
    <QueryState query={current}>
      {current.shift ? (
        <Selling shiftId={current.shift.id} />
      ) : (
        <div className="mx-auto max-w-md space-y-4 py-6">
          <Empty icon={Store}>Buka shift dulu sebelum berjualan.</Empty>
          <MyShift />
        </div>
      )}
    </QueryState>
  )
}
