import { render, screen } from '@testing-library/react'
import { emptyForm } from './model'
import { UnitEditor } from './UnitEditor'

it('baris pertama yang masih kosong tidak meminta isi kemasan', () => {
  render(<UnitEditor form={emptyForm()} onChange={() => {}} units={[]} can={{ pricing: true, compliance: false, restricted: false }} restrictedClass="GENERAL" />)
  expect(screen.queryByLabelText('Berisi')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Dari satuan')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Harga jual')).toBeInTheDocument()
})
