import { allowedNav, can, homePath } from './access'

const owner = ['reports.sales', 'reports.cost', 'reports.stock', 'sales.post', 'sales.read.all', 'sales.read.own', 'catalog.read',
  'inventory.read', 'purchasing.read', 'suppliers.read', 'cashier.open', 'settings.read', 'users.write']
const admin = ['catalog.read', 'catalog.write', 'inventory.read', 'purchasing.read', 'suppliers.read', 'reports.stock']
const cashier = ['catalog.read', 'inventory.read', 'cashier.open', 'cashier.close', 'sales.post', 'sales.read.own']

describe('hak akses', () => {
  it('memilih halaman awal', () => {
    expect(homePath(owner)).toBe('/dashboard')
    expect(homePath(cashier)).toBe('/kasir')
    expect(homePath(admin)).toBe('/produk')
  })

  it('menyaring menu menurut izin', () => {
    expect(allowedNav(cashier).map((n) => n.href)).toEqual(['/kasir', '/penjualan', '/produk', '/persediaan', '/shift'])
    expect(allowedNav(admin).map((n) => n.href)).toEqual(['/produk', '/persediaan', '/pembelian', '/laporan'])
    expect(allowedNav(owner).map((n) => n.href)).toContain('/pengaturan')
    expect(allowedNav([])).toEqual([])
  })

  it('cukup punya salah satu izin', () => {
    expect(can(cashier, 'sales.read.all', 'sales.read.own')).toBe(true)
    expect(can(cashier, 'users.write')).toBe(false)
  })
})
