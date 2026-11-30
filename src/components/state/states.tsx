'use client'

import { Inbox, Lock, RotateCw, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/client'

export function errorText(error: unknown) {
  if (error instanceof ApiError) {
    const detail = error.details.map((d) => (d.field ? `${d.field}: ${d.reason}` : d.reason)).join('; ')
    return [error.message, detail].filter(Boolean).join(' ')
  }
  return error instanceof Error ? error.message : 'Terjadi kesalahan.'
}

/** Mengganti nama field API pada rincian galat dengan nama yang dikenal pengguna. */
export function relabel(error: unknown, name: (field: string) => string | undefined) {
  if (!(error instanceof ApiError)) return error
  const details = error.details.map((d) => ({ ...d, field: (d.field && name(d.field)) || d.field }))
  return new ApiError(error.status, error.code, error.message, details, error.requestId)
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <Alert tone="danger" role="alert">
      <p>{errorText(error)}</p>
      {error instanceof ApiError && error.requestId && <p className="text-xs">Kode: {error.requestId}</p>}
    </Alert>
  )
}

export function Loading({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3 p-1">
      <span className="sr-only">{label}</span>
      {['w-1/3', 'w-full', 'w-5/6'].map((width) => (
        <div key={width} aria-hidden className={`h-10 rounded-lg bg-border motion-safe:animate-pulse ${width}`} />
      ))}
    </div>
  )
}

export function Empty({ children, icon: Icon = Inbox, action }: { children: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-input bg-card px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-accent text-primary">
        <Icon aria-hidden className="size-6" />
      </span>
      <p className="text-muted-foreground">{children}</p>
      {action}
    </div>
  )
}

type Query = { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown }

/** Keadaan memuat, gagal (dengan coba lagi) dan kosong untuk layar data. */
export function QueryState({ query, empty, emptyText, children }: { query: Query; empty?: boolean; emptyText?: string; children: ReactNode }) {
  if (query.isPending) return <Loading />
  if (query.isError)
    return (
      <div className="space-y-2">
        <ErrorNote error={query.error} />
        <Button variant="outline" className="h-11" onClick={() => query.refetch()}>
          <RotateCw aria-hidden />
          Coba lagi
        </Button>
      </div>
    )
  if (empty) return <Empty>{emptyText ?? 'Belum ada data.'}</Empty>
  return <>{children}</>
}

export function NoAccess() {
  return <Empty icon={Lock}>Anda tidak punya izin untuk membuka halaman ini.</Empty>
}
