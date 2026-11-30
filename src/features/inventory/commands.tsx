'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Check, Field, FormDialog, Select, TextInput } from '@/components/form/fields'
import { useSession } from '@/features/auth/session'
import { ApiError } from '@/lib/api/client'
import type { Balance, Product } from '@/lib/api/types'
import { parseMoneyInput, parseQtyInput } from '@/lib/money'
import type { PendingKind } from '@/lib/pending'
import { submitOrDefer } from '@/lib/pending/useDeferred'

type Props = { product: Product; balance: Balance; onClose: () => void }

function useStockPost(product: Product) {
  const { user } = useSession()
  const client = useQueryClient()
  return async (kind: PendingKind, path: string, label: string, body: unknown) => {
    try {
      await submitOrDefer({ userId: user.id, kind, path, body, label: `${label} — ${product.name}` })
    } catch (error) {
      // Versi usang: muat ulang agar pengiriman berikutnya memakai versi baru.
      if (error instanceof ApiError && error.code === 'INVENTORY_CHANGED') await client.invalidateQueries()
      throw error
    }
    // Saldo, kartu stok dan daftar memakai kunci berbeda; muat ulang semuanya.
    await client.invalidateQueries()
  }
}

function quantity(input: string) {
  const value = parseQtyInput(input)
  if (value === null || value === '0') throw new Error('Jumlah tidak sah.')
  return value
}

function money(input: string) {
  const value = parseMoneyInput(input)
  if (value === null) throw new Error('Nilai perolehan harus rupiah bulat.')
  return value
}

/** Satuan awal harus salah satu yang tampil di daftar. */
const firstActive = (product: Product) => (product.units.find((u) => u.is_active) ?? product.units[0]).id

function UnitSelect({ product, value, onChange, filter }: { product: Product; value: string; onChange: (v: string) => void; filter?: (id: string) => boolean }) {
  return (
    <Field label="Satuan">
      <Select value={value} onChange={(e) => onChange(e.target.value)} required>
        {product.units.filter((u) => u.is_active && (!filter || filter(u.id))).map((u) => (
          <option key={u.id} value={u.id}>
            {u.unit_name}
          </option>
        ))}
      </Select>
    </Field>
  )
}

const Reason = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <Field label="Alasan">
    <TextInput value={value} onChange={(e) => onChange(e.target.value)} required />
  </Field>
)

export function OpeningDialog({ product, balance, onClose }: Props) {
  const post = useStockPost(product)
  const [lines, setLines] = useState([{ unit: firstActive(product), qty: '', cost: '' }])
  const [reason, setReason] = useState('Stok awal')
  const set = (i: number, patch: Partial<(typeof lines)[number]>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  return (
    <FormDialog
      title="Stok awal"
      submitLabel="Simpan stok awal"
      onClose={onClose}
      onSubmit={() =>
        post('opening', '/inventory/openings', 'Stok awal', {
          reason,
          items: lines.map((l) => ({ product_unit_id: l.unit, quantity: quantity(l.qty), acquisition_cost_rp: money(l.cost), expected_inventory_version: balance.version })),
        })
      }
    >
      {lines.map((line, i) => (
        <div key={i} className="space-y-2 rounded-xl border bg-muted/50 p-3">
          <UnitSelect product={product} value={line.unit} onChange={(unit) => set(i, { unit })} />
          <Field label="Jumlah">
            <TextInput inputMode="decimal" value={line.qty} onChange={(e) => set(i, { qty: e.target.value })} required />
          </Field>
          <Field label="Total harga beli (Rp)">
            <TextInput inputMode="numeric" value={line.cost} onChange={(e) => set(i, { cost: e.target.value })} required />
          </Field>
        </div>
      ))}
      <button type="button" className="min-h-11 text-sm font-semibold text-primary hover:underline" onClick={() => setLines([...lines, { unit: firstActive(product), qty: '', cost: '' }])}>
        + Tambah baris
      </button>
      <Reason value={reason} onChange={setReason} />
    </FormDialog>
  )
}

export function AdjustmentDialog({ product, balance, onClose }: Props) {
  const post = useStockPost(product)
  const [unit, setUnit] = useState(() => firstActive(product))
  const [direction, setDirection] = useState('OUT')
  const [qty, setQty] = useState('')
  const [cost, setCost] = useState('')
  const [reason, setReason] = useState('')
  return (
    <FormDialog
      title="Koreksi stok"
      submitLabel="Simpan koreksi"
      onClose={onClose}
      onSubmit={() =>
        post('adjustment', '/inventory/adjustments', 'Koreksi stok', {
          reason,
          items: [{ product_unit_id: unit, direction, quantity: quantity(qty), ...(direction === 'IN' && { acquisition_cost_rp: money(cost) }), expected_inventory_version: balance.version }],
        })
      }
    >
      <UnitSelect product={product} value={unit} onChange={setUnit} />
      <Field label="Arah">
        <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
          <option value="OUT">Kurangi stok</option>
          <option value="IN">Tambah stok</option>
        </Select>
      </Field>
      <Field label="Jumlah">
        <TextInput inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} required />
      </Field>
      {direction === 'IN' && (
        <Field label="Total nilai perolehan (Rp)">
          <TextInput inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} required />
        </Field>
      )}
      <Reason value={reason} onChange={setReason} />
    </FormDialog>
  )
}

export function UnpackDialog({ product, balance, onClose }: Props) {
  const post = useStockPost(product)
  const edges = product.packaging_edges
  const [parent, setParent] = useState(edges[0].parent_product_unit_id)
  const [qty, setQty] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [reason, setReason] = useState('')
  const edge = edges.find((e) => e.parent_product_unit_id === parent)!
  const name = (id: string) => product.units.find((u) => u.id === id)?.unit_name ?? '?'
  return (
    <FormDialog
      title="Buka kemasan"
      submitLabel="Simpan pembukaan"
      onClose={onClose}
      onSubmit={() => {
        if (!/^[1-9]\d*$/.test(qty)) throw new Error('Jumlah kemasan harus bilangan bulat.')
        if (!confirmed) throw new Error('Konfirmasi bahwa kemasan benar-benar dibuka.')
        return post('unpack', '/inventory/unpacks', 'Buka kemasan', {
          reason,
          confirmed: true,
          steps: [{ parent_product_unit_id: parent, parent_quantity: qty, child_product_unit_id: edge.child_product_unit_id, expected_inventory_version: balance.version }],
        })
      }}
    >
      <Field label="Kemasan yang dibuka" hint={`Setiap ${name(parent)} menjadi ${edge.child_count} ${name(edge.child_product_unit_id)}.`}>
        <Select value={parent} onChange={(e) => setParent(e.target.value)}>
          {edges.map((e) => (
            <option key={e.parent_product_unit_id} value={e.parent_product_unit_id}>
              {name(e.parent_product_unit_id)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Jumlah kemasan dibuka">
        <TextInput inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} required />
      </Field>
      <Reason value={reason} onChange={setReason} />
      <Check label="Kemasan benar-benar dibuka" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
    </FormDialog>
  )
}
