'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Field, FormDialog, TextInput } from '@/components/form/fields'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api/client'
import { parseMoneyInput } from '@/lib/money'

type Unit = { id: string; unit_name: string; selling_price_rp: string | null; version: string }

export function PriceDialog({ productId, unit, onClose }: { productId: string; unit: Unit; onClose: () => void }) {
  const client = useQueryClient()
  const [price, setPrice] = useState(unit.selling_price_rp ?? '')
  const [reason, setReason] = useState('')
  const [warning, setWarning] = useState(false)

  if (warning)
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Harga tersimpan</DialogTitle>
          <Alert tone="warning">
            <p>Harga baru berada di bawah harga modal rata-rata.</p>
          </Alert>
          <Button className="h-11" onClick={onClose}>
            Mengerti
          </Button>
        </DialogContent>
      </Dialog>
    )

  // FormDialog menutup dirinya bila berhasil; peringatan menahan dialog.
  let held = false
  const save = async () => {
    const value = parseMoneyInput(price)
    if (value === null || value === '0') throw new Error('Harga jual harus rupiah bulat lebih dari 0.')
    const { data } = await api<{ below_cost_warning?: boolean }>('PATCH', `/products/${productId}/units/${unit.id}/price`, {
      body: { selling_price_rp: value, reason },
      ifMatch: unit.version,
    })
    await client.invalidateQueries({ queryKey: ['product', productId] })
    if (data.below_cost_warning) {
      held = true
      setWarning(true)
    }
  }

  return (
    <FormDialog title={`Harga ${unit.unit_name}`} submitLabel="Simpan harga" onClose={() => !held && onClose()} onSubmit={save}>
      <Field label="Harga jual baru">
        <TextInput inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} required autoFocus />
      </Field>
      <Field label="Alasan">
        <TextInput value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Field>
    </FormDialog>
  )
}
