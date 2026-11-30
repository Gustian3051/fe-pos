import { afterEach, vi } from 'vitest'
import { cartFor, resetCartCache, type CartLine } from './cart'
import { createScanQueue } from './scan'

const line = (unit: string, qty: string, step = '1'): CartLine => ({ productId: 'p', productUnitId: unit, name: 'Kopi', unit, qty, step, priceRp: '2000' })

afterEach(() => resetCartCache())

describe('keranjang', () => {
  it('menggabungkan baris dengan satuan yang sama', () => {
    const cart = cartFor('u1')
    cart.getState().add(line('sachet', '3'))
    cart.getState().add(line('dus', '1'))
    cart.getState().add(line('sachet', '2'))
    expect(cart.getState().lines.map((l) => [l.productUnitId, l.qty])).toEqual([['sachet', '5'], ['dus', '1']])
  })

  it('menerima kuantitas gaya Indonesia yang sesuai step, menolak yang tidak', () => {
    const cart = cartFor('u1')
    cart.getState().add(line('kg', '1', '0.25'))
    expect(cart.getState().setQty('kg', '0,25')).toBe(true)
    expect(cart.getState().lines[0].qty).toBe('0.25')
    expect(cart.getState().setQty('kg', '0,1')).toBe(false)
    expect(cart.getState().setQty('kg', '0')).toBe(false)
    expect(cart.getState().lines[0].qty).toBe('0.25')
  })

  it('tersimpan per pengguna dan bertahan setelah dimuat ulang', () => {
    cartFor('u1').getState().add(line('sachet', '3'))
    resetCartCache() // setara memuat ulang halaman
    expect(cartFor('u1').getState().lines).toHaveLength(1)
    expect(cartFor('u2').getState().lines).toHaveLength(0)
    cartFor('u1').getState().clear()
    resetCartCache()
    expect(cartFor('u1').getState().lines).toHaveLength(0)
  })
})

describe('antrean scan', () => {
  it('memasukkan berurutan walau pencarian pertama lebih lambat', async () => {
    const added: string[] = []
    const missed: string[] = []
    const resolve = vi.fn(async (text: string) => {
      await new Promise((r) => setTimeout(r, text === 'A' ? 30 : 1))
      if (text === 'X') return null
      if (text === 'E') throw new Error('putus')
      return line(text, '1')
    })
    const scan = createScanQueue(resolve, (l) => added.push(l.productUnitId), (text) => missed.push(text))
    scan('A')
    scan('B')
    scan('X')
    scan('E')
    scan('C')
    await vi.waitFor(() => expect(added).toEqual(['A', 'B', 'C']))
    expect(missed).toEqual(['X', 'E'])
  })
})
