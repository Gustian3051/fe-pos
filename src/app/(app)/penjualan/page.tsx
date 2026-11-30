'use client'

import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { SalesHistory } from '@/features/sales/History'

export default function Page() {
  return (
    <RequirePermission anyOf={['sales.read.own', 'sales.read.all']}>
      <PageTitle title="Penjualan" />
      <SalesHistory />
    </RequirePermission>
  )
}
