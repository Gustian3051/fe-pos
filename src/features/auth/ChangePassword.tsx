'use client'

import { useQueryClient } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Field, FormDialog, TextInput } from '@/components/form/fields'
import { Button } from '@/components/ui/button'
import { api, ApiError } from '@/lib/api/client'

const EMPTY = { current: '', next: '', again: '' }

// Pesan server menyebut nama field API; di sini diubah menjadi kalimat biasa.
function readable(error: unknown) {
  const detail = error instanceof ApiError ? error.details[0] : undefined
  if (!detail) return error
  const reason = detail.field === 'new_password' ? `Password baru ${detail.reason}` : detail.reason
  return new Error(`${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`)
}

export function ChangePassword({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const client = useQueryClient()

  const submit = async () => {
    if (form.next !== form.again) throw new Error('Ulangan password baru tidak sama.')
    try {
      await api('POST', '/auth/change-password', { body: { current_password: form.current, new_password: form.next } })
    } catch (error) {
      throw readable(error)
    }
    setDone(true)
    // Versi akun sendiri ikut naik di daftar pengguna.
    void client.invalidateQueries({ queryKey: ['/users'] })
  }
  const field = (key: keyof typeof EMPTY, label: string, autoComplete: string) => (
    <Field label={label}>
      <TextInput
        type="password"
        required
        autoComplete={autoComplete}
        {...(key !== 'current' && { minLength: 10, maxLength: 128 })}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  )

  return (
    <>
      <Button
        variant="outline"
        className={className ?? 'h-11 w-full'}
        onClick={() => {
          setForm(EMPTY)
          setDone(false)
          setOpen(true)
        }}
      >
        <KeyRound aria-hidden />
        Ganti password
      </Button>
      {done && (
        <p role="status" className="px-1 text-xs">
          Password diganti. Perangkat lain sudah dikeluarkan.
        </p>
      )}
      {open && (
        <FormDialog title="Ganti password" submitLabel="Simpan password" onClose={() => setOpen(false)} onSubmit={submit}>
          {field('current', 'Password lama', 'current-password')}
          {field('next', 'Password baru', 'new-password')}
          {field('again', 'Ulangi password baru', 'new-password')}
          <p className="text-xs text-muted-foreground">Minimal 10 karakter.</p>
        </FormDialog>
      )}
    </>
  )
}
