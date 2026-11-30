'use client'

import { Check, Printer } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { formatRp } from '@/lib/money'
import type { SaleResult } from './PaymentDialog'

/**
 * Kembalian setelah penjualan. Pelanggan berikutnya sering langsung discan:
 * karakter pertama menutup dialog dan diteruskan ke kolom scan.
 */
export function Done({ sale, onClose }: { sale: SaleResult; onClose: (typed?: string) => void }) {
  const change = sale.payments.find((p) => p.method === 'CASH')?.change_rp ?? '0'
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onKeyDown={(event) => {
          if (event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return
          event.preventDefault()
          onClose(event.key)
        }}
        // Fokus tetap di dialog agar Enter scanner tidak menekan tombol.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
        onCloseAutoFocus={(event) => event.preventDefault()}
        tabIndex={-1}
      >
        <span className="anim-rise mx-auto grid size-16 place-items-center rounded-full bg-accent text-primary">
          <Check aria-hidden className="size-9" strokeWidth={3} />
        </span>
        <DialogTitle className="px-10 text-center">Penjualan {sale.number} berhasil</DialogTitle>
        <p className="text-center text-muted-foreground">Total {formatRp(sale.total_rp)}</p>
        <div className="rounded-xl bg-accent py-4 text-center text-accent-foreground">
          <p className="text-sm">Kembalian</p>
          <p className="text-4xl font-extrabold tabular-nums">{formatRp(change)}</p>
        </div>
        <Button asChild variant="outline" className="h-12">
          <Link href={`/penjualan/${sale.id}`}>
            <Printer aria-hidden />
            Lihat dan cetak struk
          </Link>
        </Button>
        <Button className="h-12" onClick={() => onClose()}>
          Transaksi baru
        </Button>
      </DialogContent>
    </Dialog>
  )
}
