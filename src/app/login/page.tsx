'use client'

import { Boxes, ChartColumn, LogIn, ShoppingCart } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Logo } from '@/components/layout/Logo'
import { ErrorNote, Loading } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { homePath } from '@/features/auth/access'
import { useSessionQuery } from '@/features/auth/session'

const FEATURES = [
  { icon: ShoppingCart, text: 'Kasir cepat dengan scan barcode' },
  { icon: Boxes, text: 'Stok per kemasan selalu tercatat' },
  { icon: ChartColumn, text: 'Laporan penjualan dan shift' },
]

// Kode toko diingat di perangkat agar staf cukup mengisinya sekali.
const CODE_KEY = 'pos.storeCode'

function rememberedCode() {
  try {
    return localStorage.getItem(CODE_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function LoginPage() {
  const router = useRouter()
  const session = useSessionQuery()
  const [mode, setMode] = useState<'staff' | 'owner'>('staff')
  const [remembered] = useState(rememberedCode)
  const [code, setCode] = useState(remembered)
  const [email, setEmail] = useState('')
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
      if (mode === 'owner') {
        await session.login({ email, password })
        return
      }
      await session.login({ code, username, password })
      try {
        localStorage.setItem(CODE_KEY, code)
      } catch {
        /* penyimpanan diblokir: cukup diketik lagi */
      }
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
              <p className="text-sm text-muted-foreground">
                {mode === 'staff' ? 'Gunakan kode toko dan akun yang diberikan pemilik toko.' : 'Khusus pemilik utama, dengan email yang didaftarkan.'}
              </p>
            </div>
            <Tabs
              value={mode}
              onValueChange={(value) => {
                setMode(value as 'staff' | 'owner')
                setError(null)
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="staff">Karyawan</TabsTrigger>
                <TabsTrigger value="owner">Pemilik (email)</TabsTrigger>
              </TabsList>
              <TabsContent value={mode} className="space-y-4">
                {mode === 'owner' ? (
                  <label className="block space-y-1 text-sm font-semibold">
                    Email
                    <Input className="h-12" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                  </label>
                ) : (
                  <>
                    <label className="block space-y-1 text-sm font-semibold">
                      Kode toko
                      <Input
                        className="h-12 font-mono tracking-widest"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase().trim())}
                        autoComplete="organization"
                        autoCapitalize="characters"
                        spellCheck={false}
                        maxLength={6}
                        autoFocus={!remembered}
                        required
                      />
                    </label>
                    <label className="block space-y-1 text-sm font-semibold">
                      Username
                      <Input
                        className="h-12"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        autoFocus={!!remembered}
                        required
                      />
                    </label>
                  </>
                )}
                <label className="block space-y-1 text-sm font-semibold">
                  Password
                  <Input className="h-12" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                </label>
              </TabsContent>
            </Tabs>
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
