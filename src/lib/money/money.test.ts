import { estimateLine, formatQty, formatRp, isStep, parseMoneyInput, parseQtyInput, sumMoney, subMoney } from '.'

describe('uang dan kuantitas', () => {
  it('memformat rupiah tanpa kehilangan presisi', () => {
    expect(formatRp('207000')).toBe('Rp207.000')
    expect(formatRp('-1000')).toBe('-Rp1.000')
    expect(formatRp('0')).toBe('Rp0')
    expect(formatRp('9007199254740993')).toBe('Rp9.007.199.254.740.993')
    expect(formatQty('1000.25')).toBe('1.000,25')
  })

  it('membaca kuantitas gaya Indonesia', () => {
    expect(parseQtyInput('0,25')).toBe('0.25')
    expect(parseQtyInput('0.25')).toBe('0.25')
    expect(parseQtyInput('1.000')).toBe('1000')
    expect(parseQtyInput('1.000,5')).toBe('1000.5')
    expect(parseQtyInput(' 3 ')).toBe('3')
    for (const bad of ['', '-1', '1e3', '0,1234567', '1,2,3', 'abc', '1.00.0']) expect(parseQtyInput(bad)).toBeNull()
  })

  it('membaca uang', () => {
    expect(parseMoneyInput('207.000')).toBe('207000')
    expect(parseMoneyInput('Rp 207.000')).toBe('207000')
    expect(parseMoneyInput('0')).toBe('0')
    for (const bad of ['', '10,5', '-5', 'x']) expect(parseMoneyInput(bad)).toBeNull()
  })

  it('menghitung perkiraan dengan desimal exact', () => {
    expect(estimateLine('0.25', '15000')).toBe('3750')
    expect(estimateLine('0.5', '3')).toBe('2')
    expect(sumMoney(['6000', '36000', '165000'])).toBe('207000')
    expect(subMoney('210000', '207000')).toBe('3000')
  })

  it('memeriksa kelipatan step', () => {
    expect(isStep('0.75', '0.25')).toBe(true)
    expect(isStep('0.1', '0.25')).toBe(false)
    expect(isStep('0', '1')).toBe(false)
  })
})
