import { parseMoneyInput, parseQtyInput, subMoney, sumMoney } from '@/lib/money'

export type PurchaseLine = { productId: string; productName: string; unitId: string; unitName: string; quantity: string; cost: string }
export type PaymentRow = { method: 'CASH' | 'QRIS' | 'TRANSFER'; amount: string; source: '' | 'REGISTER' | 'EXTERNAL'; reference: string }
export type PurchaseForm = { supplierId: string; invoice: string; lines: PurchaseLine[]; payments: PaymentRow[] }

const amount = (input: string) => parseMoneyInput(input) ?? '0'

export const purchaseTotal = (lines: PurchaseLine[]) => sumMoney(lines.map((l) => amount(l.cost)))

export const paymentsRemaining = (total: string, rows: PaymentRow[]) => subMoney(total, sumMoney(rows.map((r) => amount(r.amount))))

export function toPurchaseRequest(form: PurchaseForm, versions: Record<string, string>, shiftId: string | null) {
  if (!form.supplierId) throw new Error('Pilih supplier.')
  if (form.lines.length === 0) throw new Error('Tambahkan minimal satu barang.')
  const items = form.lines.map((l) => {
    const quantity = parseQtyInput(l.quantity)
    if (!quantity || quantity === '0') throw new Error(`Jumlah ${l.productName} tidak sah.`)
    const cost = parseMoneyInput(l.cost)
    if (cost === null) throw new Error(`Harga beli ${l.productName} harus rupiah bulat.`)
    return { product_unit_id: l.unitId, quantity, acquisition_cost_rp: cost, expected_inventory_version: versions[l.productId] }
  })
  if (paymentsRemaining(purchaseTotal(form.lines), form.payments) !== '0') throw new Error('Pembayaran harus sama dengan total pembelian.')
  // Baris pembayaran kosong diabaikan; server menolak nominal 0.
  const payments = form.payments.filter((p) => p.amount.trim() !== '')
  const drawer = payments.some((p) => p.method === 'CASH' && p.source === 'REGISTER')
  if (drawer && !shiftId) throw new Error('Tunai dari laci butuh shift yang terbuka.')
  return {
    supplier_id: form.supplierId,
    supplier_invoice: form.invoice.trim(),
    items,
    payments: payments.map((p) => ({
      method: p.method,
      amount_rp: amount(p.amount),
      ...(p.method === 'CASH' ? { cash_source: p.source || 'EXTERNAL' } : { external_reference: p.reference.trim() }),
    })),
    cashier_session_id: drawer ? shiftId : null,
  }
}
