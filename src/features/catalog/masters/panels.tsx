'use client'

import { Pencil, Plus } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Check, Field, FormDialog, Select, Table, TextInput } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { ActiveBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { api } from '@/lib/api/client'
import type { Brand, Category, MeasureUnit } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'

export const CLASS_LABELS: Record<string, string> = { GENERAL: 'Umum', TOBACCO: 'Tembakau', CIGAR: 'Cerutu', E_CIGARETTE: 'Rokok elektronik' }
export const DIMENSION_LABELS: Record<string, string> = { COUNT: 'Jumlah (buah)', MASS: 'Berat', VOLUME: 'Isi (volume)' }

type Row = { id: string; name: string; version: string; is_active: boolean }
type Spec<T extends Row, F extends Record<string, string | boolean>> = {
  path: string
  noun: string
  empty: F
  toForm: (row: T) => F
  columns: [string, (row: T) => string][]
  fields: (form: F, set: (patch: Partial<F>) => void, editing: boolean) => React.ReactNode
}

function MasterPanel<T extends Row, F extends Record<string, string | boolean>>({ spec }: { spec: Spec<T, F> }) {
  const { can } = useSession()
  const client = useQueryClient()
  const query = useAll<T>(spec.path)
  const [editing, setEditing] = useState<{ row: T | null; form: F } | null>(null)
  const writable = can('catalog.write')

  const save = async () => {
    const { row, form } = editing!
    await api(row ? 'PATCH' : 'POST', row ? `${spec.path}/${row.id}` : spec.path, { body: form, ifMatch: row?.version })
    await client.invalidateQueries({ queryKey: [spec.path] })
  }

  return (
    <div className="space-y-3">
      {writable && (
        <Button className="h-11" onClick={() => setEditing({ row: null, form: spec.empty })}>
          <Plus aria-hidden />
          Tambah {spec.noun}
        </Button>
      )}
      <QueryState query={query} empty={query.data?.length === 0}>
        <Table head={['Nama', ...spec.columns.map(([label]) => label), 'Status', '']}>
          {query.data?.map((row) => (
            <tr key={row.id}>
              <td className="font-medium">{row.name}</td>
              {spec.columns.map(([label, value]) => (
                <td key={label}>{value(row)}</td>
              ))}
              <td><ActiveBadge active={row.is_active} /></td>
              <td className="text-right">
                {writable && (
                  <Button variant="outline" className="h-11" aria-label={`Ubah ${row.name}`} onClick={() => setEditing({ row, form: spec.toForm(row) })}>
                    <Pencil aria-hidden />
                    Ubah
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </QueryState>
      {editing && (
        <FormDialog title={`${editing.row ? 'Ubah' : 'Tambah'} ${spec.noun}`} onClose={() => setEditing(null)} onSubmit={save} success="Data tersimpan.">
          {spec.fields(editing.form, (patch) => setEditing({ ...editing, form: { ...editing.form, ...patch } }), editing.row !== null)}
        </FormDialog>
      )}
    </div>
  )
}

function NameAndActive<F extends { name: string; is_active: boolean }>({ form, set }: { form: F; set: (patch: Partial<F>) => void }) {
  return (
    <>
      <Field label="Nama">
        <TextInput value={form.name} onChange={(e) => set({ name: e.target.value } as Partial<F>)} required autoFocus />
      </Field>
      <Check label="Aktif" checked={form.is_active} onChange={(e) => set({ is_active: e.target.checked } as Partial<F>)} />
    </>
  )
}

export function CategoryPanel() {
  const { can } = useSession()
  return (
    <MasterPanel<Category, { name: string; regulatory_class: string; is_active: boolean }>
      spec={{
        path: '/categories',
        noun: 'kategori',
        empty: { name: '', regulatory_class: 'GENERAL', is_active: true },
        toForm: (r) => ({ name: r.name, regulatory_class: r.regulatory_class, is_active: r.is_active }),
        columns: [['Klasifikasi', (r) => CLASS_LABELS[r.regulatory_class] ?? r.regulatory_class]],
        fields: (form, set, editing) => (
          <>
            <NameAndActive form={form} set={set} />
            <Field label="Klasifikasi" hint={editing ? 'Mengubah klasifikasi butuh izin kepatuhan dan menonaktifkan satuan terlarang.' : undefined}>
              <Select value={form.regulatory_class} disabled={editing && !can('compliance.write')} onChange={(e) => set({ regulatory_class: e.target.value })}>
                {Object.entries(CLASS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        ),
      }}
    />
  )
}

export function BrandPanel() {
  return (
    <MasterPanel<Brand, { name: string; is_active: boolean }>
      spec={{
        path: '/brands',
        noun: 'merek',
        empty: { name: '', is_active: true },
        toForm: (r) => ({ name: r.name, is_active: r.is_active }),
        columns: [],
        fields: (form, set) => <NameAndActive form={form} set={set} />,
      }}
    />
  )
}

export function UnitPanel() {
  return (
    <MasterPanel<MeasureUnit, { name: string; symbol: string; dimension: string; is_active: boolean }>
      spec={{
        path: '/units',
        noun: 'satuan',
        empty: { name: '', symbol: '', dimension: 'COUNT', is_active: true },
        toForm: (r) => ({ name: r.name, symbol: r.symbol, dimension: r.dimension, is_active: r.is_active }),
        columns: [['Simbol', (r) => r.symbol], ['Jenis', (r) => DIMENSION_LABELS[r.dimension] ?? r.dimension]],
        fields: (form, set) => (
          <>
            <NameAndActive form={form} set={set} />
            <Field label="Simbol">
              <TextInput value={form.symbol} onChange={(e) => set({ symbol: e.target.value })} required />
            </Field>
            <Field label="Jenis">
              <Select value={form.dimension} onChange={(e) => set({ dimension: e.target.value })}>
                {Object.entries(DIMENSION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        ),
      }}
    />
  )
}
