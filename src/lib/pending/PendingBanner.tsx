'use client'

import { RefreshCw, TriangleAlert } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { errorText } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { cartFor } from '@/features/pos/cart'
import { ApiError } from '@/lib/api/client'
import { formatDateTime } from '@/lib/date'
import { formatRp } from '@/lib/money'
import { discard, isDefiniteRejection, listOthers, listPending, resend, subscribePending, type PendingOp } from '.'

const snapshot = () => (typeof window === 'undefined' ? '' : (localStorage.getItem('pos.pending.v1') ?? ''))

/** Hasil "periksa lagi"; bertahan sampai ditutup walau entrinya sudah hilang. */
type Outcome = { id: string; tone: 'ok' | 'bad' | 'wait'; text: string; saleId?: string }

function Item({ op, onOutcome }: { op: PendingOp; onOutcome: (outcome: Outcome) => void }) {
  const { timezone } = useSession()
  const client = useQueryClient()
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const sale = op.kind === 'sale'

  const retry = async () => {
    setBusy(true)
    try {
      const result = await resend<{ id?: string; number?: string; posted_at?: string; expected_cash_rp?: string; actual_cash_rp?: string; variance_rp?: string } | undefined>(op)
      // Tutup shift: selisih kas hanya muncul di jawaban ini.
      const cash =
        op.kind === 'shift-close' && result?.expected_cash_rp && result.actual_cash_rp && result.variance_rp
          ? ` Kas seharusnya ${formatRp(result.expected_cash_rp)}, dihitung ${formatRp(result.actual_cash_rp)}, selisih ${formatRp(result.variance_rp)}.`
          : ''
      // Penjualan ternyata tercatat: keranjangnya tidak boleh dijual lagi.
      if (sale) cartFor(op.userId).getState().clear()
      const now = result?.posted_at && Date.parse(result.posted_at) - Date.parse(op.createdAt) > 60_000
      onOutcome({
        id: op.id,
        tone: 'ok',
        text: `${op.label}: tercatat${result?.number ? ` sebagai ${result.number}` : ''}${now ? ' (baru dicatat sekarang, saat diperiksa)' : ''}.${cash}`,
        saleId: sale ? result?.id : undefined,
      })
      await client.invalidateQueries()
    } catch (error) {
      const code = error instanceof ApiError && error.requestId ? ` Kode: ${error.requestId}.` : ''
      onOutcome(
        isDefiniteRejection(error)
          ? { id: op.id, tone: 'bad', text: `${op.label}: TIDAK tercatat. ${errorText(error)}${code}` }
          : { id: op.id, tone: 'wait', text: `${op.label}: belum bisa dipastikan. ${errorText(error)}${code} Catatannya tetap disimpan; periksa lagi nanti.` },
      )
    } finally {
      setBusy(false)
    }
  }

  const drop = (clearCart: boolean) => {
    if (clearCart) cartFor(op.userId).getState().clear()
    discard(op.id)
  }

  return (
    <li className="space-y-2 border-t border-warning/30 pt-2 first:border-t-0 first:pt-0">
      <p className="text-sm font-medium">
        {op.label} <span className="font-normal text-muted-foreground">({formatDateTime(op.createdAt, timezone)})</span>
      </p>
      <p className="text-sm">"Periksa lagi" mengirim permintaan yang sama. Bila belum tercatat, ia akan dicatat sekarang.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button className="h-11" onClick={retry} disabled={busy}>
          <RefreshCw aria-hidden />
          {busy ? 'Memeriksa…' : 'Periksa lagi'}
        </Button>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          Saya sudah memeriksa riwayat
        </label>
        {sale ? (
          <>
            <Button variant="outline" className="h-auto min-h-11 whitespace-normal" disabled={!checked || busy} onClick={() => drop(true)}>
              Sudah ada di riwayat: kosongkan keranjang
            </Button>
            <Button variant="outline" className="h-auto min-h-11 whitespace-normal" disabled={!checked || busy} onClick={() => drop(false)}>
              Tidak ada di riwayat: simpan keranjang
            </Button>
          </>
        ) : (
          <Button variant="outline" className="h-11" disabled={!checked || busy} onClick={() => drop(false)}>
            Buang
          </Button>
        )}
      </div>
    </li>
  )
}

const TONES = { ok: 'border-primary/30 bg-accent text-accent-foreground', bad: 'border-danger/40 bg-danger-soft text-danger', wait: 'border-warning/40 bg-warning-soft text-warning' }

export function PendingBanner() {
  const { user, business } = useSession()
  useSyncExternalStore(subscribePending, snapshot, () => '')
  // Daftar hanya dibaca setelah terpasang agar sama antara server dan klien.
  const [mounted, setMounted] = useState(false)
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  useEffect(() => setMounted(true), [])
  if (!mounted) return null
  const mine = listPending(user.id)
  const others = listOthers(user.id, business.code)
  const report = (next: Outcome) => setOutcomes((list) => [...list.filter((o) => o.id !== next.id), next])

  return (
    <>
      {outcomes.map((o) => (
        <div key={o.id} role="status" className={`m-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4 text-sm shadow-card ${TONES[o.tone]}`}>
          <p>
            {o.text}{' '}
            {o.saleId && (
              <Link className="font-semibold text-primary underline" href={`/penjualan/${o.saleId}`}>
                Lihat struk
              </Link>
            )}
          </p>
          <Button variant="outline" className="h-11" onClick={() => setOutcomes((list) => list.filter((x) => x.id !== o.id))}>
            Mengerti
          </Button>
        </div>
      ))}
      {(mine.length > 0 || others.length > 0) && (
        <section aria-label="Transaksi belum pasti" className="m-3 rounded-xl border-2 border-warning/50 bg-warning-soft p-4 shadow-card">
          {mine.length > 0 && (
            <>
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-warning">
                <TriangleAlert aria-hidden className="size-5 shrink-0" />
                Hasil transaksi berikut belum diketahui. Periksa lagi sebelum membuat yang baru.
              </p>
              <ul className="space-y-2">
                {mine.map((op) => (
                  <Item key={op.id} op={op} onOutcome={report} />
                ))}
              </ul>
            </>
          )}
          {others.map((op) => (
            <p key={op.id} className="text-sm text-warning">
              Ada transaksi milik pengguna lain yang belum pasti di perangkat ini: {op.label}. Minta orangnya masuk untuk memeriksa.
            </p>
          ))}
        </section>
      )}
    </>
  )
}
