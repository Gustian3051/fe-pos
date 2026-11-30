'use client'

import { Pencil, Plus } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Check, Field, FormDialog, Table, TextInput } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { ActiveBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import type { Supplier } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'

type Draft = { row: Supplier | null; name: string; phone: string; address: string; is_active: boolean }

export function Suppliers() {
  const { can } = useSession()
  const client = useQueryClient()
  const query = useAll<Supplier>('/suppliers')
  const [draft, setDraft] = useState<Draft | null>(null)
  const writable = can('suppliers.write')

  const save = async () => {
    const { row, ...body } = draft!
    await api(row ? 'PATCH' : 'POST', row ? `/suppliers/${row.id}` : '/suppliers', { body, ifMatch: row?.version })
    await client.invalidateQueries({ queryKey: ['/suppliers'] })
  }

  return (
    <div className="space-y-3">
      {writable && (
        <Button className="h-11" onClick={() => setDraft({ row: null, name: '', phone: '', address: '', is_active: true })}>
          <Plus aria-hidden />
          Tambah supplier
        </Button>
      )}
      <QueryState query={query} empty={query.data?.length === 0} emptyText="Belum ada supplier.">
        <Table head={['Nama', 'Telepon', 'Alamat', 'Status', '']}>
          {query.data?.map((s) => (
            <tr key={s.id}>
              <td className="font-medium">{s.name}</td>
              <td>{s.phone}</td>
              <td>{s.address}</td>
              <td><ActiveBadge active={s.is_active} /></td>
              <td className="text-right">
                {writable && (
                  <Button variant="outline" className="h-11" aria-label={`Ubah ${s.name}`} onClick={() => setDraft({ row: s, name: s.name, phone: s.phone, address: s.address, is_active: s.is_active })}>
                    <Pencil aria-hidden />
                    Ubah
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </QueryState>
      {draft && (
        <FormDialog title={draft.row ? 'Ubah supplier' : 'Tambah supplier'} onClose={() => setDraft(null)} onSubmit={save} success="Supplier tersimpan.">
          <Field label="Nama">
            <TextInput maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required autoFocus />
          </Field>
          <Field label="Telepon">
            <TextInput maxLength={40} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
          </Field>
          <Field label="Alamat">
            <TextInput maxLength={300} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
          </Field>
          <Check label="Aktif" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} />
        </FormDialog>
      )}
    </div>
  )
}
