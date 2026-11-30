'use client'

import { RequirePermission } from '@/components/layout/RequirePermission'
import { Register } from '@/features/pos/Register'

export default function Page() {
  return (
    <RequirePermission anyOf={['sales.post']}>
      <h1 className="sr-only">Kasir</h1>
      <Register />
    </RequirePermission>
  )
}
