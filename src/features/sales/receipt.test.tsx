import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { ReceiptView } from './Receipt'

afterEach(() => vi.unstubAllGlobals())

const receipt = {
  number: 'SL-000001', posted_at: '2026-11-29T07:40:00Z', store_name_snapshot: 'Toko Uji', store_address_snapshot: 'Jl. A',
  cashier_name_snapshot: 'Kasir Satu', total_rp: '207000', currency: 'IDR',
  items: [{ sku: 'K', product_name: 'Kopi', unit_name: 'dus', quantity: '1', unit_price_rp: '165000', line_total_rp: '165000', cogs_rp: '150000' }],
  payments: [{ method: 'CASH', amount_rp: '207000', tendered_rp: '210000', change_rp: '3000', verification: 'MANUAL' }],
}

it('memuat isi struk tanpa HPP, bisa 58 atau 80 mm, cetak ulang hanya membaca', async () => {
  const calls = mockApi(() => ({ data: receipt }))
  const print = vi.fn()
  vi.stubGlobal('print', print)
  renderWithSession(<ReceiptView id="s1" />, ['sales.read.own'])

  const paper = await screen.findByRole('article', { name: 'Struk SL-000001' })
  for (const text of ['Toko Uji', 'Kasir Satu', 'Kopi', 'Rp207.000', 'Rp210.000', 'Rp3.000']) expect(paper).toHaveTextContent(text)
  expect(paper).not.toHaveTextContent('150.000')
  expect(paper.style.width).toBe('58mm')

  await userEvent.selectOptions(screen.getByLabelText('Lebar kertas'), '80')
  expect(paper.style.width).toBe('80mm')
  await userEvent.click(screen.getByRole('button', { name: 'Cetak struk' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cetak struk' }))
  expect(print).toHaveBeenCalledTimes(2)
  expect(calls.every((c) => c.method === 'GET')).toBe(true)
})
