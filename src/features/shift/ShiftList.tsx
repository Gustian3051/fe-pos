'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { CashEntries } from './CashEntries'
import { LoadMore, Table } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import type { Shift } from '@/lib/api/types'
import { usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatRp } from '@/lib/money'
import { CloseDialog, CloseResult } from './MyShift'

type Row = {
  id: string; register_code: string; cashier_id: string; cashier_name: string; status: string; opened_at: string
  closed_at: string | null; opening_cash_rp: string; expected_cash_rp: string; actual_cash_rp: string | null; variance_rp: string | null; close_note: string | null
}

/** Semua shift, untuk pemegang izin tutup darurat. */
export function ShiftList({ filter = '' }: { filter?: string }) {
  const { user, timezone } = useSession()
  const query = usePaged<Row>(filter ? `/reports/shifts?${filter}` : '/reports/shifts')
  const [closing, setClosing] = useState<string | null>(null)
  const [result, setResult] = useState<Shift | null>(null)
  const [cashOf, setCashOf] = useState<Row | null>(null)
  const cashButton = (s: Row, className: string) => (
    <Button variant="outline" className={className} aria-label={`Kas ${s.register_code}`} onClick={() => setCashOf(s)}>
      Kas
    </Button>
  )

  return (
    <section className="space-y-2">
      <h2 className="font-bold">Semua shift</h2>
      {result && <CloseResult shift={result} />}
      <QueryState query={query} empty={query.items.length === 0} emptyText="Belum ada shift.">
        {/* Di HP delapan kolom tidak muat: tampilkan sebagai kartu. */}
        <ul className="space-y-2 sm:hidden">
          {query.items.map((s) => (
            <li key={s.id} className="space-y-1 rounded-xl border bg-card p-4 text-sm shadow-card">
              <p className="font-semibold">
                {s.cashier_name} · {s.register_code}
              </p>
              <p className="text-muted-foreground">
                {formatDateTime(s.opened_at, timezone)}
                {s.closed_at ? ` – ${formatDateTime(s.closed_at, timezone)}` : ''}
              </p>
              <p>
                Modal {formatRp(s.opening_cash_rp)} · seharusnya {formatRp(s.expected_cash_rp)}
                {s.actual_cash_rp ? ` · dihitung ${formatRp(s.actual_cash_rp)}` : ''}
              </p>
              <p className={s.variance_rp && s.variance_rp !== '0' ? 'font-semibold text-danger' : ''}>
                {s.variance_rp ? `Selisih ${formatRp(s.variance_rp)}` : s.status === 'OPEN' ? 'Masih terbuka' : ''}
                {s.close_note ? ` — ${s.close_note}` : ''}
              </p>
              {cashButton(s, 'h-11 w-full')}
              {s.status === 'OPEN' && s.cashier_id !== user.id && (
                <Button variant="outline" className="h-11 w-full" onClick={() => setClosing(s.id)}>
                  Tutup darurat
                </Button>
              )}
            </li>
          ))}
        </ul>
        <div className="hidden sm:block">
        <Table head={['Dibuka', 'Ditutup', 'Terminal', 'Kasir', 'Modal', 'Seharusnya', 'Dihitung', 'Selisih', '']}>
          {query.items.map((s) => (
            <tr key={s.id}>
              <td className="whitespace-nowrap">{formatDateTime(s.opened_at, timezone)}</td>
              <td className="whitespace-nowrap">{s.closed_at ? formatDateTime(s.closed_at, timezone) : '—'}</td>
              <td>{s.register_code}</td>
              <td>{s.cashier_name}</td>
              <td>{formatRp(s.opening_cash_rp)}</td>
              <td>{formatRp(s.expected_cash_rp)}</td>
              <td>{s.actual_cash_rp ? formatRp(s.actual_cash_rp) : '—'}</td>
              <td className={s.variance_rp && s.variance_rp !== '0' ? 'font-semibold text-danger' : ''}>
                {s.variance_rp ? formatRp(s.variance_rp) : s.status === 'OPEN' ? <Badge tone="info">terbuka</Badge> : '—'}
                {s.close_note && <span className="block max-w-48 text-xs font-normal text-muted-foreground">{s.close_note}</span>}
              </td>
              <td className="whitespace-nowrap">
                {cashButton(s, 'mr-2 h-11')}
                {s.status === 'OPEN' && s.cashier_id !== user.id && (
                  <Button variant="outline" className="h-11" onClick={() => setClosing(s.id)}>
                    Tutup darurat
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
        </div>
        <LoadMore query={query} />
      </QueryState>
      {cashOf && (
        <Dialog open onOpenChange={(open) => !open && setCashOf(null)}>
          <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
            <DialogTitle>
              Kas {cashOf.cashier_name} · {cashOf.register_code}
            </DialogTitle>
            <CashEntries shiftId={cashOf.id} closed={cashOf.status !== 'OPEN'} />
          </DialogContent>
        </Dialog>
      )}
      {closing && <CloseDialog emergency shiftId={closing} onClosed={setResult} onClose={() => setClosing(null)} />}
    </section>
  )
}
