'use client'

import { CashEntries } from './CashEntries'
import { useDrawer } from './useDrawer'

/** Untuk pemegang izin kas: pilih laci yang sedang terbuka lalu catat. */
export function CashDrawer() {
  const drawer = useDrawer()
  return (
    <section aria-label="Kas laci" className="max-w-2xl space-y-3 rounded-xl border bg-card p-4 shadow-card">
      <h2 className="font-bold">Kas laci</h2>
      {drawer.shifts.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada shift terbuka.</p> : drawer.field}
      {drawer.shiftId && <CashEntries key={drawer.shiftId} shiftId={drawer.shiftId} />}
    </section>
  )
}
