import { formatDateTime, todayIn } from '.'

describe('tanggal zona toko', () => {
  it('memakai zona toko, bukan zona browser', () => {
    expect(formatDateTime('2026-11-29T17:00:00Z', 'Asia/Jakarta')).toContain('30')
    expect(formatDateTime('2026-11-29T17:00:00Z', 'Asia/Jakarta')).toContain('00.00')
    expect(todayIn('Asia/Jakarta', new Date('2026-11-29T17:00:00Z'))).toBe('2026-11-30')
    expect(todayIn('Asia/Jakarta', new Date('2026-11-29T16:59:59Z'))).toBe('2026-11-29')
  })
})
