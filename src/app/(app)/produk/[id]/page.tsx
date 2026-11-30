'use client'

import { use } from 'react'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { ProductDetail } from '@/features/catalog/products/ProductDetail'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return (
    <RequirePermission anyOf={['catalog.read']}>
      <ProductDetail id={id} />
    </RequirePermission>
  )
}
