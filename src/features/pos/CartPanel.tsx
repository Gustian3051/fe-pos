'use client'

import { Banknote, Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm'
import { Input } from '@/components/ui/input'
import { addQty, compareDecimal, estimateLine, formatRp, subMoney, sumMoney } from '@/lib/money'
import { cartFor, type CartLine } from './cart'

export const useCart = (userId: string) => useStore(cartFor(userId))

export const cartTotal = (lines: CartLine[]) => sumMoney(lines.map((l) => estimateLine(l.qty, l.priceRp)))

function QtyInput({ line, onSet }: { line: CartLine; onSet: (input: string) => boolean }) {
  const [text, setText] = useState(line.qty.replace('.', ','))
  const [bad, setBad] = useState(false)
  useEffect(() => {
    setText(line.qty.replace('.', ','))
    setBad(false)
  }, [line.qty])
  const commit = () => setBad(!onSet(text))
  return (
    <div>
      <Input
        aria-label={`Jumlah ${line.name} ${line.unit}`}
        aria-invalid={bad}
        inputMode="decimal"
        className="h-11 w-20 text-center font-bold"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      {bad && <p className="text-xs text-danger">Kelipatan {line.step.replace('.', ',')}</p>}
    </div>
  )
}

export function CartPanel({ userId, heading, locked, waiting, onPay }: {
  userId: string
  heading?: boolean
  locked: boolean
  /** true selama masih ada scan yang diproses. */
  waiting?: boolean
  onPay: () => void
}) {
  const { lines, setQty, remove, clear } = useCart(userId)
  const [clearing, setClearing] = useState(false)
  const stepBy = (line: CartLine, direction: 1 | -1) => {
    const next = direction === 1 ? addQty(line.qty, line.step) : subMoney(line.qty, line.step)
    if (compareDecimal(next, '0') <= 0) remove(line.productUnitId)
    else setQty(line.productUnitId, next.replace('.', ','))
  }

  return (
    <section aria-label="Keranjang" className="flex h-full flex-col bg-card">
      {heading && (
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="flex items-center gap-2 font-bold">
            <ShoppingCart aria-hidden className="size-5 text-primary" />
            Keranjang
          </h2>
          {lines.length > 0 && <Badge tone="success">{lines.length} barang</Badge>}
        </div>
      )}
      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
          <span className="grid size-14 place-items-center rounded-full bg-accent text-primary">
            <ShoppingCart aria-hidden className="size-7" />
          </span>
          <p>Keranjang kosong. Scan barcode atau pilih produk.</p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
          {lines.map((line) => (
            <li key={line.productUnitId} className="space-y-2 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-semibold break-words">
                  {line.name} <span className="text-muted-foreground">· {line.unit}</span>
                </p>
                <Button variant="ghost" className="size-11 shrink-0 text-muted-foreground hover:bg-danger-soft hover:text-danger" disabled={locked} aria-label={`Hapus ${line.name} ${line.unit}`} onClick={() => remove(line.productUnitId)}>
                  <X />
                </Button>
              </div>
              <div className="flex items-start justify-between gap-2">
                <fieldset disabled={locked} className="flex items-start gap-1">
                  <Button type="button" variant="outline" className="size-11" aria-label={`Kurangi ${line.name} ${line.unit}`} onClick={() => stepBy(line, -1)}>
                    <Minus />
                  </Button>
                  <QtyInput line={line} onSet={(input) => setQty(line.productUnitId, input)} />
                  <Button type="button" variant="outline" className="size-11" aria-label={`Tambah ${line.name} ${line.unit}`} onClick={() => stepBy(line, 1)}>
                    <Plus />
                  </Button>
                </fieldset>
                <p className="pt-2 text-right font-bold tabular-nums">{formatRp(estimateLine(line.qty, line.priceRp))}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t bg-muted/60 p-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <span className="font-semibold text-muted-foreground">Total</span>
          <span className="text-3xl font-extrabold tabular-nums">{formatRp(cartTotal(lines))}</span>
        </div>
        {locked && (
          <Alert tone="warning" className="mb-3">
            <p>Selesaikan dulu transaksi yang belum pasti (lihat bagian atas layar).</p>
          </Alert>
        )}
        <Button className="h-14 w-full rounded-xl bg-pay text-lg font-extrabold" disabled={locked || waiting || lines.length === 0} onClick={onPay}>
          <Banknote aria-hidden className="size-6" />
          {waiting ? 'Memproses scan…' : 'BAYAR'}
        </Button>
        {lines.length > 0 && !locked && (
          <button type="button" className="mt-1 flex min-h-11 w-full items-center justify-center gap-1 text-sm text-muted-foreground hover:text-danger" onClick={() => setClearing(true)}>
            <Trash2 aria-hidden className="size-4" />
            Kosongkan keranjang
          </button>
        )}
      </div>
      {clearing && (
        <ConfirmDialog title="Kosongkan keranjang?" confirmLabel="Ya, kosongkan" onConfirm={clear} onClose={() => setClearing(false)}>
          Semua barang di keranjang akan dihapus.
        </ConfirmDialog>
      )}
    </section>
  )
}
