import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, vi } from 'vitest'
import { mockApi, renderWithSession } from '@/test/render'
import { PriceDialog } from './PriceDialog'

afterEach(() => vi.unstubAllGlobals())

it('menampilkan peringatan harga di bawah modal dan mengirim versi unit', async () => {
  const calls = mockApi(() => ({ data: { id: 'pu1', selling_price_rp: '1000', below_cost_warning: true } }))
  renderWithSession(<PriceDialog productId="p1" unit={{ id: 'pu1', unit_name: 'sachet', selling_price_rp: '2000', version: '4' }} onClose={() => {}} />, ['pricing.write'])
  await userEvent.clear(screen.getByLabelText('Harga jual baru'))
  await userEvent.type(screen.getByLabelText('Harga jual baru'), '1.000')
  await userEvent.type(screen.getByLabelText('Alasan'), 'promo')
  await userEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))
  expect(await screen.findByText(/di bawah harga modal/)).toBeInTheDocument()
  expect(calls[0].url).toBe('/api/v1/products/p1/units/pu1/price')
  expect(calls[0].body).toEqual({ selling_price_rp: '1000', reason: 'promo' })
  expect(calls[0].headers.get('If-Match')).toBe('"4"')
})
