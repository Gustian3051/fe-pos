'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, Select } from '@/components/form/fields'
import { Alert } from '@/components/ui/alert'
import { api } from '@/lib/api/client'

export type OpenShift = { id: string; register_code: string; cashier_name: string; opened_at: string }

/** Pilihan laci (shift terbuka milik siapa pun) untuk retur, koreksi dan kas. */
export function useDrawer(enabled = true) {
  const query = useQuery({
    queryKey: ['open-shifts'],
    queryFn: async () => (await api<OpenShift[]>('GET', '/cashier/sessions/open')).data,
    enabled,
  })
  const [picked, setPicked] = useState('')
  const shifts = query.data ?? []
  // Dengan lebih dari satu laci tidak ada bawaan: salah laci membuat dua shift
  // selisih, dan retur tidak bisa dibatalkan.
  const shiftId = shifts.some((s) => s.id === picked) ? picked : shifts.length === 1 ? shifts[0].id : ''

  const field =
    query.isSuccess && shifts.length === 0 ? (
      <Alert tone="warning" role="alert">
        <p>Tidak ada shift terbuka. Buka shift dulu, atau pilih cara lain.</p>
      </Alert>
    ) : (
      <Field label="Laci (shift terbuka)">
        <Select value={shiftId} onChange={(e) => setPicked(e.target.value)}>
          {shifts.length > 1 && <option value="">Pilih laci…</option>}
          {shifts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.register_code} — {s.cashier_name}
            </option>
          ))}
        </Select>
      </Field>
    )

  const require = () => {
    if (!shiftId) throw new Error('Pilih laci dari shift yang sedang terbuka.')
    return shiftId
  }
  return { shiftId, shifts, field, require }
}
