import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { renderWithSession } from '@/test/render'
import { Done } from './Done'

const sale = { id: 's1', number: 'SL-1', total_rp: '1000', payments: [{ method: 'CASH', amount_rp: '1000', change_rp: '0' }] }

it('scan saat dialog sukses terbuka diteruskan ke kolom scan, tidak hilang', async () => {
  const onClose = vi.fn()
  renderWithSession(<Done sale={sale} onClose={onClose} />, ['sales.post'])
  await userEvent.keyboard('8')
  expect(onClose).toHaveBeenCalledWith('8')
})
