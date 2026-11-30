import { afterEach, vi } from 'vitest'
import { UnknownOutcomeError } from '@/lib/api/client'

type Call = { url: string; key: string | null; body: string }
const calls: Call[] = []

function server(...outcomes: ('ok' | 'conflict' | 'lost')[]) {
  calls.length = 0
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, key: new Headers(init.headers).get('Idempotency-Key'), body: init.body as string })
    const outcome = outcomes.shift() ?? 'ok'
    if (outcome === 'lost') throw new TypeError('putus')
    if (outcome === 'conflict') return new Response(JSON.stringify({ error: { code: 'PRICE_CHANGED', message: 'x' } }), { status: 409 })
    return new Response(JSON.stringify({ data: { id: 'sale-1' } }), { status: 201 })
  }))
}

const input = { userId: 'u1', kind: 'sale' as const, path: '/sales', body: { total: '207000' }, label: 'Penjualan Rp207.000' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

const load = () => import('.')

describe('operasi tertunda', () => {
  it('menyimpan sebelum mengirim dan menghapus setelah berhasil', async () => {
    const { submit, listPending } = await load()
    let during = -1
    vi.stubGlobal('fetch', vi.fn(async () => {
      during = listPending('u1').length
      return new Response(JSON.stringify({ data: { id: 'x' } }), { status: 201 })
    }))
    await expect(submit(input)).resolves.toEqual({ id: 'x' })
    expect(during).toBe(1)
    expect(listPending('u1')).toHaveLength(0)
  })

  it('menghapus setelah ditolak pasti (4xx)', async () => {
    const { submit, listPending } = await load()
    server('conflict')
    // Modul dimuat ulang antar tes, jadi dibandingkan lewat nama dan status.
    await expect(submit(input)).rejects.toMatchObject({ name: 'ApiError', status: 409 })
    expect(listPending('u1')).toHaveLength(0)
  })

  it('mengirim ulang dengan key dan body yang sama, juga setelah halaman dimuat ulang', async () => {
    const first = await load()
    server('lost')
    await expect(first.submit(input)).rejects.toThrow('Hasil belum diketahui')
    const original = calls[0]
    expect(first.listPending('u1')).toHaveLength(1)

    vi.resetModules() // setara memuat ulang halaman
    const second = await load()
    const [op] = second.listPending('u1')
    expect(op.label).toBe('Penjualan Rp207.000')
    server('ok')
    await second.resend(op)
    expect(calls[0]).toEqual(original)
    expect(calls[0].key!.length).toBeGreaterThanOrEqual(16)
    expect(second.listPending('u1')).toHaveLength(0)
  })

  it('tetap menyimpan bila pengiriman ulang juga tidak pasti', async () => {
    const { submit, resend, listPending } = await load()
    server('lost', 'lost')
    await expect(submit(input)).rejects.toBeInstanceOf(Error)
    await expect(resend(listPending('u1')[0])).rejects.toBeInstanceOf(Error)
    expect(listPending('u1')).toHaveLength(1)
  })

  it('memisahkan per pengguna', async () => {
    const { submit, listPending, listOthers, discard, setPendingBusiness } = await load()
    setPendingBusiness('ABC234')
    server('lost')
    await submit(input).catch(() => {})
    expect(listPending('u2')).toHaveLength(0)
    expect(listOthers('u2', 'ABC234').map((o) => o.label)).toEqual(['Penjualan Rp207.000'])
    expect(listOthers('u2', 'XYZ789')).toEqual([])
    discard(listPending('u1')[0].id)
    expect(listPending('u1')).toHaveLength(0)
  })

  it('tidak mengirim bila tidak bisa menyimpan', async () => {
    const { submit } = await load()
    server('ok')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    await expect(submit(input)).rejects.toThrow('penyimpanan')
    expect(calls).toHaveLength(0)
    spy.mockRestore()
  })

  it('tidak menyalahartikan kelas error setelah muat ulang', async () => {
    const { submit } = await load()
    server('lost')
    const error = (await submit(input).catch((e: unknown) => e)) as Error
    expect(error.name).toBe(new UnknownOutcomeError().name)
  })
})
