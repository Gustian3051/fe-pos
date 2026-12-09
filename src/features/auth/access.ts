// Menu dan tombol mengikuti permissions dari server, bukan nama role. Server
// tetap memeriksa izin; ini hanya agar layar tidak menawarkan yang ditolak.

export const NAV: { href: string; label: string; anyOf: string[] }[] = [
  { href: '/dashboard', label: 'Dashboard', anyOf: ['reports.sales'] },
  { href: '/kasir', label: 'Kasir', anyOf: ['sales.post'] },
  { href: '/penjualan', label: 'Penjualan', anyOf: ['sales.read.own', 'sales.read.all'] },
  { href: '/produk', label: 'Produk', anyOf: ['catalog.read'] },
  { href: '/persediaan', label: 'Persediaan', anyOf: ['inventory.read'] },
  { href: '/pembelian', label: 'Pembelian', anyOf: ['purchasing.read', 'suppliers.read'] },
  { href: '/produksi', label: 'Produksi', anyOf: ['production.read', 'production.post'] },
  { href: '/shift', label: 'Shift', anyOf: ['cashier.open', 'cashier.emergency_close', 'cash.record'] },
  { href: '/laporan', label: 'Laporan', anyOf: ['reports.sales', 'reports.cost', 'reports.stock'] },
  { href: '/pengaturan', label: 'Pengaturan', anyOf: ['settings.read', 'users.write', 'compliance.write', 'registers.write', 'audit.read'] },
]

export const can = (permissions: string[], ...anyOf: string[]) => anyOf.some((p) => permissions.includes(p))

export const allowedNav = (permissions: string[]) => NAV.filter((item) => can(permissions, ...item.anyOf))

export function homePath(permissions: string[]) {
  if (can(permissions, 'reports.sales')) return '/dashboard'
  if (can(permissions, 'sales.post')) return '/kasir'
  return allowedNav(permissions)[0]?.href ?? '/produk'
}
