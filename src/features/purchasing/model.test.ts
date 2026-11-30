import { paymentsRemaining, purchaseTotal, toPurchaseRequest, type PurchaseForm } from './model'

const form: PurchaseForm = {
  supplierId: 's1',
  invoice: ' INV-1 ',
  lines: [{ productId: 'p1', productName: 'Mi', unitId: 'u1', unitName: 'dus', quantity: '2', cost: '240.000' }],
  payments: [{ method: 'TRANSFER', amount: '240.000', source: '', reference: 'ref' }],
}

describe('pembelian', () => {
  it('menghitung total dan sisa pembayaran dengan angka exact', () => {
    expect(purchaseTotal(form.lines)).toBe('240000')
    expect(paymentsRemaining('240000', [{ method: 'CASH', amount: '100.000', source: 'EXTERNAL', reference: '' }])).toBe('140000')
    expect(paymentsRemaining('240000', form.payments)).toBe('0')
    expect(paymentsRemaining('100', form.payments)).toBe('-239900')
  })

  it('menyusun permintaan sesuai kontrak', () => {
    expect(toPurchaseRequest(form, { p1: '3' }, null)).toEqual({
      supplier_id: 's1',
      supplier_invoice: 'INV-1',
      items: [{ product_unit_id: 'u1', quantity: '2', acquisition_cost_rp: '240000', expected_inventory_version: '3' }],
      payments: [{ method: 'TRANSFER', amount_rp: '240000', external_reference: 'ref' }],
      cashier_session_id: null,
    })
  })

  it('menyertakan shift hanya untuk tunai laci', () => {
    const cash: PurchaseForm = { ...form, payments: [{ method: 'CASH', amount: '240000', source: 'REGISTER', reference: '' }] }
    const body = toPurchaseRequest(cash, { p1: '3' }, 'shift-1')
    expect(body.cashier_session_id).toBe('shift-1')
    expect(body.payments).toEqual([{ method: 'CASH', amount_rp: '240000', cash_source: 'REGISTER' }])
    expect(() => toPurchaseRequest(cash, { p1: '3' }, null)).toThrow('shift')
  })

  it('menolak isian yang belum lengkap', () => {
    expect(() => toPurchaseRequest({ ...form, lines: [] }, {}, null)).toThrow('barang')
    expect(() => toPurchaseRequest({ ...form, supplierId: '' }, { p1: '1' }, null)).toThrow('supplier')
    expect(() => toPurchaseRequest({ ...form, payments: [{ ...form.payments[0], amount: '1' }] }, { p1: '1' }, null)).toThrow('Pembayaran')
  })
})
