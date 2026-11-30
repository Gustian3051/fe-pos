'use client'

import { Boxes, ChartColumn, LogIn, ShoppingCart } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Logo } from '@/components/layout/Logo'
import { ErrorNote, Loading } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { homePath } from '@/features/auth/access'
import { useSessionQuery } from '@/features/auth/session'

const FEATURES = [
  { icon: ShoppingCart, text: 'Kasir cepat dengan scan barcode' },
  { icon: Boxes, text: 'Stok per kemasan selalu tercatat' },
  { icon: ChartColumn, text: 'Laporan penjualan dan shift' },
]

export default function LoginPage() {
  const router = useRouter()
  const session = useSessionQuery()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (session.data) router.replace(homePath(session.data.permissions))
  }, [session.data, router])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await session.login(username, password)
    } catch (cause) {
      setError(cause)
      setBusy(false)
    }
  }

  if (session.isPending || session.data) return <Loading />

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Logo className="self-start" />
        <div className="space-y-6">
          <p className="max-w-md text-4xl leading-tight font-extrabold text-white">Toko lebih rapi, kasir lebih cepat.</p>
          <ul className="space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-sidebar-hover text-sidebar-active">
                  <Icon aria-hidden className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm">Kita POS</p>
      </aside>
      <div className="grid place-items-center p-4">
        <div className="w-full max-w-sm space-y-4">
          <div className="flex justify-center lg:hidden">
            <Logo className="border shadow-card" />
          </div>
          <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-6 shadow-card">
            <div>
              <h1 className="text-2xl font-extrabold">Masuk</h1>
              <p className="text-sm text-muted-foreground">Gunakan akun yang diberikan pemilik toko.</p>
            </div>
            <label className="block space-y-1 text-sm font-semibold">
              Username
              <Input className="h-12" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
            </label>
            <label className="block space-y-1 text-sm font-semibold">
              Password
              <Input className="h-12" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            <ErrorNote error={error ?? session.error} />
            <Button type="submit" className="h-12 w-full" disabled={busy}>
              <LogIn aria-hidden />
              {busy ? 'Memeriksa…' : 'Masuk'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
