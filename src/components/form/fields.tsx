'use client'

import { cloneElement, isValidElement, useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { ErrorNote } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/**
 * Label dihubungkan lewat id, bukan membungkus kontrol: label yang membungkus
 * select ikut membacakan seluruh pilihannya sebagai nama.
 */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const id = useId()
  const hintId = `${id}-hint`
  const control = isValidElement<{ id?: string; 'aria-describedby'?: string }>(children)
    ? cloneElement(children, { id: children.props.id ?? id, ...(hint && { 'aria-describedby': hintId }) })
    : children
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

export function TextInput({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn('h-11', className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn('h-11 w-full rounded-lg border border-input bg-card px-3 text-sm shadow-xs disabled:bg-muted disabled:opacity-70', className)} {...props} />
}

export function Check({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-5" {...props} />
      {label}
    </label>
  )
}

/** Menjalankan aksi async sekali pada satu waktu dan menyimpan galatnya. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const run = async (action: () => Promise<unknown>) => {
    if (busy) return false
    setBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (cause) {
      setError(cause)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, reset: () => setError(null) }
}

export function FormDialog({ title, onClose, onSubmit, submitLabel = 'Simpan', success, wide, children }: {
  title: string
  onClose: () => void
  onSubmit: () => Promise<unknown>
  submitLabel?: string
  /**
   * Teks toast setelah tersimpan. Hanya untuk simpan langsung: perintah yang
   * bisa berakhir "belum pasti" (submitOrDefer) tidak boleh memakainya.
   */
  success?: string
  wide?: boolean
  children: ReactNode
}) {
  const action = useAction()
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (await action.run(onSubmit)) {
      if (success) toast(success)
      onClose()
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined} className={cn(wide && 'sm:max-w-3xl')}>
        <DialogTitle>{title}</DialogTitle>
        <form onSubmit={submit} className="space-y-3">
          {children}
          <ErrorNote error={action.error} />
          <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-card px-5 py-3">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" className="h-11 min-w-28" disabled={action.busy}>
              {action.busy ? 'Memproses…' : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
      <table className="w-full text-sm tabular-nums">
        <thead className="bg-muted">
          <tr className="border-b text-left text-xs tracking-wide text-muted-foreground uppercase">
            {head.map((cell, i) => (
              <th key={i} className="px-4 py-3 font-bold whitespace-nowrap">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:px-4 [&_td]:py-2.5 [&_tr]:border-b [&_tr:hover]:bg-accent/40 [&_tr:last-child]:border-0">{children}</tbody>
      </table>
    </div>
  )
}

export function LoadMore({ query }: { query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown } }) {
  if (!query.hasNextPage) return null
  return (
    <div className="flex justify-center pt-3">
      <Button variant="outline" className="h-11" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
        {query.isFetchingNextPage ? 'Memuat…' : 'Muat lagi'}
      </Button>
    </div>
  )
}

/** Bilah pencarian dan saringan di atas daftar. */
export function Toolbar({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-xl border bg-card p-3 shadow-card', className)}>{children}</div>
}
