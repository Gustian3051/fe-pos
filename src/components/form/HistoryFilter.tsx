'use client'

import { useState } from 'react'
import { useDebounced } from '@/lib/useDebounced'
import { Field, TextInput } from './fields'

// Saat tahun diketik, input tanggal sudah mengirim nilai seperti 0002-11-30.
const complete = (date: string) => (date >= '2000' ? date : '')

/** Saringan nomor dan tanggal; `params` hanya memuat isian yang bisa dipakai. */
export function useHistoryFilter() {
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const term = useDebounced(search.trim(), 300)
  // Satu penunda untuk keduanya: penunda terpisah sempat mengirim rentang setengah jadi.
  const [start, end] = useDebounced(from + '|' + to, 300).split('|').map(complete)
  const reversed = start !== '' && end !== '' && start > end
  const params: Record<string, string> = {
    ...(term && { search: term }),
    ...(!reversed && start && { from: start }),
    ...(!reversed && end && { to: end }),
  }
  return { search, setSearch, from, setFrom, to, setTo, reversed, params }
}

export function withParams(path: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString()
  return query ? `${path}?${query}` : path
}

export function HistoryFilter({ filter, searchLabel }: { filter: ReturnType<typeof useHistoryFilter>; searchLabel: string }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-3 shadow-card sm:flex sm:flex-wrap sm:items-end">
      <div className="col-span-2 sm:w-56">
        <Field label={searchLabel}>
          <TextInput type="search" maxLength={50} value={filter.search} onChange={(e) => filter.setSearch(e.target.value)} />
        </Field>
      </div>
      <Field label="Dari tanggal">
        <TextInput type="date" value={filter.from} onChange={(e) => filter.setFrom(e.target.value)} />
      </Field>
      <Field label="Sampai tanggal">
        <TextInput type="date" value={filter.to} onChange={(e) => filter.setTo(e.target.value)} />
      </Field>
      {filter.reversed && (
        <p role="status" className="col-span-2 w-full text-sm text-danger">
          Tanggal awal setelah tanggal akhir. Saringan tanggal belum dipakai.
        </p>
      )}
    </div>
  )
}
