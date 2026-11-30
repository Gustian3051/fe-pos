'use client'

import { Banknote, Coins, Download, HandCoins, PackageX, ReceiptText, RotateCcw, Scale, TrendingUp, Wallet } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Check, Field, LoadMore, Table, TextInput, Toolbar } from '@/components/form/fields'
import { Empty, QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/session'
import { ShiftList } from '@/features/shift/ShiftList'
import { api } from '@/lib/api/client'
import type { Balance } from '@/lib/api/types'
import { usePaged } from '@/lib/api/useAll'
import { todayIn } from '@/lib/date'
import { formatQty, formatRp } from '@/lib/money'

export type SalesReport = {
  transaction_count: number
  gross_rp: string
  return_rp: string
  total_rp: string
  payment_breakdown: { method: string; amount_rp: string }[]
  daily: { date: string; transaction_count: number; gross_rp: string; return_rp: string; total_rp: string }[]
}
type ProfitLines = {
  revenue_rp: string
  cogs_rp: string
  gross_profit_rp: string
  damaged_loss_rp: string
  purchase_variance_rp: string
  expense_rp: string
  net_after_rp: string
}
export type ProfitReport = ProfitLines & { daily: (ProfitLines & { date: string })[] }

export const METHOD_LABELS: Record<string, string> = { CASH: 'Tunai', QRIS: 'QRIS', TRANSFER: 'Transfer' }

export function useReport<T>(path: string, query: string, enabled = true) {
  return useQuery({ queryKey: [path, query], queryFn: async () => (await api<T>('GET', `${path}?${query}`)).data, enabled })
}

export function useRange() {
  const { timezone } = useSession()
  const today = todayIn(timezone)
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  return { from, to, setFrom, setTo, query: `from=${from}&to=${to}`, ready: from !== '' && to !== '' }
}

export function RangeFields({ range }: { range: ReturnType<typeof useRange> }) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Dari">
        <TextInput type="date" value={range.from} onChange={(e) => range.setFrom(e.target.value)} />
      </Field>
      <Field label="Sampai">
        <TextInput type="date" value={range.to} onChange={(e) => range.setTo(e.target.value)} />
      </Field>
    </div>
  )
}

// Unduhan memakai cookie sesi pada origin yang sama. Dimatikan bila filternya
// ditolak server, agar yang terunduh bukan pesan galat.
const Csv = ({ href, disabled }: { href: string; disabled?: boolean }) =>
  disabled ? (
    <Button variant="outline" className="h-11" disabled>
      <Download aria-hidden />
      Unduh CSV
    </Button>
  ) : (
    <Button asChild variant="outline" className="h-11">
      <a href={href} download>
        <Download aria-hidden />
        Unduh CSV
      </a>
    </Button>
  )

export const NeedsRange = () => <Empty>Isi tanggal “Dari” dan “Sampai”.</Empty>

function SalesTab() {
  const range = useRange()
  const query = useReport<SalesReport>('/reports/sales', range.query, range.ready)
  const data = query.data
  return (
    <div className="space-y-3">
      <Toolbar className="flex flex-wrap items-end justify-between gap-2">
        <RangeFields range={range} />
        <Csv href={`/api/v1/reports/sales?${range.query}&format=csv`} disabled={!range.ready || query.isError} />
      </Toolbar>
      {!range.ready ? <NeedsRange /> : <QueryState query={query}>
        {data && (
          <>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={Banknote} label="Omzet bersih" value={formatRp(data.total_rp)} />
              <StatCard icon={TrendingUp} tone="info" label="Penjualan" value={formatRp(data.gross_rp)} />
              <StatCard icon={RotateCcw} tone="warning" label="Retur" value={formatRp(data.return_rp)} />
              <StatCard icon={ReceiptText} label="Jumlah transaksi" value={String(data.transaction_count)} />
            </div>
            <p className="rounded-xl border bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground">
              {data.payment_breakdown.map((p) => `${METHOD_LABELS[p.method]} ${formatRp(p.amount_rp)}`).join(' · ') || 'Belum ada pembayaran.'}
            </p>
            <Table head={['Tanggal', 'Transaksi', 'Penjualan', 'Retur', 'Omzet bersih']}>
              {data.daily.map((d) => (
                <tr key={d.date}>
                  <td>{d.date}</td>
                  <td>{d.transaction_count}</td>
                  <td>{formatRp(d.gross_rp)}</td>
                  <td>{formatRp(d.return_rp)}</td>
                  <td>{formatRp(d.total_rp)}</td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </QueryState>}
    </div>
  )
}

function ProfitTab() {
  const range = useRange()
  const query = useReport<ProfitReport>('/reports/profit', range.query, range.ready)
  const data = query.data
  return (
    <div className="space-y-3">
      <Toolbar className="flex flex-wrap items-end justify-between gap-2">
        <RangeFields range={range} />
        <Csv href={`/api/v1/reports/profit?${range.query}&format=csv`} disabled={!range.ready || query.isError} />
      </Toolbar>
      {!range.ready ? <NeedsRange /> : <QueryState query={query}>
        {data && (
          <>
            <div className="grid gap-2 sm:grid-cols-3">
              <StatCard icon={Banknote} label="Omzet" value={formatRp(data.revenue_rp)} />
              <StatCard icon={Coins} tone="info" label="HPP" value={formatRp(data.cogs_rp)} />
              <StatCard icon={TrendingUp} label="Laba kotor" value={formatRp(data.gross_profit_rp)} tone={data.gross_profit_rp.startsWith('-') ? 'danger' : undefined} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={PackageX} tone="warning" label="Barang rusak" value={formatRp(data.damaged_loss_rp)} />
              <StatCard icon={Scale} label="Selisih retur & koreksi beli" value={formatRp(data.purchase_variance_rp)} tone={data.purchase_variance_rp.startsWith('-') ? 'danger' : undefined} />
              <StatCard icon={Wallet} tone="warning" label="Biaya dari laci" value={formatRp(data.expense_rp)} />
              <StatCard icon={HandCoins} label="Laba setelah biaya" value={formatRp(data.net_after_rp)} tone={data.net_after_rp.startsWith('-') ? 'danger' : undefined} />
            </div>
            <p className="text-sm text-muted-foreground">
              Omzet dan HPP sudah dikurangi retur. Laba setelah biaya = laba kotor − barang rusak + selisih retur & koreksi pembelian − biaya dari laci; tidak
              termasuk biaya yang dibayar di luar laci, jadi belum laba bersih toko.
            </p>
            <Table head={['Tanggal', 'Omzet', 'HPP', 'Laba kotor', 'Rusak', 'Selisih beli', 'Biaya laci', 'Setelah biaya']}>
              {data.daily.map((d) => (
                <tr key={d.date}>
                  <td>{d.date}</td>
                  <td>{formatRp(d.revenue_rp)}</td>
                  <td>{formatRp(d.cogs_rp)}</td>
                  <td>{formatRp(d.gross_profit_rp)}</td>
                  <td>{formatRp(d.damaged_loss_rp)}</td>
                  <td>{formatRp(d.purchase_variance_rp)}</td>
                  <td>{formatRp(d.expense_rp)}</td>
                  <td>{formatRp(d.net_after_rp)}</td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </QueryState>}
    </div>
  )
}

function StockTab() {
  const [low, setLow] = useState(false)
  const params = low ? 'low_stock=true' : ''
  const query = usePaged<Balance>(params ? `/reports/stock?${params}` : '/reports/stock')
  const withValue = query.items.some((b) => b.value_rp !== undefined)
  return (
    <div className="space-y-3">
      <Toolbar className="flex flex-wrap items-center justify-between gap-2">
        <Check label="Hanya stok menipis" checked={low} onChange={(e) => setLow(e.target.checked)} />
        <Csv href={`/api/v1/reports/stock?${params ? `${params}&` : ''}format=csv`} />
      </Toolbar>
      <p className="text-sm text-muted-foreground">Keadaan saat ini; tidak ada filter tanggal.</p>
      <QueryState query={query} empty={query.items.length === 0}>
        <Table head={['Produk', 'SKU', 'Stok', 'Kemasan fisik', ...(withValue ? ['Nilai'] : [])]}>
          {query.items.map((b) => (
            <tr key={b.product_id}>
              <td className="font-medium">{b.name}</td>
              <td>{b.sku}</td>
              <td>
                {formatQty(b.base_qty)} {b.base_unit}
                {b.low_stock && <Badge tone="warning" className="ml-2">menipis</Badge>}
              </td>
              <td>{b.inventory_mode === 'PACKAGED' ? b.buckets?.map((k) => `${formatQty(k.quantity)} ${k.unit_name}`).join(' · ') : '—'}</td>
              {withValue && <td>{b.value_rp !== undefined ? formatRp(b.value_rp) : ''}</td>}
            </tr>
          ))}
        </Table>
        <LoadMore query={query} />
      </QueryState>
    </div>
  )
}

function ShiftTab() {
  // Kosong = semua shift; server meminta kedua tanggal sekaligus.
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const filter = from && to ? `from=${from}&to=${to}` : ''
  const partial = Boolean(from) !== Boolean(to)
  return (
    <div className="space-y-3">
      <Toolbar className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Dari">
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Sampai">
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
        <Csv href={`/api/v1/reports/shifts?${filter ? `${filter}&` : ''}format=csv`} disabled={partial} />
      </Toolbar>
      <ShiftList filter={filter} />
    </div>
  )
}

export function Reports() {
  const { can } = useSession()
  const tabs = [
    { id: 'sales', label: 'Penjualan', show: can('reports.sales'), content: <SalesTab /> },
    { id: 'profit', label: 'Laba kotor', show: can('reports.cost'), content: <ProfitTab /> },
    { id: 'stock', label: 'Stok', show: can('reports.stock'), content: <StockTab /> },
    { id: 'shifts', label: 'Shift', show: can('cashier.emergency_close'), content: <ShiftTab /> },
  ].filter((t) => t.show)
  return (
    <Tabs defaultValue={tabs[0]?.id}>
      <TabsList>
        {tabs.map((t) => (
          <TabsTrigger key={t.id} value={t.id}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.id} value={t.id}>
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
