'use client'

import { use } from 'react'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { PurchaseDetail } from '@/features/purchasing/History'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return (
    <RequirePermission anyOf={['purchasing.read']}>
      <PurchaseDetail id={id} />
    </RequirePermission>
  )
}
