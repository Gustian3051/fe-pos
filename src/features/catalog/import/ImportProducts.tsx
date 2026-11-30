'use client'

import { Download, SearchCheck, Upload } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useState } from 'react'
import { Field, TextInput, useAction } from '@/components/form/fields'
import { ErrorNote } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { api, UnknownOutcomeError } from '@/lib/api/client'
import { formatRp } from '@/lib/money'

type Issue = { row: number; column: string; message: string }
type Report = {
  products: number
  units: number
  new_units: { name: string; dimension: string }[]
  new_categories: string[]
  new_brands: string[]
  stock_rows: number
  stock_value_rp: string
  error_count: number
  errors: Issue[]
  warnings: Issue[]
}

const DIMENSIONS: Record<string, string> = { COUNT: 'jumlah', MASS: 'berat', VOLUME: 'volume' }
// Ribuan baris butuh belasan detik.
const TIMEOUT = 90_000

function send(path: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return api<Report>('POST', path, { body, timeoutMs: TIMEOUT }).then((r) => r.data)
}

function Issues({ title, issues, tone }: { title: string; issues: Issue[]; tone: string }) {
  if (issues.length === 0) return null
  return (
    <section className={`rounded-xl border bg-card p-4 text-sm ${tone}`}>
      <h2 className="font-bold">{title}</h2>
      <ul className="max-h-80 overflow-y-auto">
        {issues.map((issue, i) => (
          <li key={i}>
            Baris {issue.row}, {issue.column}: {issue.message}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Summary({ report }: { report: Report }) {
  return (
    <div className="space-y-1 rounded-xl border border-primary/30 bg-accent p-4 text-sm text-accent-foreground">
      <p className="font-semibold">
        {report.products} barang, {report.units} satuan, {report.stock_rows} baris stok awal senilai {formatRp(report.stock_value_rp)}
      </p>
      {report.new_units.length > 0 && (
        <p>Satuan baru (jenisnya tidak bisa diubah setelah dipakai): {report.new_units.map((u) => `${u.name} (${DIMENSIONS[u.dimension]})`).join(', ')}</p>
      )}
      {report.new_categories.length > 0 && <p>Kategori baru, pastikan bukan barang terbatas: {report.new_categories.join(', ')}</p>}
      {report.new_brands.length > 0 && <p>Merek baru: {report.new_brands.join(', ')}</p>}
    </div>
  )
}

export function ImportProducts() {
  const client = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [done, setDone] = useState(0)
  const action = useAction()

  const choose = (next: File | null) => {
    setFile(next)
    setReport(null)
    setDone(0)
    action.reset()
  }
  const check = () =>
    action.run(async () => {
      setDone(0)
      setReport(null)
      setReport(await send('/products/import/check', file!))
    })
  const save = () =>
    action.run(async () => {
      try {
        const saved = await send('/products/import', file!)
        setDone(saved.products)
        setReport(null)
      } catch (error) {
        setReport(null)
        if (error instanceof UnknownOutcomeError)
          throw new Error('Jawaban server tidak sampai. Periksa daftar produk dulu. Mengunggah ulang aman: SKU yang sudah masuk akan ditolak.')
        throw error
      } finally {
        await client.invalidateQueries()
      }
    })

  return (
    <div className="max-w-3xl space-y-3">
      <Card title="1. Siapkan berkas">
        <p className="text-sm">
          Unduh template, isi lembar <strong>Barang</strong> (lihat juga lembar Contoh dan Petunjuk), lalu periksa sebelum mengimpor. Hanya menambah
          barang baru; bila satu baris salah, tidak ada yang disimpan.
        </p>
        <Button asChild variant="outline" className="h-11">
          <a href="/api/v1/products/import/template" download>
            <Download aria-hidden />
            Unduh template
          </a>
        </Button>
      </Card>
      <Card title="2. Periksa lalu impor">
        <Field label="Berkas Excel (.xlsx)">
          <TextInput type="file" accept=".xlsx" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
        </Field>
        <div className="flex gap-2">
          <Button variant="outline" className="h-11" disabled={!file || action.busy} onClick={check}>
            <SearchCheck aria-hidden />
            Periksa
          </Button>
          <Button className="h-11" disabled={!report || report.error_count > 0 || action.busy} onClick={save}>
            <Upload aria-hidden />
            Impor
          </Button>
        </div>
      </Card>
      {action.busy && <p className="text-sm text-muted-foreground">Memproses, jangan tutup halaman ini…</p>}
      <ErrorNote error={action.error} />
      {done > 0 && (
        <Alert tone="success" role="status">
          <p>
            {done} barang berhasil diimpor.{' '}
            <Link className="font-semibold underline" href="/produk">
              Lihat daftar produk
            </Link>
          </p>
        </Alert>
      )}
      {report && (
        <>
          <Summary report={report} />
          {report.error_count > 0 && (
            <p className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm font-semibold text-danger">
              {report.error_count} kesalahan{report.error_count > report.errors.length ? `, ditampilkan ${report.errors.length} pertama` : ''}. Perbaiki
              berkasnya, lalu pilih lagi.
            </p>
          )}
          <Issues title="Kesalahan" issues={report.errors} tone="border-danger text-danger" />
          <Issues title="Peringatan (boleh diimpor)" issues={report.warnings} tone="border-warning" />
        </>
      )}
    </div>
  )
}
