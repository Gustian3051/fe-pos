'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Clock, LockKeyhole, Unlock } from 'lucide-react'
import { useState } from 'react'
import { Field, FormDialog, Select, TextInput, useAction } from '@/components/form/fields'
import { ErrorNote, QueryState } from '@/components/state/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { CashEntries } from '@/features/shift/CashEntries'
import { ApiError } from '@/lib/api/client'
import type { Register, Shift } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'
import { formatRp, parseMoneyInput } from '@/lib/money'
import { submitOrDefer, useHasPending } from '@/lib/pending/useDeferred'
import { useCurrentShift } from './useCurrentShift'

const money = (input: string, label: string) => {
  const value = parseMoneyInput(input)
  if (value === null) throw new Error(`${label} harus rupiah bulat.`)
  return value
}

const needsNote = (error: unknown) => error instanceof ApiError && error.details.some((d) => d.field === 'close_note')

/**
 * Dialog tutup shift. Tanpa izin darurat kas seharusnya tidak ditampilkan:
 * kasir menghitung dulu; bila server meminta catatan, angkanya dikunci.
 */
export function CloseDialog({ shiftId, emergency, onClosed, onClose }: {
  shiftId: string
  emergency?: boolean
  onClosed: (shift: Shift) => void
  onClose: () => void
}) {
  const { user } = useSession()
  const client = useQueryClient()
  const [actual, setActual] = useState('')
  const [note, setNote] = useState('')
  const [locked, setLocked] = useState(false)

  const submit = async () => {
    const body = { actual_cash_rp: money(actual, 'Uang di laci'), close_note: note.trim() }
    if ((locked || emergency) && !body.close_note) throw new Error('Catatan wajib diisi.')
    try {
      const closed = await submitOrDefer<Shift>({ userId: user.id, kind: 'shift-close', path: `/cashier/sessions/${shiftId}/close`, body, label: 'Tutup shift' })
      if (closed) onClosed(closed)
    } catch (error) {
      // Dengan catatan terisi, penolakan close_note berarti hal lain (mis. terlalu panjang).
      if (!needsNote(error) || body.close_note) throw error
      setLocked(true)
      throw new Error('Uang tidak pas. Tulis penyebabnya lalu tutup sekali lagi.')
    }
    await client.invalidateQueries()
  }

  return (
    <FormDialog title={emergency ? 'Tutup darurat' : 'Tutup shift'} submitLabel="Tutup sekarang" onClose={onClose} onSubmit={submit}>
      <Field label="Uang di laci hasil hitungan (Rp)">
        <TextInput inputMode="numeric" value={actual} readOnly={locked} onChange={(e) => setActual(e.target.value)} required autoFocus />
      </Field>
      {(locked || emergency) && (
        <Field label={emergency ? 'Alasan menutup shift orang lain' : 'Penyebab uang tidak pas'}>
          <TextInput maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} required />
        </Field>
      )}
    </FormDialog>
  )
}

export function CloseResult({ shift }: { shift: Shift }) {
  return (
    <section aria-label="Hasil tutup shift" className="max-w-md space-y-2 rounded-xl border-2 border-primary/30 bg-card p-4 shadow-card">
      <h2 className="font-bold">Shift ditutup</h2>
      <dl className="grid grid-cols-2 gap-1 tabular-nums">
        <dt className="text-muted-foreground">Kas seharusnya</dt>
        <dd className="text-right">{formatRp(shift.expected_cash_rp)}</dd>
        <dt className="text-muted-foreground">Kas dihitung</dt>
        <dd className="text-right">{shift.actual_cash_rp && formatRp(shift.actual_cash_rp)}</dd>
        <dt className="border-t pt-2 font-semibold">Selisih</dt>
        <dd className={`border-t pt-2 text-right text-xl font-extrabold ${shift.variance_rp === '0' ? 'text-primary' : 'text-danger'}`}>{shift.variance_rp && formatRp(shift.variance_rp)}</dd>
      </dl>
    </section>
  )
}

function OpenForm() {
  const { user } = useSession()
  const client = useQueryClient()
  const registers = useAll<Register>('/registers')
  const blocked = useHasPending(user.id, ['shift-open'])
  const [register, setRegister] = useState('')
  const [cash, setCash] = useState('')
  const action = useAction()
  const active = registers.data?.filter((r) => r.is_active) ?? []

  return (
    <QueryState query={registers} empty={active.length === 0} emptyText="Belum ada terminal. Minta pemilik membuatnya di Pengaturan.">
      <form
        className="max-w-md space-y-3 rounded-xl border bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            const body = { register_id: register || active[0].id, opening_cash_rp: money(cash, 'Modal awal') }
            await submitOrDefer({ userId: user.id, kind: 'shift-open', path: '/cashier/sessions', body, label: 'Buka shift' })
            await client.invalidateQueries()
          })
        }}
      >
        <h2 className="flex items-center gap-2 font-bold">
          <Unlock aria-hidden className="size-5 text-primary" />
          Buka shift
        </h2>
        <Field label="Terminal">
          <Select value={register} onChange={(e) => setRegister(e.target.value)}>
            {active.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Modal awal tunai (Rp)">
          <TextInput inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value)} required />
        </Field>
        <ErrorNote error={action.error} />
        <Button type="submit" className="h-11 w-full" disabled={action.busy || blocked}>
          Buka shift
        </Button>
      </form>
    </QueryState>
  )
}

export function MyShift() {
  const { user, timezone, can } = useSession()
  const current = useCurrentShift()
  const registers = useAll<Register>('/registers')
  const blocked = useHasPending(user.id, ['shift-close'])
  const [closing, setClosing] = useState(false)
  const [result, setResult] = useState<Shift | null>(null)
  const shift = current.shift

  return (
    <div className="space-y-3">
      {result && <CloseResult shift={result} />}
      <QueryState query={current}>
        {shift ? (
          <section aria-label="Shift saya" className="max-w-md space-y-3 rounded-xl border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold">
                <Clock aria-hidden className="size-5 text-primary" />
                Shift terbuka
              </h2>
              <Badge tone="success">Aktif</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {registers.data?.find((r) => r.id === shift.register_id)?.name} · sejak {formatDateTime(shift.opened_at, timezone)}
            </p>
            <div className="space-y-1 rounded-lg bg-accent p-3 text-accent-foreground">
              <p>
                Modal awal <strong>{formatRp(shift.opening_cash_rp)}</strong>
              </p>
              {can('cashier.emergency_close') && (
                <p>
                  Kas seharusnya saat ini <strong>{formatRp(shift.expected_cash_rp)}</strong>
                </p>
              )}
            </div>
            <Button className="h-11 w-full" disabled={blocked} onClick={() => setClosing(true)}>
              <LockKeyhole aria-hidden />
              Tutup shift
            </Button>
          </section>
        ) : (
          <OpenForm />
        )}
      </QueryState>
      {/* Pemegang izin kas memakai bagian "Kas laci" di bawah. */}
      {shift && !can('cash.record') && (
        <div className="max-w-md">
          <CashEntries shiftId={shift.id} />
        </div>
      )}
      {closing && shift && <CloseDialog shiftId={shift.id} onClosed={setResult} onClose={() => setClosing(false)} />}
    </div>
  )
}
