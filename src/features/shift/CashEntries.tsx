'use client'

import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, FormDialog, Select, TextInput } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/date'
import { formatRp, parseMoneyInput } from '@/lib/money'
import { submitOrDefer, useHasPending } from '@/lib/pending/useDeferred'

export const CASH_KINDS: Record<string, string> = {
  EXPENSE: 'Biaya toko',
  BANK_DEPOSIT: 'Setor ke bank',
  OWNER_DRAW: 'Diambil pemilik',
  CAPITAL_IN: 'Tambahan modal / uang receh',
}

type Entry = {
  id: string
  number: string
  kind: string
  direction: 'IN' | 'OUT'
  amount_rp: string
  note: string
  actor_name: string
  posted_at: string
  reverses_id: string | null
  reversed: boolean
}

function RecordDialog({ shiftId, onClose }: { shiftId: string; onClose: () => void }) {
  const { user } = useSession()
  const client = useQueryClient()
  const [kind, setKind] = useState('EXPENSE')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const submit = async () => {
    const value = parseMoneyInput(amount)
    if (value === null || value === '0') throw new Error('Jumlah harus rupiah bulat lebih dari 0.')
    if (!note.trim()) throw new Error('Keterangan wajib diisi.')
    await submitOrDefer({
      userId: user.id,
      kind: 'cash',
      path: '/cash-entries',
      body: { cashier_session_id: shiftId, kind, amount_rp: value, note: note.trim() },
      label: `${CASH_KINDS[kind]} ${formatRp(value)}`,
    })
    await client.invalidateQueries()
  }

  return (
    <FormDialog title="Catat kas" onClose={onClose} onSubmit={submit}>
      <Field label="Jenis">
        <Select value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(CASH_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Jumlah (Rp)">
        <TextInput inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
      </Field>
      <Field label="Keterangan">
        <TextInput maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} required />
      </Field>
      <p className="text-sm text-muted-foreground">Hanya biaya toko yang mengurangi laba.</p>
    </FormDialog>
  )
}

function ReverseDialog({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const { user } = useSession()
  const client = useQueryClient()
  const [note, setNote] = useState('')

  const submit = async () => {
    if (!note.trim()) throw new Error('Alasan wajib diisi.')
    await submitOrDefer({
      userId: user.id,
      kind: 'cash',
      path: `/cash-entries/${entry.id}/reverse`,
      body: { note: note.trim() },
      label: `Batal ${entry.number}`,
    })
    await client.invalidateQueries()
  }

  return (
    <FormDialog title={`Batalkan ${entry.number}`} submitLabel="Batalkan catatan" onClose={onClose} onSubmit={submit}>
      <p className="text-sm">
        {CASH_KINDS[entry.kind]} {formatRp(entry.amount_rp)} — {entry.note}
      </p>
      <Field label="Alasan pembatalan">
        <TextInput maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} required autoFocus />
      </Field>
    </FormDialog>
  )
}

/** Catatan kas manual satu shift; shift tertutup hanya bisa dibaca. */
export function CashEntries({ shiftId, closed }: { shiftId: string; closed?: boolean }) {
  const { user, timezone, can } = useSession()
  const record = can('cash.record') && !closed
  const blocked = useHasPending(user.id, ['cash'])
  const [adding, setAdding] = useState(false)
  const [reversing, setReversing] = useState<Entry | null>(null)
  const query = useQuery({
    queryKey: ['cash-entries', shiftId],
    queryFn: async () => (await api<Entry[]>('GET', `/cash-entries?cashier_session_id=${shiftId}`)).data,
  })

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Kas masuk/keluar</h3>
        {record && (
          <Button variant="outline" className="h-11" disabled={blocked} onClick={() => setAdding(true)}>
            <Plus aria-hidden />
            Catat kas
          </Button>
        )}
      </div>
      <QueryState query={query} empty={query.data?.length === 0} emptyText="Belum ada catatan kas.">
        <ul className="divide-y rounded-xl border bg-card text-sm">
          {query.data?.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 p-3">
              <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full ${e.direction === 'OUT' ? 'bg-warning-soft text-warning' : 'bg-accent text-primary'}`}>
                {e.direction === 'OUT' ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4" />}
              </span>
              <div className={`min-w-0 flex-1 ${e.reversed ? 'line-through' : ''}`}>
                <p className="font-medium">
                  {e.number} · {e.reverses_id ? 'Pembatalan ' : ''}
                  {CASH_KINDS[e.kind]} · {e.direction === 'OUT' ? '−' : '+'}
                  {formatRp(e.amount_rp)}
                </p>
                <p>
                  {e.note} · {e.actor_name} · {formatDateTime(e.posted_at, timezone)}
                </p>
              </div>
              {record && !e.reversed && !e.reverses_id && (
                <Button variant="outline" className="h-11" aria-label={`Batalkan ${e.number}`} disabled={blocked} onClick={() => setReversing(e)}>
                  Batalkan
                </Button>
              )}
            </li>
          ))}
        </ul>
      </QueryState>
      {adding && <RecordDialog shiftId={shiftId} onClose={() => setAdding(false)} />}
      {reversing && <ReverseDialog entry={reversing} onClose={() => setReversing(null)} />}
    </div>
  )
}
