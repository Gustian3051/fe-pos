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

/** `include`: satuan nonaktif yang tetap perlu bisa dipilih. */
function UnitSelect({ product, value, onChange, include }: { product: Product; value: string; onChange: (v: string) => void; include?: (id: string) => boolean }) {
  return (
    <Field label="Satuan">
      <Select value={value} onChange={(e) => onChange(e.target.value)} required>
        {product.units.filter((u) => u.is_active || include?.(u.id)).map((u) => (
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
    <TextInput maxLength={500} value={value} onChange={(e) => onChange(e.target.value)} required />
  </Field>
)

const AddRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="min-h-11 text-sm font-semibold text-primary hover:underline" onClick={onClick}>
    + {label}
  </button>
)

const RemoveRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="min-h-11 text-sm font-semibold text-danger hover:underline" onClick={onClick}>
    {label}
  </button>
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
  const empty = () => ({ unit: firstActive(product), qty: '', cost: '' })
  const [lines, setLines] = useState(() => [empty()])
  const set = (i: number, patch: Partial<ReturnType<typeof empty>>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const stocked = (id: string) => balance.buckets?.some((b) => b.product_unit_id === id && b.quantity !== '0')
  const [direction, setDirection] = useState('OUT')
  const [reason, setReason] = useState('')
  return (
    <FormDialog
      title="Koreksi stok"
      submitLabel="Simpan koreksi"
      onClose={onClose}
      onSubmit={() =>
        post('adjustment', '/inventory/adjustments', 'Koreksi stok', {
          reason,
          items: lines.map((l) => ({ product_unit_id: l.unit, direction, quantity: quantity(l.qty), ...(direction === 'IN' && { acquisition_cost_rp: money(l.cost) }), expected_inventory_version: balance.version })),
        })
      }
    >
      <Field label="Arah">
        <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
          <option value="OUT">Kurangi stok</option>
          <option value="IN">Tambah stok</option>
        </Select>
      </Field>
      {lines.map((line, i) => (
        <div key={i} className="space-y-2 rounded-xl border bg-muted/50 p-3">
          <UnitSelect product={product} value={line.unit} onChange={(unit) => set(i, { unit })} include={stocked} />
          <Field label="Jumlah">
            <TextInput inputMode="decimal" value={line.qty} onChange={(e) => set(i, { qty: e.target.value })} required />
          </Field>
          {direction === 'IN' && (
            <Field label="Total nilai perolehan (Rp)">
              <TextInput inputMode="numeric" value={line.cost} onChange={(e) => set(i, { cost: e.target.value })} required />
            </Field>
          )}
          {lines.length > 1 && <RemoveRow label={`Hapus baris ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))} />}
        </div>
      ))}
      {lines.length < 100 && <AddRow label="Tambah baris" onClick={() => setLines([...lines, empty()])} />}
      <Reason value={reason} onChange={setReason} />
    </FormDialog>
  )
}

export function UnpackDialog({ product, balance, onClose }: Props) {
  const post = useStockPost(product)
  const edges = product.packaging_edges
  const empty = () => ({ parent: edges[0].parent_product_unit_id, qty: '' })
  const [steps, setSteps] = useState(() => [empty()])
  const set = (i: number, patch: Partial<ReturnType<typeof empty>>) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)))
  const [confirmed, setConfirmed] = useState(false)
  const [reason, setReason] = useState('')
  const edgeOf = (parent: string) => edges.find((e) => e.parent_product_unit_id === parent)!
  const name = (id: string) => product.units.find((u) => u.id === id)?.unit_name ?? '?'
  return (
    <FormDialog
      title="Buka kemasan"
      submitLabel="Simpan pembukaan"
      onClose={onClose}
      onSubmit={() => {
        if (!steps.every((s) => /^[1-9]\d*$/.test(s.qty))) throw new Error('Jumlah kemasan harus bilangan bulat.')
        if (!confirmed) throw new Error('Konfirmasi bahwa kemasan benar-benar dibuka.')
        return post('unpack', '/inventory/unpacks', 'Buka kemasan', {
          reason,
          confirmed: true,
          steps: steps.map((s) => ({ parent_product_unit_id: s.parent, parent_quantity: s.qty, child_product_unit_id: edgeOf(s.parent).child_product_unit_id, expected_inventory_version: balance.version })),
        })
      }}
    >
      {steps.map((step, i) => (
        <div key={i} className="space-y-2 rounded-xl border bg-muted/50 p-3">
          <Field label="Kemasan yang dibuka" hint={`Setiap ${name(step.parent)} menjadi ${edgeOf(step.parent).child_count} ${name(edgeOf(step.parent).child_product_unit_id)}.`}>
            <Select value={step.parent} onChange={(e) => set(i, { parent: e.target.value })}>
              {edges.map((e) => (
                <option key={e.parent_product_unit_id} value={e.parent_product_unit_id}>
                  {name(e.parent_product_unit_id)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Jumlah kemasan dibuka">
            <TextInput inputMode="numeric" value={step.qty} onChange={(e) => set(i, { qty: e.target.value })} required />
          </Field>
          {steps.length > 1 && <RemoveRow label={`Hapus langkah ${i + 1}`} onClick={() => setSteps(steps.filter((_, j) => j !== i))} />}
        </div>
      ))}
      {edges.length > 1 && steps.length < 100 && <AddRow label="Tambah langkah (dibuka berurutan)" onClick={() => setSteps([...steps, empty()])} />}
      <Reason value={reason} onChange={setReason} />
      <Check label="Kemasan benar-benar dibuka" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
    </FormDialog>
  )
}
