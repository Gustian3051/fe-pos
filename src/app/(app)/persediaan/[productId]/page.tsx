'use client'

import { use } from 'react'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { InventoryDetail } from '@/features/inventory/InventoryDetail'

export default function Page({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = use(params)
  return (
    <RequirePermission anyOf={['inventory.read']}>
      <InventoryDetail id={productId} />
    </RequirePermission>
  )
}
