'use client'

import { Boxes, ChartColumn, Clock, Factory, LayoutDashboard, LogOut, Menu, Package, ReceiptText, Settings, ShoppingCart, Truck, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Toaster } from '@/components/ui/toast'
import { allowedNav } from '@/features/auth/access'
import { ChangePassword } from '@/features/auth/ChangePassword'
import { useSession } from '@/features/auth/session'
import { PendingBanner } from '@/lib/pending/PendingBanner'
import { cn } from '@/lib/utils'

const ICONS: Record<string, LucideIcon> = {
  '/dashboard': LayoutDashboard,
  '/kasir': ShoppingCart,
  '/penjualan': ReceiptText,
  '/produk': Package,
  '/persediaan': Boxes,
  '/pembelian': Truck,
  '/produksi': Factory,
  '/shift': Clock,
  '/laporan': ChartColumn,
  '/pengaturan': Settings,
}

function Links({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { permissions } = useSession()
  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-1">
      {allowedNav(permissions).map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        const Icon = ICONS[item.href]
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors',
              active ? 'bg-sidebar-active font-bold text-sidebar-active-foreground' : 'hover:bg-sidebar-hover hover:text-white',
            )}
          >
            {Icon && <Icon aria-hidden className="size-5 shrink-0" />}
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

const ON_DARK = 'h-11 w-full border-white/20 bg-transparent text-sidebar-foreground hover:border-white/40 hover:bg-sidebar-hover hover:text-white'

// Nama usaha, agar jelas toko mana yang sedang dibuka.
function BusinessName({ className }: { className?: string }) {
  const { business } = useSession()
  return <p className={cn('truncate text-sm font-bold text-white', className)}>{business.name}</p>
}

function Account() {
  const { user, logout } = useSession()
  const [asking, setAsking] = useState(false)
  return (
    <div className="space-y-2 border-t border-white/15 pt-3">
      <div className="flex items-center gap-2 px-1">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-hover text-sm font-bold text-white uppercase">
          {user.display_name.slice(0, 1)}
        </span>
        <p className="truncate text-sm font-semibold text-white">{user.display_name}</p>
      </div>
      <ChangePassword className={ON_DARK} />
      <Button variant="outline" className={ON_DARK} onClick={() => setAsking(true)}>
        <LogOut aria-hidden />
        Keluar
      </Button>
      {asking && (
        <ConfirmDialog title="Keluar dari aplikasi?" confirmLabel="Ya, keluar" onConfirm={logout} onClose={() => setAsking(false)}>
          Keranjang yang belum dibayar tetap tersimpan di perangkat ini.
        </ConfirmDialog>
      )}
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between gap-3 overflow-y-auto bg-sidebar p-3 text-sidebar-foreground lg:flex print:hidden">
        <div className="space-y-4">
          <Logo className="w-full justify-center py-2" />
          <BusinessName className="px-1 text-center" />
          <Links />
        </div>
        <Account />
      </aside>
      <header className="flex items-center justify-between bg-sidebar px-3 py-2 lg:hidden print:hidden">
        <Logo />
        <BusinessName className="min-w-0 flex-1 px-3" />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="size-11 border-white/20 bg-transparent text-white hover:bg-sidebar-hover hover:text-white" aria-label="Buka menu">
              <Menu />
            </Button>
          </DialogTrigger>
          <DialogContent
            aria-describedby={undefined}
            className="anim-slide top-0 right-auto bottom-0 left-0 flex h-dvh max-h-none w-72 max-w-[85vw] flex-col justify-between rounded-none border-0 bg-sidebar text-sidebar-foreground sm:top-0 sm:bottom-0 sm:left-0 sm:w-72 sm:translate-x-0 sm:translate-y-0 sm:rounded-none"
          >
            <div className="space-y-4">
              <DialogTitle className="flex min-h-9 items-center text-white">Menu</DialogTitle>
              <Links onNavigate={() => setOpen(false)} />
            </div>
            <Account />
          </DialogContent>
        </Dialog>
      </header>
      <main className="min-w-0 flex-1">
        <PendingBanner />
        <div className="p-3 sm:p-5">{children}</div>
      </main>
      <Toaster />
    </div>
  )
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold break-words">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  )
}
