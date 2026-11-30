// Uang dan kuantitas tetap string; perhitungan memakai desimal exact. Angka
// resmi selalu dari server, ini hanya untuk tampilan dan validasi awal.
import Decimal from 'decimal.js'

const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP })

function group(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function formatRp(value: string) {
  const negative = value.startsWith('-')
  return `${negative ? '-' : ''}Rp${group(negative ? value.slice(1) : value)}`
}

export function formatQty(value: string) {
  const [whole, fraction] = value.split('.')
  return fraction ? `${group(whole)},${fraction}` : group(whole)
}

// Kelompok ribuan tidak diawali 0, jadi "0.250" berarti seperempat.
const GROUPED = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/
const PLAIN = /^\d+([.,]\d+)?$/

/** Menerima "0,25", "0.25" dan "1.000" (seribu); null bila tidak sah. */
export function parseQtyInput(input: string): string | null {
  const text = input.trim()
  let normal: string
  if (GROUPED.test(text)) normal = text.replace(/\./g, '').replace(',', '.')
  else if (PLAIN.test(text)) normal = text.replace(',', '.')
  else return null
  const [whole, fraction = ''] = normal.split('.')
  if (whole.length > 14 || fraction.length > 6) return null
  return new D(normal).toFixed()
}

export function parseMoneyInput(input: string): string | null {
  const text = input.trim().replace(/^rp\s*/i, '')
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(text)) return null
  return new D(text.replace(/\./g, '')).toFixed()
}

export function isStep(qty: string, step: string) {
  const value = new D(qty)
  return value.gt(0) && value.mod(step).isZero()
}

export function estimateLine(qty: string, priceRp: string) {
  return new D(qty).times(priceRp).toDecimalPlaces(0).toFixed()
}

export function sumMoney(values: string[]) {
  return values.reduce((total, v) => total.plus(v), new D(0)).toFixed()
}

export function subMoney(a: string, b: string) {
  return new D(a).minus(b).toFixed()
}

export function compareDecimal(a: string, b: string) {
  return new D(a).comparedTo(new D(b))
}

export function addQty(a: string, b: string) {
  return new D(a).plus(b).toFixed()
}
