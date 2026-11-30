'use client'

import { Pencil, Plus, RotateCcwKey } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Check, Field, FormDialog, LoadMore, Select, Table, TextInput, useAction } from '@/components/form/fields'
import { ErrorNote, QueryState } from '@/components/state/states'
import { Alert } from '@/components/ui/alert'
import { ActiveBadge, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/session'
import { api, ApiError } from '@/lib/api/client'
import type { Register } from '@/lib/api/types'
import { useAll, usePaged } from '@/lib/api/useAll'
import { formatDateTime } from '@/lib/date'

// ---------------------------------------------------------------- Toko

/** Formulir ini dibuat ulang saat versinya berubah, jadi pesannya lewat toast. */
const noticeIfStale = (error: unknown): never => {
  if (error instanceof ApiError && error.code === 'VERSION_MISMATCH') toast('Data sudah diubah pengguna lain dan dimuat ulang. Isi lagi perubahan Anda.')
  throw error
}

type Store = { name: string; address: string; timezone: string; version: string }
const ZONES = ['Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Jayapura']

function StoreForm({ store }: { store: Store }) {
  const { can } = useSession()
  const client = useQueryClient()
  const action = useAction()
  const [form, setForm] = useState({ name: store.name, address: store.address, timezone: store.timezone })
  const [saved, setSaved] = useState(false)
  const writable = can('settings.write')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void action.run(async () => {
      await api('PATCH', '/settings/store', { body: form, ifMatch: store.version }).catch(noticeIfStale)
      setSaved(true)
      // Zona waktu sesi ikut berubah.
      await client.invalidateQueries()
    })
  }
  return (
    <form onSubmit={submit} className="max-w-lg space-y-3 rounded-xl border bg-card p-5 shadow-card">
      <fieldset disabled={!writable} className="space-y-3">
        <Field label="Nama toko">
          <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Alamat">
          <TextInput value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="Zona waktu">
          <Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
            {[...new Set([...ZONES, store.timezone])].map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </Select>
        </Field>
      </fieldset>
      {form.address !== store.address && (
        <Alert tone="warning">
          <p>Mengubah alamat membuat kelayakan penjualan produk terbatas dicabut sampai ditinjau ulang.</p>
        </Alert>
      )}
      <ErrorNote error={action.error} />
      {saved && (
        <Alert tone="success" role="status">
          <p>Tersimpan.</p>
        </Alert>
      )}
      {writable && (
        <Button type="submit" className="h-11" disabled={action.busy}>
          Simpan toko
        </Button>
      )}
    </form>
  )
}

// Hanya dibaca: kode dibuat saat usaha didaftarkan.
function BusinessCard() {
  const { business, outlet } = useSession()
  return (
    <section aria-label="Usaha dan cabang" className="max-w-lg rounded-xl border bg-card p-5 text-sm shadow-card">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted-foreground">Usaha</dt>
        <dd className="font-semibold break-words">{business.name}</dd>
        <dt className="text-muted-foreground">Kode toko</dt>
        <dd className="font-mono font-bold tracking-widest">{business.code}</dd>
        <dt className="text-muted-foreground">Cabang</dt>
        <dd className="break-words">{outlet.name}</dd>
      </dl>
      <p className="mt-2 text-muted-foreground">Karyawan memakai kode toko ini untuk masuk. Nama dan alamat di bawah dipakai pada struk.</p>
    </section>
  )
}

function StoreTab() {
  const query = useQuery({ queryKey: ['store'], queryFn: async () => (await api<Store>('GET', '/settings/store')).data })
  return (
    <div className="space-y-3">
      <BusinessCard />
      <QueryState query={query}>{query.data && <StoreForm key={query.data.version} store={query.data} />}</QueryState>
    </div>
  )
}

// ---------------------------------------------------------------- Kelayakan

type Compliance = { restricted_sales_eligible: boolean; policy_version: string; policy_reviewed_at: string | null; version: string }

function ComplianceForm({ value }: { value: Compliance }) {
  const { timezone } = useSession()
  const client = useQueryClient()
  const action = useAction()
  const [eligible, setEligible] = useState(value.restricted_sales_eligible)
  const [reason, setReason] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void action.run(async () => {
      await api('PATCH', '/settings/compliance', { body: { restricted_sales_eligible: eligible, reason }, ifMatch: value.version }).catch(noticeIfStale)
      setReason('')
      // Toko dan kelayakan memakai versi cabang yang sama.
      await Promise.all([client.invalidateQueries({ queryKey: ['compliance'] }), client.invalidateQueries({ queryKey: ['store'] })])
    })
  }
  return (
    <form onSubmit={submit} className="max-w-lg space-y-3 rounded-xl border bg-card p-5 shadow-card">
      <p>
        Status saat ini: <strong>{value.restricted_sales_eligible ? 'layak menjual' : 'belum layak'}</strong>
        {value.policy_reviewed_at ? ` · ditinjau ${formatDateTime(value.policy_reviewed_at, timezone)}` : ' · belum pernah ditinjau'}
      </p>
      <Alert tone="warning">
        <p>Catatan ini tidak mengesampingkan larangan apa pun. Pastikan lokasi dan aturan daerah sudah diperiksa oleh pihak yang berwenang.</p>
      </Alert>
      <Check label="Lokasi dan operasional layak menjual produk terbatas" checked={eligible} onChange={(e) => setEligible(e.target.checked)} />
      <Field label="Dasar tinjauan">
        <TextInput value={reason} onChange={(e) => setReason(e.target.value)} required />
      </Field>
      <ErrorNote error={action.error} />
      <Button type="submit" className="h-11" disabled={action.busy}>
        Simpan tinjauan
      </Button>
    </form>
  )
}

function ComplianceTab() {
  const query = useQuery({ queryKey: ['compliance'], queryFn: async () => (await api<Compliance>('GET', '/settings/compliance')).data })
  return <QueryState query={query}>{query.data && <ComplianceForm key={query.data.version} value={query.data} />}</QueryState>
}

// ---------------------------------------------------------------- Pengguna

type Role = { id: string; code: string; name: string }
type User = { id: string; username: string; display_name: string; is_active: boolean; version: string; roles: { id: string; code: string }[] }
type Draft = { user: User | null; username: string; display_name: string; password: string; roleIds: string[]; is_active: boolean }

function UsersTab() {
  const client = useQueryClient()
  const users = usePaged<User>('/users')
  const roles = useQuery({ queryKey: ['roles'], queryFn: async () => (await api<Role[]>('GET', '/roles')).data })
  const [draft, setDraft] = useState<Draft | null>(null)
  const [resetting, setResetting] = useState<User | null>(null)
  const [password, setPassword] = useState('')

  const save = async () => {
    const d = draft!
    if (d.user) await api('PATCH', `/users/${d.user.id}`, { ifMatch: d.user.version, body: { display_name: d.display_name, role_ids: d.roleIds, is_active: d.is_active } })
    else await api('POST', '/users', { body: { username: d.username, display_name: d.display_name, password: d.password, role_ids: d.roleIds } })
    await client.invalidateQueries()
  }
  const edit = (user: User | null) =>
    setDraft(
      user
        ? { user, username: user.username, display_name: user.display_name, password: '', roleIds: user.roles.map((r) => r.id), is_active: user.is_active }
        : { user: null, username: '', display_name: '', password: '', roleIds: [], is_active: true },
    )

  return (
    <div className="space-y-3">
      <Button className="h-11" onClick={() => edit(null)}>
        <Plus aria-hidden />
        Tambah pengguna
      </Button>
      <QueryState query={users} empty={users.items.length === 0}>
        <Table head={['Username', 'Nama', 'Role', 'Status', '']}>
          {users.items.map((u) => (
            <tr key={u.id}>
              <td className="font-medium">{u.username}</td>
              <td>{u.display_name}</td>
              <td>
                {u.roles.length === 0 ? '—' : u.roles.map((r) => <Badge key={r.id} tone="info" className="mr-1">{r.code}</Badge>)}
              </td>
              <td><ActiveBadge active={u.is_active} /></td>
              <td className="space-x-2 whitespace-nowrap text-right">
                <Button variant="outline" className="h-11" aria-label={`Ubah ${u.username}`} onClick={() => edit(u)}>
                  <Pencil aria-hidden />
                  Ubah
                </Button>
                <Button variant="outline" className="h-11" aria-label={`Reset password ${u.username}`} onClick={() => { setResetting(u); setPassword('') }}>
                  <RotateCcwKey aria-hidden />
                  Reset password
                </Button>
              </td>
            </tr>
          ))}
        </Table>
        <LoadMore query={users} />
      </QueryState>
      {draft && (
        <FormDialog title={draft.user ? `Ubah ${draft.user.username}` : 'Tambah pengguna'} onClose={() => setDraft(null)} onSubmit={save} success="Pengguna tersimpan.">
          {!draft.user && (
            <>
              <Field label="Username">
                <TextInput value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} autoComplete="off" required />
              </Field>
              <Field label="Password" hint="Minimal 10 karakter.">
                <TextInput type="password" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} autoComplete="new-password" required />
              </Field>
            </>
          )}
          <Field label="Nama tampilan">
            <TextInput value={draft.display_name} onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} required />
          </Field>
          <fieldset>
            <legend className="text-sm font-medium">Role</legend>
            {roles.data?.map((role) => (
              <Check
                key={role.id}
                label={`${role.name} (${role.code})`}
                checked={draft.roleIds.includes(role.id)}
                onChange={(e) => setDraft({ ...draft, roleIds: e.target.checked ? [...draft.roleIds, role.id] : draft.roleIds.filter((id) => id !== role.id) })}
              />
            ))}
          </fieldset>
          {draft.user && <Check label="Akun aktif" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} />}
        </FormDialog>
      )}
      {resetting && (
        <FormDialog
          title={`Password baru ${resetting.username}`}
          submitLabel="Simpan password"
          success="Password pengguna diganti."
          onClose={() => setResetting(null)}
          onSubmit={async () => {
            await api('POST', `/users/${resetting.id}/reset-password`, { body: { new_password: password } })
            // Versi pengguna naik; tanpa ini "Ubah" berikutnya ditolak.
            await client.invalidateQueries({ queryKey: ['/users'] })
          }}
        >
          <Field label="Password baru" hint="Semua sesi pengguna ini akan diakhiri.">
            <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
        </FormDialog>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Terminal

type RegisterDraft = { row: Register | null; code: string; name: string; is_active: boolean }

function RegistersTab() {
  const { can } = useSession()
  const client = useQueryClient()
  const query = useAll<Register>('/registers')
  const [draft, setDraft] = useState<RegisterDraft | null>(null)
  const writable = can('registers.write')
  const save = async () => {
    const { row, ...body } = draft!
    await api(row ? 'PATCH' : 'POST', row ? `/registers/${row.id}` : '/registers', { body, ifMatch: row?.version })
    await client.invalidateQueries({ queryKey: ['/registers'] })
  }
  return (
    <div className="space-y-3">
      {writable && (
        <Button className="h-11" onClick={() => setDraft({ row: null, code: '', name: '', is_active: true })}>
          <Plus aria-hidden />
          Tambah terminal
        </Button>
      )}
      <QueryState query={query} empty={query.data?.length === 0} emptyText="Belum ada terminal. Shift butuh minimal satu.">
        <Table head={['Kode', 'Nama', 'Status', '']}>
          {query.data?.map((r) => (
            <tr key={r.id}>
              <td className="font-medium">{r.code}</td>
              <td>{r.name}</td>
              <td><ActiveBadge active={r.is_active} /></td>
              <td className="text-right">
                {writable && (
                  <Button variant="outline" className="h-11" aria-label={`Ubah ${r.code}`} onClick={() => setDraft({ row: r, code: r.code, name: r.name, is_active: r.is_active })}>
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
        <FormDialog title={draft.row ? 'Ubah terminal' : 'Tambah terminal'} onClose={() => setDraft(null)} onSubmit={save} success="Terminal tersimpan.">
          <Field label="Kode">
            <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} required autoFocus />
          </Field>
          <Field label="Nama terminal">
            <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
          </Field>
          <Check label="Aktif" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} />
        </FormDialog>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Audit

type Audit = { id: string; action: string; entity_type: string; entity_id: string | null; actor_id: string | null; request_id: string; reason: string | null; created_at: string }

const ENTITIES: Record<string, string> = {
  sale: 'Penjualan', purchase: 'Pembelian', stock_operation: 'Operasi stok', cashier_session: 'Shift', cash_entry: 'Kas', product: 'Produk',
  product_unit: 'Harga satuan', barcode: 'Barcode', category: 'Kategori', brand: 'Merek', unit: 'Satuan', supplier: 'Supplier', register: 'Terminal',
  store: 'Toko', user: 'Pengguna', session: 'Masuk/keluar', business: 'Usaha',
}

function AuditTab() {
  const { timezone, can } = useSession()
  const [entity, setEntity] = useState('')
  const query = usePaged<Audit>(entity ? `/audit-logs?entity_type=${entity}` : '/audit-logs')
  const users = useAll<User>('/users', can('users.write'))
  const name = (id: string | null) => users.data?.find((u) => u.id === id)?.username ?? (id ? id.slice(0, 8) : 'sistem')
  return (
    <div className="space-y-3">
    <Select aria-label="Saring jenis data" className="sm:w-60" value={entity} onChange={(e) => setEntity(e.target.value)}>
      <option value="">Semua jenis data</option>
      {Object.entries(ENTITIES).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </Select>
    <QueryState query={query} empty={query.items.length === 0}>
      <Table head={['Waktu', 'Pelaku', 'Tindakan', 'Data', 'Alasan', 'Kode']}>
        {query.items.map((a) => (
          <tr key={a.id}>
            <td className="whitespace-nowrap">{formatDateTime(a.created_at, timezone)}</td>
            <td>{name(a.actor_id)}</td>
            <td>{a.action}</td>
            <td className="whitespace-nowrap" title={a.entity_id ?? undefined}>
              {ENTITIES[a.entity_type] ?? a.entity_type}
              {a.entity_id && <span className="font-mono text-xs text-muted-foreground"> {a.entity_id.slice(0, 8)}</span>}
            </td>
            <td>{a.reason ?? '—'}</td>
            <td className="font-mono text-xs whitespace-nowrap text-muted-foreground" title={a.request_id}>{a.request_id?.slice(0, 8)}</td>
          </tr>
        ))}
      </Table>
      <LoadMore query={query} />
    </QueryState>
    </div>
  )
}

export function Settings() {
  const { can } = useSession()
  const tabs = [
    { id: 'store', label: 'Toko', show: can('settings.read'), content: <StoreTab /> },
    { id: 'compliance', label: 'Produk terbatas', show: can('compliance.write'), content: <ComplianceTab /> },
    { id: 'users', label: 'Pengguna', show: can('users.write'), content: <UsersTab /> },
    { id: 'registers', label: 'Terminal', show: can('registers.write'), content: <RegistersTab /> },
    { id: 'audit', label: 'Audit', show: can('audit.read'), content: <AuditTab /> },
  ].filter((t) => t.show)
  return (
    <Tabs defaultValue={tabs[0]?.id}>
      <TabsList className="h-auto flex-wrap">
        {tabs.map((t) => (
          <TabsTrigger key={t.id} value={t.id}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.id} value={t.id}>
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
